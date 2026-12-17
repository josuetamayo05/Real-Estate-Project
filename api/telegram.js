// Webhook de Telegram (función serverless de Vercel).
// Solo guarda mensajes y lanza el workflow; el trabajo pesado corre en GitHub Actions.
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { enviar, telegram } from '../bot/lib/telegram.js';
import * as almacen from '../bot/lib/almacen.js';

const MAX_FOTOS = 40;
const MAX_BYTES = 10 * 1024 * 1024; // límite de Cloudinary por imagen
const FORMATOS = ['image/jpeg', 'image/png', 'image/webp'];

const AYUDA = `Así se publica una casa:

1. Envíame las fotos. La primera es la portada, o escribe "portada" en el pie de otra.
2. Pega la descripción de la clienta.
3. Escribe /publicar

Te mando un resumen y no se publica nada hasta que lo confirmes.

/estado: qué llevo guardado
/cancelar: borrar todo y empezar de nuevo`;

function secretoValido(request) {
  const esperado = Buffer.from(process.env.TELEGRAM_WEBHOOK_SECRET ?? '');
  const recibido = Buffer.from(request.headers.get('x-telegram-bot-api-secret-token') ?? '');
  return esperado.length > 0 && esperado.length === recibido.length && timingSafeEqual(esperado, recibido);
}

async function lanzarWorkflow(modo, trabajo) {
  const res = await fetch(
    `https://api.github.com/repos/${process.env.GITHUB_REPO}/actions/workflows/bot-casas.yml/dispatches`,
    {
      method: 'POST',
      headers: {
        authorization: `Bearer ${process.env.GITHUB_DISPATCH_TOKEN}`,
        accept: 'application/vnd.github+json',
        'user-agent': 'bot-casas',
      },
      body: JSON.stringify({ ref: 'main', inputs: { modo, trabajo } }),
      signal: AbortSignal.timeout(15_000),
    },
  );
  if (!res.ok) throw new Error(`GitHub no lanzó el workflow (${res.status})`);
}

async function preparar(chat) {
  const borrador = await almacen.leerBorrador(chat);
  if (!borrador.fotos.length) return enviar(chat, 'Me faltan las fotos. Envíalas y vuelve a escribir /publicar.');
  if (borrador.fotos.length > MAX_FOTOS) {
    return enviar(chat, `Son ${borrador.fotos.length} fotos y el máximo es ${MAX_FOTOS}. Escribe /cancelar y envía menos.`);
  }
  if (!borrador.texto) return enviar(chat, 'Me falta la descripción. Pégala y vuelve a escribir /publicar.');

  const id = randomBytes(8).toString('hex');
  await almacen.guardarTrabajo(id, { chat, ...borrador });
  await almacen.marcarUltimo(chat, id);
  try {
    await lanzarWorkflow('preparar', id);
  } catch (error) {
    console.error(error.message);
    return enviar(chat, '❌ No pude arrancar el proceso en GitHub. Tus fotos siguen guardadas; prueba /publicar en un rato.');
  }
  return enviar(chat, `⏳ Preparando el resumen (${borrador.fotos.length} fotos). Tarda un par de minutos.`);
}

async function recibirMensaje(mensaje) {
  const chat = mensaje.chat.id;
  const texto = (mensaje.text ?? mensaje.caption ?? '').trim();
  const archivo = mensaje.document;

  if (mensaje.photo || archivo) {
    if (archivo && !FORMATOS.includes(archivo.mime_type)) {
      return enviar(chat, 'Ese archivo no me sirve. Envía las fotos en JPG, PNG o WebP.');
    }
    const foto = archivo ?? mensaje.photo.at(-1);
    if (foto.file_size > MAX_BYTES) {
      return enviar(chat, 'Esa imagen pasa de 10 MB. Envíala como foto, no como archivo.');
    }
    const portada = /^portada$/i.test(texto);
    await almacen.guardarFoto(chat, mensaje.message_id, { id: foto.file_id, portada });
    if (texto && !portada) await almacen.guardarTexto(chat, mensaje.message_id, texto);
    return;
  }
  if (!texto) return enviar(chat, 'Solo entiendo fotos y texto. Escribe /ayuda para ver cómo funciona.');

  switch (texto.split(/[\s@]/)[0].toLowerCase()) {
    case '/start':
    case '/ayuda':
      return enviar(chat, AYUDA);
    case '/publicar':
      return preparar(chat);
    case '/estado': {
      const b = await almacen.leerBorrador(chat);
      return enviar(chat, `📷 ${b.fotos.length} fotos\n📝 ${b.texto ? 'Descripción recibida' : 'Sin descripción'}`);
    }
    case '/cancelar':
      await almacen.borrarBorrador(chat);
      await almacen.olvidarUltimo(chat);
      return enviar(chat, '🗑 Borrado. Puedes empezar otra casa.');
  }
  if (texto.startsWith('/')) return enviar(chat, 'No conozco ese comando. Escribe /ayuda.');

  await almacen.guardarTexto(chat, mensaje.message_id, texto);
  if (!mensaje.edit_date) return enviar(chat, '📝 Texto guardado. Cuando estén todas las fotos, escribe /publicar.');
}

async function recibirBoton(consulta) {
  const chat = consulta.message.chat.id;
  const responder = (text) => telegram('answerCallbackQuery', { callback_query_id: consulta.id, text });
  const quitarBotones = () =>
    telegram('editMessageReplyMarkup', { chat_id: chat, message_id: consulta.message.message_id });

  const [, accion, id] = /^(publicar|cancelar):([0-9a-f]{16})$/.exec(consulta.data ?? '') ?? [];
  const trabajo = id && (await almacen.leerTrabajo(id));
  if (!trabajo || trabajo.chat !== chat || (await almacen.leerUltimo(chat)) !== id) {
    return responder('Ese resumen ya no vale. Escribe /publicar para hacer otro.');
  }
  if (accion === 'cancelar') {
    await almacen.borrarBorrador(chat);
    await almacen.olvidarUltimo(chat);
    await responder('Cancelado');
    await quitarBotones();
    return enviar(chat, '🗑 Cancelada. No se publicó nada.');
  }
  if (!trabajo.casa) return responder('Esta casa todavía no está lista.');
  if (!(await almacen.tomarCandado(id))) return responder('Ya se está publicando.');
  try {
    await lanzarWorkflow('publicar', id);
  } catch (error) {
    console.error(error.message);
    await almacen.soltarCandado(id);
    return responder('GitHub no respondió. Vuelve a pulsar el botón en un rato.');
  }
  await responder('Publicando…');
  await quitarBotones();
  return enviar(chat, '🚀 Publicando. Te aviso con el link cuando esté en la web.');
}

export async function POST(request) {
  if (!secretoValido(request)) return new Response('No autorizado', { status: 401 });
  const aviso = await request.json().catch(() => null);
  const mensaje = aviso?.message ?? aviso?.edited_message;
  const consulta = aviso?.callback_query;
  const usuario = (mensaje ?? consulta)?.from?.id;
  const chat = mensaje?.chat ?? consulta?.message?.chat;
  if (!usuario || chat?.type !== 'private') return new Response('ok');

  if (String(usuario) !== process.env.TELEGRAM_OWNER_ID) {
    // Permite averiguar el ID propio durante la configuración; nada más.
    if (mensaje?.text?.startsWith('/start')) await enviar(chat.id, `Bot privado. Tu ID es ${usuario}.`).catch(() => {});
    return new Response('ok');
  }

  try {
    if (mensaje) await recibirMensaje(mensaje);
    else await recibirBoton(consulta);
  } catch (error) {
    console.error(error.message);
    return new Response('error', { status: 500 }); // Telegram lo reintenta
  }
  return new Response('ok');
}

export const GET = () => new Response('ok');

// Memoria del bot en Redis (Upstash, API REST): borrador del chat y trabajos en curso.
const DIA = 86_400;

async function redis(...comando) {
  const url = process.env.KV_REST_API_URL;
  const clave = process.env.KV_REST_API_TOKEN;
  if (!url || !clave) throw new Error('Faltan KV_REST_API_URL / KV_REST_API_TOKEN');
  const res = await fetch(url, {
    method: 'POST',
    headers: { authorization: `Bearer ${clave}`, 'content-type': 'application/json' },
    body: JSON.stringify(comando.map(String)),
    signal: AbortSignal.timeout(15_000),
  });
  const cuerpo = await res.json().catch(() => ({}));
  if (!res.ok || cuerpo.error) throw new Error(`Redis ${comando[0]}: ${cuerpo.error ?? res.status}`);
  return cuerpo.result;
}

const kBorrador = (chat) => `borrador:${chat}`;
const kTrabajo = (id) => `trabajo:${id}`;
const kUltimo = (chat) => `ultimo:${chat}`;
const kCandado = (id) => `candado:${id}`;

// Cada mensaje es un campo (su message_id). Si Telegram reenvía un aviso, no se duplica nada.
async function guardar(chat, campo, valor) {
  await redis('HSET', kBorrador(chat), campo, valor);
  await redis('EXPIRE', kBorrador(chat), 2 * DIA);
}
export const guardarFoto = (chat, mensaje, foto) => guardar(chat, `f:${mensaje}`, JSON.stringify(foto));
export const guardarTexto = (chat, mensaje, texto) => guardar(chat, `t:${mensaje}`, texto);

export function ordenarBorrador(plano) {
  const campos = [];
  for (let i = 0; i < plano.length; i += 2) {
    const [tipo, mensaje] = plano[i].split(':');
    campos.push({ campo: plano[i], tipo, mensaje: Number(mensaje), valor: plano[i + 1] });
  }
  campos.sort((a, b) => a.mensaje - b.mensaje);
  const fotos = campos.filter((c) => c.tipo === 'f').map((c) => JSON.parse(c.valor));
  // La portada es la marcada con "portada"; si no hay, la primera enviada.
  const portada = fotos.findIndex((f) => f.portada);
  if (portada > 0) fotos.unshift(...fotos.splice(portada, 1));
  return {
    fotos: fotos.map((f) => f.id),
    texto: campos.filter((c) => c.tipo === 't').map((c) => c.valor).join('\n\n'),
    campos: campos.map((c) => c.campo),
  };
}

export const leerBorrador = async (chat) => ordenarBorrador((await redis('HGETALL', kBorrador(chat))) ?? []);
export const borrarBorrador = (chat) => redis('DEL', kBorrador(chat));
export const quitarDelBorrador = (chat, campos) =>
  campos.length ? redis('HDEL', kBorrador(chat), ...campos) : null;

export async function guardarTrabajo(id, trabajo) {
  await redis('SET', kTrabajo(id), JSON.stringify(trabajo), 'EX', 7 * DIA);
}
export async function leerTrabajo(id) {
  const valor = await redis('GET', kTrabajo(id));
  return valor ? JSON.parse(valor) : null;
}

export const marcarUltimo = (chat, id) => redis('SET', kUltimo(chat), id, 'EX', 7 * DIA);
export const leerUltimo = (chat) => redis('GET', kUltimo(chat));
export const olvidarUltimo = (chat) => redis('DEL', kUltimo(chat));

// Evita publicar dos veces si se pulsa el botón repetidamente.
export const tomarCandado = async (id) => (await redis('SET', kCandado(id), '1', 'NX', 'EX', 7 * DIA)) === 'OK';
export const soltarCandado = (id) => redis('DEL', kCandado(id));

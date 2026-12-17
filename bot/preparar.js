// Paso 1 (GitHub Actions): texto -> datos validados -> resumen con botones en Telegram.
import { extraerDatos } from './lib/claude.js';
import { resumen, validar } from './lib/propiedad.js';
import { boton, enviar, telegram } from './lib/telegram.js';
import { guardarTrabajo, leerTrabajo, leerUltimo } from './lib/almacen.js';

const id = process.env.TRABAJO;
const trabajo = await leerTrabajo(id);
if (!trabajo) throw new Error('El trabajo no existe o caducó');

const { casa, faltan, avisos } = validar(await extraerDatos(trabajo.texto), trabajo.texto);

if ((await leerUltimo(trabajo.chat)) !== id) {
  console.log('Cancelado o sustituido por otro resumen');
} else if (faltan.length) {
  await enviar(
    trabajo.chat,
    `🤔 No encuentro en el texto: ${faltan.join(', ')}.\n\nNo me lo invento: escríbemelo (ej. "3 habitaciones y 2 baños") y vuelve a mandar /publicar.`,
  );
} else {
  await guardarTrabajo(id, { ...trabajo, casa });
  await telegram('sendPhoto', { chat_id: trabajo.chat, photo: trabajo.fotos[0], caption: '🖼 Portada' }).catch(() =>
    // Las imágenes enviadas como archivo no se pueden reenviar como foto.
    telegram('sendDocument', { chat_id: trabajo.chat, document: trabajo.fotos[0], caption: '🖼 Portada' }),
  );
  await enviar(
    trabajo.chat,
    `${resumen(casa, trabajo.fotos.length, avisos)}`,
    { reply_markup: { inline_keyboard: [[boton('✅ Publicar', `publicar:${id}`), boton('❌ Cancelar', `cancelar:${id}`)]] } },
  );
  await enviar(trabajo.chat, '¿Algo mal? Escríbeme la corrección (ej. "el precio es 150 mil") y manda /publicar otra vez.');
}

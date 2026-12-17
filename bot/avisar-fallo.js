// Si algo falla en GitHub Actions, lo dice en Telegram y permite reintentar.
import { boton, enviar } from './lib/telegram.js';
import { leerTrabajo, soltarCandado } from './lib/almacen.js';

const { TRABAJO, MODO, SUBIDO, REGISTRO } = process.env;
const trabajo = await leerTrabajo(TRABAJO);

if (!trabajo) {
  console.log('El trabajo caducó: no hay a quién avisar');
} else if (SUBIDO === 'true') {
  await enviar(trabajo.chat, `⚠️ La casa se guardó, pero falló el último aviso. Revisa la web en unos minutos.\n${REGISTRO}`);
} else if (MODO === 'publicar') {
  await soltarCandado(TRABAJO);
  await enviar(trabajo.chat, `❌ No se pudo publicar. La web sigue como estaba.\nDetalles: ${REGISTRO}`, {
    reply_markup: { inline_keyboard: [[boton('🔁 Reintentar', `publicar:${TRABAJO}`), boton('❌ Cancelar', `cancelar:${TRABAJO}`)]] },
  });
} else {
  await enviar(trabajo.chat, `❌ No pude preparar el resumen. Si agotaste el límite de Claude, espera a que se renueve.\nTus fotos siguen guardadas: manda /publicar otra vez.\nDetalles: ${REGISTRO}`);
}

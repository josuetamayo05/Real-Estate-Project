// Conecta el bot con la web. Se ejecuta una vez: npm run bot:webhook
// Lee TELEGRAM_BOT_TOKEN y TELEGRAM_WEBHOOK_SECRET de .env.bot.local (ignorado por git).
import { telegram } from './lib/telegram.js';

const secreto = process.env.TELEGRAM_WEBHOOK_SECRET ?? '';
if (!/^[\w-]{32,256}$/.test(secreto)) {
  throw new Error('TELEGRAM_WEBHOOK_SECRET debe tener 32 caracteres o más (letras, números, _ o -)');
}
await telegram('setWebhook', {
  url: 'https://www.mariannehouses.com/api/telegram',
  secret_token: secreto,
  max_connections: 1, // de uno en uno, para que /publicar no adelante a las fotos
  allowed_updates: ['message', 'edited_message', 'callback_query'],
});
await telegram('setMyCommands', {
  commands: [
    { command: 'publicar', description: 'Preparar el resumen de la casa' },
    { command: 'estado', description: 'Ver qué llevo guardado' },
    { command: 'cancelar', description: 'Borrar todo y empezar de nuevo' },
    { command: 'ayuda', description: 'Cómo funciona' },
  ],
});
const { url, last_error_message: error } = await telegram('getWebhookInfo', {});
console.log(`✅ Bot conectado a ${url}${error ? `\n⚠️ Último error: ${error}` : ''}`);

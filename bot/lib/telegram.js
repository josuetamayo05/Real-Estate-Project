const token = () => {
  if (!process.env.TELEGRAM_BOT_TOKEN) throw new Error('Falta TELEGRAM_BOT_TOKEN');
  return process.env.TELEGRAM_BOT_TOKEN;
};

// Los errores de red pueden incluir la URL, que lleva el token: nunca se propagan tal cual.
async function pedir(url, opciones, accion) {
  let res;
  try {
    res = await fetch(url, { signal: AbortSignal.timeout(60_000), ...opciones });
  } catch {
    throw new Error(`Telegram no respondió (${accion})`);
  }
  return res;
}

export async function telegram(metodo, datos) {
  const res = await pedir(
    `https://api.telegram.org/bot${token()}/${metodo}`,
    { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(datos) },
    metodo,
  );
  const cuerpo = await res.json().catch(() => ({}));
  if (!cuerpo.ok) throw new Error(`Telegram ${metodo}: ${cuerpo.description ?? res.status}`);
  return cuerpo.result;
}

export const enviar = (chat, text, extra = {}) =>
  telegram('sendMessage', { chat_id: chat, text, link_preview_options: { is_disabled: true }, ...extra });

export const boton = (text, callback_data) => ({ text, callback_data });

export async function descargar(fileId) {
  const { file_path } = await telegram('getFile', { file_id: fileId });
  const res = await pedir(`https://api.telegram.org/file/bot${token()}/${file_path}`, {}, 'descarga');
  if (!res.ok) throw new Error(`No se pudo descargar una foto de Telegram (${res.status})`);
  return res.blob();
}

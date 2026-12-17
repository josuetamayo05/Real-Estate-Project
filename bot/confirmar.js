// Paso 3 (GitHub Actions): tras el push, espera a que Vercel publique y manda el link.
import { enviar } from './lib/telegram.js';
import { guardarTrabajo, leerTrabajo, olvidarUltimo, quitarDelBorrador } from './lib/almacen.js';

const SITIO = 'https://www.mariannehouses.com';
const { TRABAJO, CASA, SLUG } = process.env;

const trabajo = await leerTrabajo(TRABAJO);
await guardarTrabajo(TRABAJO, { ...trabajo, publicado: SLUG });
await quitarDelBorrador(trabajo.chat, trabajo.campos);
await olvidarUltimo(trabajo.chat);

let visible = false;
for (let i = 0; i < 30 && !visible; i++) {
  const mapa = await fetch(`${SITIO}/sitemap.xml`, { signal: AbortSignal.timeout(15_000) })
    .then((r) => r.text())
    .catch(() => '');
  visible = mapa.includes(`/propiedad/${SLUG}<`);
  if (!visible) await new Promise((r) => setTimeout(r, 10_000));
}

const link = `${SITIO}/propiedad/${SLUG}`;
await enviar(
  trabajo.chat,
  visible
    ? `✅ ${CASA} ya está en la web:\n${link}`
    : `⏳ ${CASA} está guardada, pero Vercel aún no la muestra. Revisa este link en unos minutos:\n${link}`,
);

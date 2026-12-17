// Paso 2 (GitHub Actions): fotos -> Cloudinary -> nueva entrada en mockProperties.ts.
// El build, el commit y el push los hace el workflow después.
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { descargar } from './lib/telegram.js';
import { leerTrabajo } from './lib/almacen.js';
import { insertarCasa, siguienteId, slugUnico } from './lib/propiedad.js';

const ARCHIVO = new URL('../src/data/mockProperties.ts', import.meta.url);
const CLOUDINARY = 'https://api.cloudinary.com/v1_1/fscqxubu/image/upload';

async function subir(fileId, carpeta) {
  const foto = await descargar(fileId);
  for (let intento = 1; ; intento++) {
    const datos = new FormData();
    datos.append('file', foto, 'foto.jpg');
    datos.append('upload_preset', 'marianne_houses');
    datos.append('folder', carpeta);
    const res = await fetch(CLOUDINARY, { method: 'POST', body: datos, signal: AbortSignal.timeout(90_000) }).catch(() => null);
    if (res?.ok) return (await res.json()).secure_url;
    if (intento === 3) throw new Error(`Cloudinary rechazó una foto (${res?.status ?? 'sin respuesta'})`);
  }
}

const trabajo = await leerTrabajo(process.env.TRABAJO);
if (!trabajo?.casa) throw new Error('El trabajo no existe o no tiene resumen');
if (trabajo.publicado) throw new Error('Esta casa ya se publicó');

const codigo = readFileSync(ARCHIVO, 'utf8');
const id = siguienteId(codigo);
const slug = slugUnico(trabajo.casa.title, codigo);

const imagenes = [];
for (let i = 0; i < trabajo.fotos.length; i += 4) {
  const grupo = trabajo.fotos.slice(i, i + 4).map((f) => subir(f, `properties/${id}`));
  imagenes.push(...(await Promise.all(grupo)));
  console.log(`Fotos: ${imagenes.length}/${trabajo.fotos.length}`);
}

writeFileSync(ARCHIVO, insertarCasa(codigo, { id, slug, casa: trabajo.casa, imagenes }));
appendFileSync(process.env.GITHUB_OUTPUT, `id=${id}\nslug=${slug}\n`);

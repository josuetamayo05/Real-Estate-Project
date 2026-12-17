import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { POST } from '../../api/telegram.js';

Object.assign(process.env, {
  TELEGRAM_BOT_TOKEN: 'T', TELEGRAM_WEBHOOK_SECRET: 'secreto', TELEGRAM_OWNER_ID: '7',
  KV_REST_API_URL: 'https://redis.test', KV_REST_API_TOKEN: 'R', GITHUB_REPO: 'a/b', GITHUB_DISPATCH_TOKEN: 'G',
});

let datos, enviados, lanzados, githubCae;
beforeEach(() => { datos = new Map(); enviados = []; lanzados = []; githubCae = false; });

// Redis, Telegram y GitHub de mentira
globalThis.fetch = async (url, { body } = {}) => {
  const cuerpo = JSON.parse(body);
  if (url.startsWith('https://redis.test')) {
    const [c, k, ...r] = cuerpo;
    const hash = () => datos.get(k) ?? datos.set(k, new Map()).get(k);
    const hacer = {
      HSET: () => hash().set(r[0], r[1]).size, EXPIRE: () => 1, HGETALL: () => [...(datos.get(k) ?? [])].flat(),
      HDEL: () => r.forEach((f) => hash().delete(f)), GET: () => datos.get(k) ?? null, DEL: () => datos.delete(k),
      SET: () => (r.includes('NX') && datos.has(k) ? null : (datos.set(k, r[0]), 'OK')),
    };
    return Response.json({ result: hacer[c]() ?? null });
  }
  if (url.startsWith('https://api.github.com')) {
    if (githubCae) return new Response(null, { status: 500 });
    lanzados.push(cuerpo.inputs);
    return new Response(null, { status: 204 });
  }
  enviados.push({ metodo: url.split('/').pop(), ...cuerpo });
  return Response.json({ ok: true, result: {} });
};

const llamar = (aviso, secreto = 'secreto') =>
  POST(new Request('https://x/api/telegram', { method: 'POST', headers: { 'x-telegram-bot-api-secret-token': secreto }, body: JSON.stringify(aviso) }));
const mensaje = (message_id, extra, from = 7) => ({ message: { message_id, from: { id: from }, chat: { id: from, type: 'private' }, ...extra } });
const foto = (n, extra) => mensaje(n, { photo: [{ file_id: 'mini' }, { file_id: `foto${n}`, file_size: 9 }], ...extra });
const pulsar = (data) => ({ callback_query: { id: 'q', from: { id: 7 }, data, message: { message_id: 99, chat: { id: 7, type: 'private' } } } });
const trabajo = (id) => JSON.parse(datos.get(`trabajo:${id}`));

test('rechaza avisos sin el secreto y a desconocidos', async () => {
  assert.equal((await llamar(mensaje(1, { text: 'hola' }), 'otro')).status, 401);
  await llamar(mensaje(1, { text: '/publicar' }, 8));
  assert.equal(datos.size + enviados.length, 0);
});

test('junta fotos y texto en orden, sin duplicar reenvíos, y respeta la portada', async () => {
  for (const n of [3, 1, 1]) await llamar(foto(n));
  await llamar(foto(2, { caption: 'Portada' }));
  await llamar(mensaje(4, { text: 'Casa en Miramar' }));
  await llamar(mensaje(5, { text: '/publicar' }));
  assert.equal(lanzados[0].modo, 'preparar');
  const t = trabajo(lanzados[0].trabajo);
  assert.deepEqual(t.fotos, ['foto2', 'foto1', 'foto3']);
  assert.equal(t.texto, 'Casa en Miramar');
});

test('no lanza nada si faltan fotos o texto', async () => {
  await llamar(mensaje(1, { text: '/publicar' }));
  await llamar(foto(2));
  await llamar(mensaje(3, { text: '/publicar' }));
  assert.equal(lanzados.length, 0);
});

test('publica una sola vez aunque se pulse dos veces, y solo el último resumen', async () => {
  await llamar(foto(1));
  await llamar(mensaje(2, { text: 'Casa' }));
  await llamar(mensaje(3, { text: '/publicar' }));
  await llamar(mensaje(4, { text: '/publicar' }));
  const [viejo, nuevo] = lanzados.map((l) => l.trabajo);
  for (const id of [viejo, nuevo]) datos.set(`trabajo:${id}`, JSON.stringify({ ...trabajo(id), casa: {} }));
  await llamar(pulsar(`publicar:${viejo}`));
  githubCae = true;
  await llamar(pulsar(`publicar:${nuevo}`));
  githubCae = false;
  await llamar(pulsar(`publicar:${nuevo}`));
  await llamar(pulsar(`publicar:${nuevo}`));
  assert.deepEqual(lanzados.slice(2), [{ modo: 'publicar', trabajo: nuevo }]);
});

test('cancelar borra el borrador e invalida el resumen', async () => {
  await llamar(foto(1));
  await llamar(mensaje(2, { text: 'Casa' }));
  await llamar(mensaje(3, { text: '/publicar' }));
  await llamar(pulsar(`cancelar:${lanzados[0].trabajo}`));
  await llamar(pulsar(`publicar:${lanzados[0].trabajo}`));
  assert.equal(lanzados.length, 1);
  assert.ok(!datos.has('borrador:7'));
});

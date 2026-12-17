import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { insertarCasa, literal, siguienteId, slugUnico, validar } from '../lib/propiedad.js';

const codigo = readFileSync(new URL('../../src/data/mockProperties.ts', import.meta.url), 'utf8');
const TEXTO = 'Casa en Miramar. Garaje. 3 habitaciones, 1 baño. Precio: $165,000';
const datos = (cambios = {}, citas = {}) => ({
  operation: null, propertyType: 'Casa', zone: 'Miramar', price: 165000, bedrooms: 3, bathrooms: 1, parking: 1, area: null,
  title: 'Casa en Miramar', description: 'Una casa.', features: ['Garaje'], ...cambios,
  citas: { zone: 'Miramar', price: '$165,000', bedrooms: '3 habitaciones', bathrooms: '1 baño', parking: 'Garaje', area: null, ...citas },
});

test('acepta los datos que están en el texto', () => {
  const { casa, faltan, avisos } = validar(datos(), TEXTO);
  assert.deepEqual(faltan, []);
  assert.equal(casa.price, 165000);
  assert.equal(casa.area, 0);
  assert.ok(!avisos.some((a) => a.startsWith('Revisa')));
});

test('descarta un dato inventado aunque traiga cita', () => {
  const { casa, faltan } = validar(datos({ area: 450, bathrooms: 4 }, { area: '450 m²', bathrooms: '4 baños' }), TEXTO);
  assert.equal(casa.area, 0);
  assert.deepEqual(faltan, ['los baños']);
});

test('avisa si el número no coincide con la cita', () => {
  const { avisos } = validar(datos({ price: 265000, bedrooms: 5 }), TEXTO);
  assert.equal(avisos.filter((a) => a.startsWith('Revisa')).length, 2);
});

test('entiende precios escritos de varias formas', () => {
  for (const [price, cita] of [[160000, '160 mil'], [1200000, '1 200 000'], [1200000, '1.2 millones']]) {
    const { avisos } = validar(datos({ price }, { price: cita }), `${TEXTO} ${cita}`);
    assert.ok(!avisos.some((a) => a.startsWith('Revisa')), cita);
  }
});

test('el texto no puede salirse de las comillas', () => {
  const malo = `it's \\' \n, hack: process.exit(), \${x} \u2028`;
  assert.equal(new Function(`return ${literal(malo)}`)(), malo.replace('\u2028', ' '));
});

test('inserta al final sin tocar las casas existentes', () => {
  const { casa } = validar(datos({ title: "Casa d'Oro en Miramar" }), TEXTO);
  const id = siguienteId(codigo);
  const nuevo = insertarCasa(codigo, { id, slug: slugUnico(casa.title, codigo), casa, imagenes: ['https://x/1.jpg'] });
  const fin = codigo.lastIndexOf('\n];');
  assert.ok(nuevo.startsWith(codigo.slice(0, fin).trimEnd()));
  assert.ok(nuevo.endsWith(codigo.slice(fin)));
  const evaluar = (c) => new Function(c.replace(/^import.*$/m, '').replace(/: Property\[\]/, '').replace(/export /g, '') + '\nreturn mockProperties;')();
  const [antes, despues] = [evaluar(codigo), evaluar(nuevo)];
  assert.deepEqual(despues.slice(0, -1), antes);
  assert.equal(despues.at(-1).id, id);
  assert.deepEqual(Object.keys(despues.at(-1)), Object.keys(antes.at(-1)));
  assert.equal(siguienteId(nuevo), `casa-${Number(id.slice(5)) + 1}`);
  assert.notEqual(slugUnico(casa.title, nuevo), despues.at(-1).slug);
});

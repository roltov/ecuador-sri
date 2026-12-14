import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { generarClaveAcceso, leerComprobante, validarCedula, validarClaveAcceso, validarRuc } from '../src/index.ts';

const carpeta = new URL('../casos/xml/', import.meta.url);

test('ninguna entrada dañada lanza una excepción', () => {
  for (const nombre of readdirSync(carpeta)) {
    const xml = readFileSync(new URL(nombre, carpeta), 'utf8');
    for (let corte = 0; corte < xml.length; corte += 7) {
      leerComprobante(xml.slice(0, corte));
      leerComprobante(xml.slice(0, corte) + '<' + xml.slice(corte + 1));
      leerComprobante(xml.slice(0, corte) + xml.slice(corte + 25));
    }
  }
});

test('entradas que no son texto no lanzan', () => {
  for (const basura of [undefined, null, 123, {}]) {
    assert.equal(validarCedula(basura as never).valido, false);
    assert.equal(validarRuc(basura as never).valido, false);
    assert.equal(validarClaveAcceso(basura as never).valido, false);
    assert.equal(leerComprobante(basura as never).valido, false);
  }
});

test('límites del XML', () => {
  assert.equal(leerComprobante('<a>'.repeat(10_000)).errores[0]!.codigo, 'XML_DEMASIADO_PROFUNDO');
  assert.equal(leerComprobante('<a>' + 'x'.repeat(5_000_001)).errores[0]!.codigo, 'XML_DEMASIADO_GRANDE');
  assert.equal(leerComprobante('%PDF-1.7').errores[0]!.codigo, 'XML_NO_ES_XML');
});

test('una etiqueta sin cierre muy larga se resuelve rápido', () => {
  const inicio = performance.now();
  leerComprobante('<a ' + 'x="1" '.repeat(20_000));
  leerComprobante('<a' + ' '.repeat(100_000));
  leerComprobante('<a>' + '&'.repeat(100_000) + '</a>');
  assert.ok(performance.now() - inicio < 2000);
});

test('generar la clave explica cada campo mal dado', () => {
  const r = generarClaveAcceso({ fechaEmision: '15/01/2026', tipoComprobante: '9', ruc: '1', ambiente: '0', establecimiento: '1', puntoEmision: '1', secuencial: '', codigoNumerico: '1' });
  assert.equal(r.valido, false);
  assert.equal(r.errores.length, 8);
});

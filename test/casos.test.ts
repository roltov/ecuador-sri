import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  digitoModulo11,
  generarClaveAcceso,
  leerComprobante,
  REGLAS,
  validarCedula,
  validarClaveAcceso,
  validarIdentificacion,
  validarRuc,
  type Problema,
} from '../src/index.ts';

const leer = (ruta: string) => readFileSync(new URL(`../casos/${ruta}`, import.meta.url), 'utf8');
const json = (ruta: string) => JSON.parse(leer(ruta));
const codigos = (lista: Problema[]) => lista.map((p) => p.codigo).sort();

function mismoResultado(obtenido: { valido: boolean; errores: Problema[]; avisos: Problema[] }, caso: { valido: boolean; errores: string[]; avisos: string[] }) {
  assert.deepEqual(
    { valido: obtenido.valido, errores: codigos(obtenido.errores), avisos: codigos(obtenido.avisos) },
    { valido: caso.valido, errores: [...caso.errores].sort(), avisos: [...caso.avisos].sort() },
  );
  for (const p of [...obtenido.errores, ...obtenido.avisos]) {
    assert.ok(p.mensaje.length > 10, `sin mensaje: ${p.codigo}`);
    assert.ok(p.regla in REGLAS, `regla desconocida: ${p.regla}`);
  }
}

/** Todo lo que declara `esperado` debe estar en `obtenido`; los arreglos, con el mismo largo. */
function contiene(obtenido: unknown, esperado: unknown, ruta: string) {
  if (esperado === null || typeof esperado !== 'object') {
    assert.equal(obtenido, esperado, ruta);
    return;
  }
  assert.ok(obtenido !== null && typeof obtenido === 'object', `${ruta} no existe`);
  if (Array.isArray(esperado)) assert.equal((obtenido as unknown[]).length, esperado.length, `${ruta}.length`);
  for (const [k, v] of Object.entries(esperado)) contiene((obtenido as Record<string, unknown>)[k], v, `${ruta}.${k}`);
}

test('identificación', async (t) => {
  for (const caso of json('identificacion.json')) {
    await t.test(caso.id, () => {
      const r =
        caso.funcion === 'cedula'
          ? validarCedula(caso.entrada)
          : caso.funcion === 'ruc'
            ? validarRuc(caso.entrada)
            : validarIdentificacion(caso.entrada, caso.codigoTipo);
      mismoResultado(r, caso);
      assert.equal(r.tipo ?? null, caso.tipo);
    });
  }
});

test('clave de acceso', async (t) => {
  const datos = json('clave-acceso.json');
  for (const c of datos.digito) await t.test(c.id, () => assert.equal(digitoModulo11(c.cadena), c.digito));
  for (const c of datos.casos) await t.test(c.id, () => mismoResultado(validarClaveAcceso(c.entrada), c));
  for (const c of datos.generacion) {
    await t.test(`generar ${c.id}`, () => {
      const r = generarClaveAcceso(c.datos);
      assert.equal(r.claveAcceso, c.claveAcceso);
      assert.equal(validarClaveAcceso(r.claveAcceso!).valido, true);
    });
  }
});

test('comprobantes XML', async (t) => {
  for (const caso of json('comprobantes.json')) {
    await t.test(caso.id, () => {
      const r = leerComprobante(leer(caso.archivo));
      mismoResultado(r, caso);
      if (caso.comprobante) contiene(r.comprobante, caso.comprobante, 'comprobante');
    });
  }
});

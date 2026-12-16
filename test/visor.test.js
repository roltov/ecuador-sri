import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { strFromU8, unzipSync } from 'fflate';
import { generarExcel } from '../demo/excel.js';
import { leerLote, limiteLote, MAXIMO_ARCHIVOS, MAXIMO_BYTES_LOTE } from '../demo/lote.js';

const xml = (nombre) => readFileSync(new URL(`../casos/xml/${nombre}.xml`, import.meta.url), 'utf8');
const archivo = (nombre, contenido = xml(nombre)) => new File([contenido], `${nombre}.xml`);

test('deduplica por clave y conserva la lectura válida con autorización, independientemente del nombre', async () => {
  const filas = await leerLote([
    archivo('factura'),
    archivo('factura-no-autorizada'),
    archivo('factura-autorizada'),
    archivo('otra-copia', xml('factura-autorizada')),
    archivo('retencion-2.0.0'),
  ]);

  assert.deepEqual(filas.map(({ duplicadoDe }) => duplicadoDe), [
    'factura-autorizada.xml', 'factura-autorizada.xml', undefined, 'factura-autorizada.xml', undefined,
  ]);
  assert.equal(filas[1].lectura.errores[0].codigo, 'COMPROBANTE_NO_AUTORIZADO');
  assert.equal(filas[2].lectura.valido, true);
});

test('reporta errores de lectura, XML y tamaño sin descartar los demás comprobantes', async () => {
  const ilegible = { name: 'ilegible.xml', size: 8, arrayBuffer: async () => { throw new Error('Lectura fallida'); } };
  const grande = { name: 'grande.xml', size: 5_000_001, arrayBuffer: () => assert.fail('No debe leerlo') };
  const utf16 = Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(xml('factura-autorizada'), 'utf16le')]);
  const filas = await leerLote([archivo('cortado'), ilegible, grande, archivo('bytes', Uint8Array.of(0x80)), archivo('utf16', utf16)]);
  assert.equal(filas[0].lectura.valido, false);
  assert.equal(filas[0].duplicadoDe, undefined);
  assert.equal(filas[1].lectura.errores[0].codigo, 'ARCHIVO_ILEGIBLE');
  assert.equal(filas[2].lectura.errores[0].codigo, 'ARCHIVO_GRANDE');
  assert.equal(filas[3].lectura.errores[0].codigo, 'ARCHIVO_ILEGIBLE');
  assert.equal(filas[4].lectura.valido, true);
});

test('aplica los límites de cantidad y tamaño del lote', () => {
  const archivos = Array.from({ length: MAXIMO_ARCHIVOS }, () => ({ size: 1 }));
  assert.equal(limiteLote(archivos), undefined);
  assert.match(limiteLote([...archivos, { size: 1 }]), /200 archivos/);
  assert.equal(limiteLote([{ size: MAXIMO_BYTES_LOTE }]), undefined);
  assert.match(limiteLote([{ size: MAXIMO_BYTES_LOTE }, { size: 1 }]), /50 MB/);
});

test('exporta un XLSX con datos únicos, importes numéricos y texto inerte', async () => {
  const filas = await leerLote([
    archivo('factura'),
    archivo('=1+2 & <original>', xml('factura-autorizada')),
    archivo('cortado'),
    archivo('retencion-2.0.0'),
  ]);
  const factura = filas[1].lectura.comprobante;
  factura.emisor.razonSocial = 'Comercial _x000D_ & Cía.';
  const libro = generarExcel(filas, { factura: 'Factura', comprobanteRetencion: 'Retención' });
  assert.equal(libro.type, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  const partes = unzipSync(new Uint8Array(await libro.arrayBuffer()));
  const libroXml = strFromU8(partes['xl/workbook.xml']);
  const comprobantes = strFromU8(partes['xl/worksheets/sheet1.xml']);
  const incidencias = strFromU8(partes['xl/worksheets/sheet2.xml']);
  assert.match(libroXml, /name="Comprobantes"/);
  assert.match(libroXml, /name="Incidencias"/);
  assert.equal((comprobantes.match(/<row /g) ?? []).length, 3);
  assert.ok(comprobantes.includes(`<c r="J2"><v>${factura.totales.totalCentavos / 100}</v></c>`));
  assert.match(comprobantes, /r="G2" t="inlineStr".*\d{49}/);
  assert.match(comprobantes, /r="A2" t="inlineStr"><is><t xml:space="preserve">=1\+2 &amp; &lt;original&gt;\.xml/);
  assert.match(comprobantes, /Comercial _x005F_x000D_ &amp; Cía\./);
  assert.doesNotMatch(comprobantes, /<f[ >]/);
  assert.match(incidencias, /factura\.xml/);
  assert.match(incidencias, /cortado\.xml/);
  assert.doesNotMatch(comprobantes, /cortado\.xml/);
});

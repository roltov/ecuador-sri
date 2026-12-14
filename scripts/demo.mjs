// Arma demo/index.html: un solo archivo, con la librería dentro, que abre sin servidor.
// Requiere `npm run build` antes.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8').replaceAll('\r\n', '\n');

// En orden de dependencia.
const modulos = ['reglas', 'catalogos', 'identificacion', 'clave-acceso', 'xml', 'comprobante'];
const libreria = modulos
  .map((m) => leer(`dist/${m}.js`).replace(/^import .*;\n/gm, '').replace(/^export /gm, ''))
  .join('\n');

const ejemplos = {
  factura: 'factura-autorizada',
  rechazada: 'factura-no-autorizada',
  retencion: 'retencion-2.0.0',
  cortado: 'cortado',
};
const textos = Object.fromEntries(Object.entries(ejemplos).map(([id, nombre]) => [id, leer(`casos/xml/${nombre}.xml`)]));
const ejemplo = `const EJEMPLOS = ${JSON.stringify(textos).replaceAll('<', '\\u003c')};`;
const js = `\n'use strict';\n${libreria}\n${ejemplo}\n${leer('demo/app.js')}`;
if (/<\/script/i.test(js)) throw new Error('El código contiene </script');

const hash = (texto) => `sha256-${createHash('sha256').update(texto).digest('base64')}`;
const plantilla = leer('demo/plantilla.html');
const css = /<style>([\s\S]*?)<\/style>/.exec(plantilla)[1];

const html = plantilla
  .replace('__HASH_JS__', () => hash(js))
  .replace('__HASH_CSS__', () => hash(css))
  .replace('__JS__', () => js);
writeFileSync(new URL('../demo/index.html', import.meta.url), html);
console.log(`demo/index.html (${Math.round(html.length / 1024)} kB)`);

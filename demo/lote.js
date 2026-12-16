import { leerComprobante } from '../src/comprobante.ts';
import { validarClaveAcceso } from '../src/clave-acceso.ts';
import { MAXIMO_CARACTERES } from '../src/xml.ts';

export const MAXIMO_ARCHIVOS = 200;
export const MAXIMO_BYTES_LOTE = 50_000_000;

export function limiteLote(archivos) {
  if (archivos.length > MAXIMO_ARCHIVOS) return 'Elija hasta 200 archivos por lote.';
  const bytes = archivos.reduce((total, archivo) => total + archivo.size, 0);
  if (bytes > MAXIMO_BYTES_LOTE) return 'El lote supera los 50 MB. Divídalo en lotes más pequeños.';
}

function errorArchivo(codigo, mensaje) {
  return { valido: false, errores: [{ codigo, mensaje }], avisos: [] };
}

async function leerArchivo(archivo) {
  if (archivo.size > MAXIMO_CARACTERES) {
    return errorArchivo('ARCHIVO_GRANDE', 'El archivo supera los 5 MB.');
  }
  try {
    const datos = await archivo.arrayBuffer();
    // Los comprobantes usan UTF-8. También se admite UTF-16 si incluye marca de orden de bytes.
    const inicio = new Uint8Array(datos, 0, Math.min(datos.byteLength, 2));
    let codificacion = 'utf-8';
    if (inicio[0] === 0xff && inicio[1] === 0xfe) codificacion = 'utf-16le';
    if (inicio[0] === 0xfe && inicio[1] === 0xff) codificacion = 'utf-16be';
    return leerComprobante(new TextDecoder(codificacion, { fatal: true }).decode(datos));
  } catch {
    return errorArchivo('ARCHIVO_ILEGIBLE', 'No se pudo leer el archivo. Compruebe que sea un XML en UTF-8.');
  }
}

function calidadLectura(lectura) {
  if (!lectura.valido) return 0;
  return lectura.autorizacion?.estado === 'AUTORIZADO' ? 2 : 1;
}

export async function leerLote(archivos) {
  // Leer en serie evita mantener los XML originales en memoria al mismo tiempo.
  const filas = [];
  const principales = new Map();
  for (const archivo of archivos) {
    const lectura = await leerArchivo(archivo);
    const fila = { nombre: archivo.name, lectura, duplicadoDe: undefined };
    filas.push(fila);
    const clave = lectura.comprobante?.claveAcceso;
    if (!clave || !validarClaveAcceso(clave).valido) continue;
    const anterior = principales.get(clave);
    if (!anterior || calidadLectura(lectura) > calidadLectura(anterior.lectura)) {
      principales.set(clave, fila);
    }
  }

  for (const fila of filas) {
    const principal = principales.get(fila.lectura.comprobante?.claveAcceso);
    if (principal && principal !== fila) fila.duplicadoDe = principal.nombre;
  }
  return filas;
}

export function mensajesFila({ lectura, duplicadoDe }) {
  return [
    ...lectura.errores.map(({ mensaje }) => mensaje),
    ...lectura.avisos.map(({ mensaje }) => mensaje),
    ...(duplicadoDe === undefined ? [] : [`Clave repetida. Se conserva la lectura de «${duplicadoDe}».`]),
  ];
}

import { AMBIENTES, TIPOS_COMPROBANTE } from './catalogos.ts';
import { validarRuc } from './identificacion.ts';
import { problema, type Problema } from './reglas.ts';

export interface PartesClaveAcceso {
  /** AAAA-MM-DD */
  fechaEmision: string;
  tipoComprobante: string;
  ruc: string;
  ambiente: string;
  establecimiento: string;
  puntoEmision: string;
  secuencial: string;
  codigoNumerico: string;
  tipoEmision: string;
}

export interface ResultadoClaveAcceso {
  valido: boolean;
  errores: Problema[];
  avisos: Problema[];
  /** Presente cuando la clave tiene 49 dígitos, aunque algún campo sea inválido. */
  partes?: PartesClaveAcceso & { digitoVerificador: string };
}

/** Módulo 11 del numeral 5.2 de la ficha técnica: pesos 2 a 7 desde la derecha. */
export function digitoModulo11(cadena: string): number {
  let suma = 0;
  for (let i = 0; i < cadena.length; i++) {
    suma += Number(cadena[cadena.length - 1 - i]) * (2 + (i % 6));
  }
  const resultado = 11 - (suma % 11);
  return resultado === 11 ? 0 : resultado === 10 ? 1 : resultado;
}

function fechaReal(anio: number, mes: number, dia: number): boolean {
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));
  return fecha.getUTCFullYear() === anio && fecha.getUTCMonth() === mes - 1 && fecha.getUTCDate() === dia;
}

export function validarClaveAcceso(clave: string): ResultadoClaveAcceso {
  const rechazo = (error: Problema): ResultadoClaveAcceso => ({ valido: false, errores: [error], avisos: [] });
  if (typeof clave !== 'string' || clave === '') {
    return rechazo(problema('CLAVE_VACIA', 'clave.estructura', 'No se recibió la clave de acceso. Envíela como texto: como número pierde precisión.'));
  }
  if (!/^\d+$/.test(clave)) {
    return rechazo(problema('CLAVE_CARACTERES', 'clave.estructura', 'La clave de acceso solo tiene dígitos. Quite espacios, saltos de línea o guiones.'));
  }
  if (clave.length !== 49) {
    return rechazo(problema('CLAVE_LONGITUD', 'clave.estructura', `La clave de acceso tiene 49 dígitos y esta tiene ${clave.length}. Cópiela completa.`));
  }

  const dia = clave.slice(0, 2);
  const mes = clave.slice(2, 4);
  const anio = clave.slice(4, 8);
  const partes = {
    fechaEmision: `${anio}-${mes}-${dia}`,
    tipoComprobante: clave.slice(8, 10),
    ruc: clave.slice(10, 23),
    ambiente: clave.slice(23, 24),
    establecimiento: clave.slice(24, 27),
    puntoEmision: clave.slice(27, 30),
    secuencial: clave.slice(30, 39),
    codigoNumerico: clave.slice(39, 47),
    tipoEmision: clave.slice(47, 48),
    digitoVerificador: clave.slice(48),
  };

  const errores: Problema[] = [];
  const avisos: Problema[] = [];
  if (!fechaReal(Number(anio), Number(mes), Number(dia))) {
    errores.push(problema('CLAVE_FECHA', 'clave.fecha', `Los primeros ocho dígitos (${clave.slice(0, 8)}) no son una fecha real en formato día, mes y año.`));
  }
  if (!(partes.tipoComprobante in TIPOS_COMPROBANTE)) {
    errores.push(problema('CLAVE_TIPO_COMPROBANTE', 'clave.tipo_comprobante', `"${partes.tipoComprobante}" no es un tipo de comprobante (posiciones 9 y 10).`));
  }
  if (!(partes.ambiente in AMBIENTES)) {
    errores.push(problema('CLAVE_AMBIENTE', 'clave.ambiente', `El ambiente (posición 24) es 1 o 2, no ${partes.ambiente}.`));
  }
  if (partes.tipoEmision !== '1') {
    avisos.push(problema('CLAVE_TIPO_EMISION', 'clave.tipo_emision', `El tipo de emisión es ${partes.tipoEmision}; hoy solo existe el 1. Puede ser un comprobante del esquema anterior.`));
  }
  const esperado = digitoModulo11(clave.slice(0, 48));
  if (esperado !== Number(partes.digitoVerificador)) {
    errores.push(problema('CLAVE_DIGITO_VERIFICADOR', 'clave.modulo11', 'El dígito verificador no corresponde a los otros 48. Hay al menos un dígito mal copiado.'));
  }
  const ruc = validarRuc(partes.ruc);
  for (const p of [...ruc.errores, ...ruc.avisos]) {
    avisos.push({ ...p, mensaje: `RUC del emisor dentro de la clave: ${p.mensaje}` });
  }

  return { valido: errores.length === 0, errores, avisos, partes };
}

export interface ResultadoGeneracion {
  valido: boolean;
  errores: Problema[];
  claveAcceso?: string;
}

/** Arma la clave de 49 dígitos. `secuencial` se completa con ceros a la izquierda. */
export function generarClaveAcceso(datos: Omit<PartesClaveAcceso, 'tipoEmision'> & { tipoEmision?: string }): ResultadoGeneracion {
  const errores: Problema[] = [];
  const exigir = (campo: string, valor: string, patron: RegExp, ayuda: string) => {
    if (!patron.test(valor)) errores.push(problema(`CLAVE_${campo}`, 'clave.estructura', ayuda));
  };
  const fecha = /^(\d{4})-(\d{2})-(\d{2})$/.exec(datos.fechaEmision);
  if (!fecha || !fechaReal(Number(fecha[1]), Number(fecha[2]), Number(fecha[3]))) {
    errores.push(problema('CLAVE_FECHA', 'clave.fecha', 'fechaEmision debe ser una fecha real en formato AAAA-MM-DD.'));
  }
  const tipoEmision = datos.tipoEmision ?? '1';
  if (!(datos.tipoComprobante in TIPOS_COMPROBANTE)) {
    errores.push(problema('CLAVE_TIPO_COMPROBANTE', 'clave.tipo_comprobante', 'tipoComprobante debe ser 01, 03, 04, 05, 06 o 07.'));
  }
  if (!(datos.ambiente in AMBIENTES)) {
    errores.push(problema('CLAVE_AMBIENTE', 'clave.ambiente', 'ambiente debe ser "1" (pruebas) o "2" (producción).'));
  }
  exigir('RUC', datos.ruc, /^\d{13}$/, 'ruc debe tener 13 dígitos.');
  exigir('ESTABLECIMIENTO', datos.establecimiento, /^\d{3}$/, 'establecimiento debe tener 3 dígitos, por ejemplo "001".');
  exigir('PUNTO_EMISION', datos.puntoEmision, /^\d{3}$/, 'puntoEmision debe tener 3 dígitos, por ejemplo "001".');
  exigir('SECUENCIAL', datos.secuencial, /^\d{1,9}$/, 'secuencial debe tener de 1 a 9 dígitos.');
  exigir('CODIGO_NUMERICO', datos.codigoNumerico, /^\d{8}$/, 'codigoNumerico debe tener 8 dígitos.');
  exigir('TIPO_EMISION', tipoEmision, /^1$/, 'tipoEmision solo admite "1".');
  if (errores.length > 0 || !fecha) return { valido: false, errores };

  const base =
    `${fecha[3]}${fecha[2]}${fecha[1]}` +
    datos.tipoComprobante +
    datos.ruc +
    datos.ambiente +
    datos.establecimiento +
    datos.puntoEmision +
    datos.secuencial.padStart(9, '0') +
    datos.codigoNumerico +
    tipoEmision;
  return { valido: true, errores: [], claveAcceso: base + digitoModulo11(base) };
}

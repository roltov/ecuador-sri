import { problema, type Problema } from './reglas.ts';

export type TipoIdentificacion = 'cedula' | 'ruc_natural' | 'ruc_publico' | 'ruc_sociedad' | 'consumidor_final';

export interface ResultadoIdentificacion {
  valido: boolean;
  /** Ausente cuando no se pudo determinar. */
  tipo?: TipoIdentificacion;
  errores: Problema[];
  /** No invalidan el número, pero conviene revisarlos. */
  avisos: Problema[];
}

export const CONSUMIDOR_FINAL = '9999999999999';

const mal = (errores: Problema, tipo?: TipoIdentificacion): ResultadoIdentificacion => ({ valido: false, tipo, errores: [errores], avisos: [] });
const bien = (tipo: TipoIdentificacion, avisos: Problema[] = []): ResultadoIdentificacion => ({ valido: true, tipo, errores: [], avisos });

const provinciaValida = (numero: string) => {
  const p = Number(numero.slice(0, 2));
  return (p >= 1 && p <= 24) || p === 30;
};

function cumpleModulo10(numero: string): boolean {
  let suma = 0;
  for (let i = 0; i < 9; i++) {
    const producto = Number(numero[i]) * (i % 2 === 0 ? 2 : 1);
    suma += producto > 9 ? producto - 9 : producto;
  }
  return (10 - (suma % 10)) % 10 === Number(numero[9]);
}

function cumpleModulo11(numero: string, pesos: number[]): boolean {
  const suma = pesos.reduce((total, peso, i) => total + Number(numero[i]) * peso, 0);
  const verificador = (11 - (suma % 11)) % 11;
  return verificador === Number(numero[pesos.length]);
}

function formato(numero: unknown, largo: number, nombre: 'CEDULA' | 'RUC'): Problema | undefined {
  const regla = nombre === 'CEDULA' ? 'cedula.formato' : 'ruc.longitud';
  if (typeof numero !== 'string' || numero === '') {
    return problema(`${nombre}_VACIO`, regla, 'No se recibió ningún número. Envíelo como texto para no perder el cero inicial.');
  }
  if (!/^\d+$/.test(numero)) {
    return problema(`${nombre}_CARACTERES`, regla, 'Solo se admiten dígitos. Quite espacios, guiones o letras.');
  }
  if (numero.length !== largo) {
    const pista = numero.length === largo - 1 ? ' Si vino de una hoja de cálculo, probablemente perdió el cero inicial.' : '';
    return problema(`${nombre}_LONGITUD`, regla, `Debe tener ${largo} dígitos y tiene ${numero.length}.${pista}`);
  }
  return undefined;
}

export function validarCedula(numero: string): ResultadoIdentificacion {
  const error = formato(numero, 10, 'CEDULA');
  if (error) return mal(error);
  if (!provinciaValida(numero)) {
    return mal(problema('CEDULA_PROVINCIA', 'cedula.provincia', `Los dos primeros dígitos (${numero.slice(0, 2)}) no son un código de provincia (01 a 24, o 30).`));
  }
  if (Number(numero[2]) > 5) {
    return mal(problema('CEDULA_TERCER_DIGITO', 'cedula.tercer_digito', `El tercer dígito de una cédula va de 0 a 5 y este es ${numero[2]}.`));
  }
  if (!cumpleModulo10(numero)) {
    return mal(problema('CEDULA_DIGITO_VERIFICADOR', 'cedula.modulo10', 'El dígito verificador no corresponde. Revise si hay un dígito mal escrito o dos intercambiados.'));
  }
  return bien('cedula');
}

export function validarRuc(numero: string): ResultadoIdentificacion {
  const error = formato(numero, 13, 'RUC');
  if (error) return mal(error);
  if (numero === CONSUMIDOR_FINAL) {
    return mal(problema('RUC_ES_CONSUMIDOR_FINAL', 'identificacion.consumidor_final', '9999999999999 identifica al consumidor final; no es un RUC.'), 'consumidor_final');
  }
  if (!provinciaValida(numero)) {
    return mal(problema('RUC_PROVINCIA', 'ruc.provincia', `Los dos primeros dígitos (${numero.slice(0, 2)}) no son un código de provincia (01 a 24, o 30).`));
  }
  const tercero = Number(numero[2]);
  if (tercero === 7 || tercero === 8) {
    return mal(problema('RUC_TERCER_DIGITO', 'ruc.tercer_digito', `Ningún tipo de RUC conocido tiene ${tercero} como tercer dígito.`));
  }
  const tipo: TipoIdentificacion = tercero === 9 ? 'ruc_sociedad' : tercero === 6 ? 'ruc_publico' : 'ruc_natural';
  if (numero.endsWith('000')) {
    return mal(problema('RUC_ESTABLECIMIENTO', 'ruc.establecimiento', 'Los tres últimos dígitos no pueden ser 000; el RUC principal termina en 001.'), tipo);
  }

  const avisos: Problema[] = [];
  if (!numero.endsWith('001')) {
    avisos.push(problema('RUC_NO_TERMINA_EN_001', 'ruc.establecimiento', 'El RUC principal termina en 001. Confirme este número en la consulta del SRI.'));
  }
  const cumple =
    tipo === 'ruc_natural'
      ? cumpleModulo10(numero)
      : tipo === 'ruc_publico'
        ? cumpleModulo11(numero, [3, 2, 7, 6, 5, 4, 3, 2])
        : cumpleModulo11(numero, [4, 3, 2, 7, 6, 5, 4, 3, 2]);
  if (!cumple) {
    avisos.push(problema('RUC_DIGITO_VERIFICADOR', 'ruc.digito_verificador', 'El dígito verificador no sigue el algoritmo tradicional. Puede ser un error de escritura o un RUC emitido sin esa regla: confírmelo en la consulta del SRI.'));
  }
  return bien(tipo, avisos);
}

/**
 * Valida según el código de tipo de identificación de los comprobantes
 * (04 RUC, 05 cédula, 06 pasaporte, 07 consumidor final, 08 exterior).
 * Sin código, decide por la longitud.
 */
export function validarIdentificacion(numero: string, codigoTipo?: string): ResultadoIdentificacion {
  if (codigoTipo === undefined) {
    if (numero === CONSUMIDOR_FINAL) return bien('consumidor_final');
    return typeof numero === 'string' && numero.length === 13 ? validarRuc(numero) : validarCedula(numero);
  }
  switch (codigoTipo) {
    case '04':
      return validarRuc(numero);
    case '05':
      return validarCedula(numero);
    case '07':
      return numero === CONSUMIDOR_FINAL
        ? bien('consumidor_final')
        : mal(problema('CONSUMIDOR_FINAL_NUMERO', 'identificacion.consumidor_final', 'Una venta a consumidor final lleva 9999999999999.'));
    case '06':
    case '08':
      // Pasaporte e identificación del exterior no tienen formato definido.
      return typeof numero === 'string' && numero.trim() !== ''
        ? { valido: true, errores: [], avisos: [] }
        : mal(problema('IDENTIFICACION_VACIA', 'identificacion.tipo', 'Falta el número de identificación.'));
    default:
      return mal(problema('TIPO_IDENTIFICACION', 'identificacion.tipo', `El código de tipo de identificación "${codigoTipo}" no existe (04, 05, 06, 07 u 08).`));
  }
}

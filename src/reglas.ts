/**
 * Catálogo de reglas. Cada error y aviso apunta a una de estas, para que quien
 * lo reciba sepa si la regla sale de un documento oficial o no.
 */
export interface Regla {
  estado: 'oficial' | 'no_confirmada';
  descripcion: string;
  fuente: string;
}

const FICHA = 'SRI, Ficha técnica de comprobantes electrónicos esquema off-line, versión 2.34 (julio 2026)';
const PRACTICA = 'Práctica común en validadores públicos; no se halló un documento oficial que la defina';

const oficial = (descripcion: string, seccion: string): Regla => ({ estado: 'oficial', descripcion, fuente: `${FICHA}, ${seccion}` });
const noConfirmada = (descripcion: string, fuente: string = PRACTICA): Regla => ({ estado: 'no_confirmada', descripcion, fuente });

export const REGLAS = {
  'cedula.formato': noConfirmada('La cédula tiene 10 dígitos'),
  'cedula.provincia': noConfirmada('Los dos primeros dígitos son 01 a 24, o 30'),
  'cedula.tercer_digito': noConfirmada('El tercer dígito va de 0 a 5'),
  'cedula.modulo10': noConfirmada('El décimo dígito es un verificador módulo 10'),
  'ruc.longitud': oficial('El RUC tiene 13 dígitos', 'tabla 1'),
  'ruc.provincia': noConfirmada('Los dos primeros dígitos son 01 a 24, o 30'),
  'ruc.tercer_digito': noConfirmada('El tercer dígito es 0 a 5 (persona natural), 6 (entidad pública) o 9 (sociedad o extranjero)'),
  'ruc.establecimiento': noConfirmada('Los tres últimos dígitos no son 000 y en el RUC principal son 001'),
  'ruc.digito_verificador': noConfirmada(
    'Verificador módulo 10 (persona natural) o módulo 11 (sociedad y entidad pública). Hay RUC emitidos que no lo cumplen, por eso nunca se rechaza por esto',
    'Reportes de terceros que citan un comunicado del SRI de 2021 no localizado en sri.gob.ec',
  ),
  'identificacion.consumidor_final': oficial('El consumidor final se identifica con 9999999999999', 'tabla 6'),
  'identificacion.tipo': oficial('Códigos de tipo de identificación: 04, 05, 06, 07 y 08', 'tabla 6'),
  'clave.estructura': oficial('La clave de acceso tiene 49 dígitos en campos de ancho fijo', 'tabla 1'),
  'clave.fecha': oficial('Empieza con la fecha de emisión en formato ddmmaaaa', 'tabla 1'),
  'clave.tipo_comprobante': oficial('Tipos de comprobante: 01, 03, 04, 05, 06 y 07', 'tabla 3'),
  'clave.ambiente': oficial('Ambiente 1 (pruebas) o 2 (producción)', 'tabla 4'),
  'clave.tipo_emision': oficial('En el esquema off-line solo existe la emisión normal, código 1', 'tabla 2'),
  'clave.modulo11': oficial('El último dígito es un verificador módulo 11 con pesos 2 a 7; 11 pasa a 0 y 10 pasa a 1', 'numeral 5.2'),
  'xml.formato': oficial('El comprobante es un XML bien formado y en UTF-8; el signo & se escribe &amp;', 'tabla 7 y glosario'),
  'xml.seguridad': { estado: 'no_confirmada', descripcion: 'Se rechaza DOCTYPE y se limita tamaño y profundidad', fuente: 'Decisión de seguridad de esta librería' },
  'comprobante.estructura': oficial('Etiquetas obligatorias de cada tipo de comprobante', 'anexos 1, 3, 10 y 17'),
  'comprobante.coherencia_clave': oficial('La clave de acceso debe coincidir con los datos del comprobante (error 58)', 'numeral 11'),
  'comprobante.autorizacion': oficial('Solo un comprobante en estado AUTORIZADO tiene validez', 'numerales 5.11 y 5.12'),
  'comprobante.totales': noConfirmada('La suma de los detalles coincide con el total sin impuestos', 'Control propio; el SRI devuelve el error 52 ante diferencias de cálculo, sin publicar la fórmula'),
} satisfies Record<string, Regla>;

export type IdRegla = keyof typeof REGLAS;

export interface Problema {
  codigo: string;
  mensaje: string;
  regla: IdRegla;
}

export const problema = (codigo: string, regla: IdRegla, mensaje: string): Problema => ({ codigo, mensaje, regla });

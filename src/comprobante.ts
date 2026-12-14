import { AMBIENTES, FORMAS_PAGO, TIPOS_COMPROBANTE } from './catalogos.ts';
import { validarClaveAcceso } from './clave-acceso.ts';
import { validarIdentificacion } from './identificacion.ts';
import { problema, type Problema } from './reglas.ts';
import { ErrorXml, leerXml, type Nodo } from './xml.ts';

// Los importes van en centavos enteros. Cantidades, precios unitarios y
// porcentajes quedan como texto porque admiten hasta 6 decimales.

export interface Impuesto {
  codigo: string;
  codigoPorcentaje: string;
  tarifa?: string;
  baseCentavos: number;
  valorCentavos: number;
}

export interface Linea {
  codigo?: string;
  codigoAuxiliar?: string;
  descripcion: string;
  cantidad: string;
  precioUnitario?: string;
  descuentoCentavos?: number;
  totalSinImpuestosCentavos?: number;
  impuestos: Impuesto[];
}

export interface Parte {
  tipoIdentificacion?: string;
  identificacion: string;
  razonSocial: string;
  direccion?: string;
}

export interface DocumentoRelacionado {
  tipo?: string;
  numero?: string;
  /** AAAA-MM-DD */
  fecha?: string;
}

export interface Retencion {
  /** 1 renta, 2 IVA, 6 ISD. */
  impuesto: string;
  codigoRetencion: string;
  baseCentavos: number;
  porcentaje: string;
  valorCentavos: number;
  documento: DocumentoRelacionado;
}

export interface Pago {
  formaPago: string;
  descripcion?: string;
  totalCentavos: number;
  plazo?: string;
  unidadTiempo?: string;
}

export interface Destinatario {
  identificacion: string;
  razonSocial: string;
  direccion?: string;
  motivoTraslado?: string;
  documento: DocumentoRelacionado;
  lineas: Linea[];
}

export interface Comprobante {
  tipo: string;
  nombreTipo: string;
  version?: string;
  claveAcceso: string;
  ambiente: 'pruebas' | 'produccion';
  /** 001-001-000000001 */
  numero: string;
  fechaEmision?: string;
  emisor: {
    ruc: string;
    razonSocial: string;
    nombreComercial?: string;
    direccionMatriz?: string;
    direccionEstablecimiento?: string;
    /** Número de resolución, si el emisor es agente de retención. */
    agenteRetencion?: string;
    /** Leyenda del régimen RIMPE, si aplica. */
    contribuyenteRimpe?: string;
  };
  /** Comprador, sujeto retenido o proveedor. No existe en la guía de remisión. */
  receptor?: Parte;
  totales?: {
    sinImpuestosCentavos?: number;
    descuentoCentavos?: number;
    propinaCentavos?: number;
    totalCentavos: number;
    moneda?: string;
    impuestos: Impuesto[];
  };
  lineas: Linea[];
  pagos: Pago[];
  motivos: { razon: string; valorCentavos: number }[];
  documentoModificado?: DocumentoRelacionado;
  /** Motivo de una nota de crédito. */
  motivoModificacion?: string;
  periodoFiscal?: string;
  retenciones: Retencion[];
  guia?: {
    direccionPartida: string;
    transportista: Parte;
    placa: string;
    fechaInicio?: string;
    fechaFin?: string;
    destinatarios: Destinatario[];
  };
  infoAdicional: { nombre: string; valor: string }[];
}

export interface Autorizacion {
  estado: string;
  numero?: string;
  /** Tal como viene en el XML. */
  fecha?: string;
  ambiente?: string;
  mensajes: { identificador?: string; mensaje: string; tipo?: string; informacionAdicional?: string }[];
}

export interface ResultadoLectura {
  /** false si hay errores; `comprobante` puede venir igual, para mostrarlo. */
  valido: boolean;
  errores: Problema[];
  avisos: Problema[];
  comprobante?: Comprobante;
  /** Lo que dice el archivo. No prueba que el SRI lo haya autorizado. */
  autorizacion?: Autorizacion;
}

const INFO: Record<string, string> = {
  factura: 'infoFactura',
  liquidacionCompra: 'infoLiquidacionCompra',
  notaCredito: 'infoNotaCredito',
  notaDebito: 'infoNotaDebito',
  guiaRemision: 'infoGuiaRemision',
  comprobanteRetencion: 'infoCompRetencion',
};

const hijo = (nodo: Nodo | undefined, nombre: string) => nodo?.hijos.find((h) => h.nombre === nombre);
const hijos = (nodo: Nodo | undefined, nombre: string) => nodo?.hijos.filter((h) => h.nombre === nombre) ?? [];
const lista = (nodo: Nodo | undefined, contenedor: string, elemento: string) => hijos(hijo(nodo, contenedor), elemento);
const texto = (nodo: Nodo | undefined, nombre: string) => hijo(nodo, nombre)?.texto.trim() || undefined;

function fechaIso(valor: string | undefined): string | undefined {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(valor ?? '');
  return m ? `${m[3]}-${m[2]}-${m[1]}` : undefined;
}

function aCentavos(valor: string): number | undefined {
  const m = /^(-?)(\d{1,13})(?:\.(\d+))?$/.exec(valor);
  if (!m) return undefined;
  const decimales = (m[3] ?? '').padEnd(3, '0');
  const centavos = Number(m[2]) * 100 + Number(decimales.slice(0, 2)) + (decimales[2]! >= '5' ? 1 : 0);
  return m[1] ? -centavos : centavos;
}

/** Extrae campos anotando los que faltan o no se pueden leer. */
function lector(errores: Problema[]) {
  const falta = (nombre: string) =>
    errores.push(problema('COMPROBANTE_FALTA_CAMPO', 'comprobante.estructura', `Falta la etiqueta obligatoria <${nombre}> o está vacía.`));
  const requerido = (nodo: Nodo | undefined, nombre: string): string => {
    const valor = texto(nodo, nombre);
    if (valor === undefined) falta(nombre);
    return valor ?? '';
  };
  const opcional = (nodo: Nodo | undefined, nombre: string): number | undefined => {
    const valor = texto(nodo, nombre);
    if (valor === undefined) return undefined;
    const centavos = aCentavos(valor);
    if (centavos === undefined) {
      errores.push(problema('COMPROBANTE_IMPORTE', 'comprobante.estructura', `<${nombre}> no es un número con punto decimal: "${valor.slice(0, 30)}".`));
    }
    return centavos;
  };
  const centavos = (nodo: Nodo | undefined, nombre: string): number => {
    if (texto(nodo, nombre) === undefined) falta(nombre);
    return opcional(nodo, nombre) ?? 0;
  };
  return { requerido, centavos, opcional };
}

type Lector = ReturnType<typeof lector>;

const impuesto = (n: Nodo, l: Lector): Impuesto => ({
  codigo: l.requerido(n, 'codigo'),
  codigoPorcentaje: l.requerido(n, 'codigoPorcentaje'),
  tarifa: texto(n, 'tarifa'),
  baseCentavos: l.centavos(n, 'baseImponible'),
  valorCentavos: l.centavos(n, 'valor'),
});

const linea = (n: Nodo, l: Lector, conPrecios: boolean): Linea => ({
  codigo: texto(n, 'codigoPrincipal') ?? texto(n, 'codigoInterno'),
  codigoAuxiliar: texto(n, 'codigoAuxiliar') ?? texto(n, 'codigoAdicional'),
  descripcion: l.requerido(n, 'descripcion'),
  cantidad: l.requerido(n, 'cantidad'),
  precioUnitario: conPrecios ? l.requerido(n, 'precioUnitario') : undefined,
  descuentoCentavos: l.opcional(n, 'descuento'),
  totalSinImpuestosCentavos: conPrecios ? l.centavos(n, 'precioTotalSinImpuesto') : undefined,
  impuestos: lista(n, 'impuestos', 'impuesto').map((i) => impuesto(i, l)),
});

function retenciones(raiz: Nodo, l: Lector): Retencion[] {
  const retencion = (n: Nodo, documento: DocumentoRelacionado): Retencion => ({
    impuesto: l.requerido(n, 'codigo'),
    codigoRetencion: l.requerido(n, 'codigoRetencion'),
    baseCentavos: l.centavos(n, 'baseImponible'),
    porcentaje: l.requerido(n, 'porcentajeRetener'),
    valorCentavos: l.centavos(n, 'valorRetenido'),
    documento,
  });
  const documento = (n: Nodo): DocumentoRelacionado => ({
    tipo: texto(n, 'codDocSustento'),
    numero: texto(n, 'numDocSustento'),
    fecha: fechaIso(texto(n, 'fechaEmisionDocSustento')),
  });
  // Versión 1.0.0: <impuestos>. Versión 2.0.0: <docsSustento>.
  return [
    ...lista(raiz, 'impuestos', 'impuesto').map((n) => retencion(n, documento(n))),
    ...lista(raiz, 'docsSustento', 'docSustento').flatMap((doc) => lista(doc, 'retenciones', 'retencion').map((n) => retencion(n, documento(doc)))),
  ];
}

function interpretar(raiz: Nodo, errores: Problema[], avisos: Problema[]): Comprobante | undefined {
  const nombreTipo = raiz.nombre;
  const tributaria = hijo(raiz, 'infoTributaria');
  const info = hijo(raiz, INFO[nombreTipo]!);
  if (!tributaria || !info) {
    errores.push(problema('COMPROBANTE_FALTA_CAMPO', 'comprobante.estructura', `Falta la sección <${tributaria ? INFO[nombreTipo] : 'infoTributaria'}>.`));
    return undefined;
  }
  const l = lector(errores);

  const tipo = l.requerido(tributaria, 'codDoc');
  const claveAcceso = l.requerido(tributaria, 'claveAcceso');
  const ruc = l.requerido(tributaria, 'ruc');
  const establecimiento = l.requerido(tributaria, 'estab');
  const puntoEmision = l.requerido(tributaria, 'ptoEmi');
  const secuencial = l.requerido(tributaria, 'secuencial');
  const codigoAmbiente = l.requerido(tributaria, 'ambiente');
  if (tipo && TIPOS_COMPROBANTE[tipo] !== nombreTipo) {
    errores.push(problema('COMPROBANTE_TIPO', 'comprobante.estructura', `El documento es <${nombreTipo}> pero <codDoc> dice "${tipo}".`));
  }

  const conPrecios = nombreTipo !== 'guiaRemision';
  const fechaEmision = fechaIso(texto(info, 'fechaEmision'));
  if (conPrecios && !fechaEmision) {
    errores.push(problema('COMPROBANTE_FECHA', 'comprobante.estructura', '<fechaEmision> falta o no tiene el formato dd/mm/aaaa.'));
  }

  const comprobante: Comprobante = {
    tipo,
    nombreTipo,
    version: raiz.atributos['version'] ?? raiz.atributos['versión'],
    claveAcceso,
    ambiente: AMBIENTES[codigoAmbiente] ?? 'pruebas',
    numero: `${establecimiento}-${puntoEmision}-${secuencial}`,
    fechaEmision,
    emisor: {
      ruc,
      razonSocial: l.requerido(tributaria, 'razonSocial'),
      nombreComercial: texto(tributaria, 'nombreComercial'),
      direccionMatriz: texto(tributaria, 'dirMatriz'),
      direccionEstablecimiento: texto(info, 'dirEstablecimiento'),
      agenteRetencion: texto(tributaria, 'agenteRetencion'),
      contribuyenteRimpe: texto(tributaria, 'contribuyenteRimpe'),
    },
    lineas: [],
    pagos: [],
    motivos: [],
    retenciones: [],
    infoAdicional: lista(raiz, 'infoAdicional', 'campoAdicional').map((c) => ({ nombre: c.atributos['nombre'] ?? '', valor: c.texto.trim() })),
  };
  if (codigoAmbiente && !(codigoAmbiente in AMBIENTES)) {
    errores.push(problema('COMPROBANTE_AMBIENTE', 'clave.ambiente', `<ambiente> es 1 o 2, no "${codigoAmbiente}".`));
  } else if (codigoAmbiente === '1') {
    avisos.push(problema('COMPROBANTE_AMBIENTE_PRUEBAS', 'clave.ambiente', 'Es un comprobante del ambiente de pruebas: no tiene validez tributaria.'));
  }

  const parte = (sufijo: string): Parte => ({
    tipoIdentificacion: l.requerido(info, `tipoIdentificacion${sufijo}`),
    identificacion: l.requerido(info, `identificacion${sufijo}`),
    razonSocial: l.requerido(info, `razonSocial${sufijo}`),
    direccion: texto(info, `direccion${sufijo}`),
  });

  if (nombreTipo === 'factura' || nombreTipo === 'notaCredito' || nombreTipo === 'notaDebito') {
    comprobante.receptor = parte('Comprador');
  } else if (nombreTipo === 'liquidacionCompra') {
    comprobante.receptor = parte('Proveedor');
  } else if (nombreTipo === 'comprobanteRetencion') {
    comprobante.receptor = parte('SujetoRetenido');
    comprobante.periodoFiscal = texto(info, 'periodoFiscal');
    comprobante.retenciones = retenciones(raiz, l);
    if (comprobante.retenciones.length === 0) {
      errores.push(problema('COMPROBANTE_FALTA_CAMPO', 'comprobante.estructura', 'La retención no tiene ningún impuesto retenido.'));
    }
  }

  if (nombreTipo === 'guiaRemision') {
    comprobante.guia = {
      direccionPartida: l.requerido(info, 'dirPartida'),
      transportista: {
        tipoIdentificacion: texto(info, 'tipoIdentificacionTransportista'),
        identificacion: l.requerido(info, 'rucTransportista'),
        razonSocial: l.requerido(info, 'razonSocialTransportista'),
      },
      placa: l.requerido(info, 'placa'),
      fechaInicio: fechaIso(texto(info, 'fechaIniTransporte')),
      fechaFin: fechaIso(texto(info, 'fechaFinTransporte')),
      destinatarios: lista(raiz, 'destinatarios', 'destinatario').map((d) => ({
        identificacion: l.requerido(d, 'identificacionDestinatario'),
        razonSocial: l.requerido(d, 'razonSocialDestinatario'),
        direccion: texto(d, 'dirDestinatario'),
        motivoTraslado: texto(d, 'motivoTraslado'),
        documento: {
          tipo: texto(d, 'codDocSustento'),
          numero: texto(d, 'numDocSustento'),
          fecha: fechaIso(texto(d, 'fechaEmisionDocSustento')),
        },
        lineas: lista(d, 'detalles', 'detalle').map((n) => linea(n, l, false)),
      })),
    };
    if (comprobante.guia.destinatarios.length === 0) {
      errores.push(problema('COMPROBANTE_FALTA_CAMPO', 'comprobante.estructura', 'La guía no tiene destinatarios.'));
    }
    return comprobante;
  }

  comprobante.lineas = lista(raiz, 'detalles', 'detalle').map((n) => linea(n, l, true));
  if ((nombreTipo === 'factura' || nombreTipo === 'liquidacionCompra' || nombreTipo === 'notaCredito') && comprobante.lineas.length === 0) {
    errores.push(problema('COMPROBANTE_FALTA_CAMPO', 'comprobante.estructura', 'El comprobante no tiene detalles.'));
  }

  comprobante.pagos = lista(info, 'pagos', 'pago').map((p) => {
    const formaPago = l.requerido(p, 'formaPago');
    return {
      formaPago,
      descripcion: FORMAS_PAGO[formaPago],
      totalCentavos: l.centavos(p, 'total'),
      plazo: texto(p, 'plazo'),
      unidadTiempo: texto(p, 'unidadTiempo'),
    };
  });
  comprobante.motivos = lista(raiz, 'motivos', 'motivo').map((m) => ({ razon: l.requerido(m, 'razon'), valorCentavos: l.centavos(m, 'valor') }));

  if (nombreTipo === 'notaCredito' || nombreTipo === 'notaDebito') {
    comprobante.documentoModificado = {
      tipo: l.requerido(info, 'codDocModificado'),
      numero: l.requerido(info, 'numDocModificado'),
      fecha: fechaIso(texto(info, 'fechaEmisionDocSustento')),
    };
    comprobante.motivoModificacion = texto(info, 'motivo');
  }

  if (nombreTipo !== 'comprobanteRetencion') {
    const etiquetaTotal = nombreTipo === 'notaCredito' ? 'valorModificacion' : nombreTipo === 'notaDebito' ? 'valorTotal' : 'importeTotal';
    const impuestos =
      nombreTipo === 'notaDebito' ? lista(info, 'impuestos', 'impuesto') : lista(info, 'totalConImpuestos', 'totalImpuesto');
    comprobante.totales = {
      sinImpuestosCentavos: l.opcional(info, 'totalSinImpuestos'),
      descuentoCentavos: l.opcional(info, 'totalDescuento'),
      propinaCentavos: l.opcional(info, 'propina'),
      totalCentavos: l.centavos(info, etiquetaTotal),
      moneda: texto(info, 'moneda'),
      impuestos: impuestos.map((i) => impuesto(i, l)),
    };
    const declarado = comprobante.totales.sinImpuestosCentavos;
    if (declarado !== undefined && comprobante.lineas.length > 0) {
      const suma = comprobante.lineas.reduce((s, x) => s + (x.totalSinImpuestosCentavos ?? 0), 0);
      if (Math.abs(suma - declarado) > comprobante.lineas.length) {
        avisos.push(problema('COMPROBANTE_TOTALES', 'comprobante.totales', `Los detalles suman ${(suma / 100).toFixed(2)} y el total sin impuestos dice ${(declarado / 100).toFixed(2)}.`));
      }
    }
  }
  return comprobante;
}

function revisarClave(c: Comprobante, codigoAmbiente: string | undefined, errores: Problema[], avisos: Problema[]) {
  const clave = validarClaveAcceso(c.claveAcceso);
  errores.push(...clave.errores);
  avisos.push(...clave.avisos);
  const p = clave.partes;
  if (!p) return;
  const diferencias = [
    ['RUC', c.emisor.ruc, p.ruc],
    ['tipo de comprobante', c.tipo, p.tipoComprobante],
    ['número', c.numero, `${p.establecimiento}-${p.puntoEmision}-${p.secuencial}`],
    ['ambiente', codigoAmbiente, p.ambiente],
    ['fecha de emisión', c.fechaEmision, p.fechaEmision],
  ].filter(([, enXml, enClave]) => enXml && enXml !== enClave);
  if (diferencias.length > 0) {
    errores.push(problema('COMPROBANTE_CLAVE_NO_COINCIDE', 'comprobante.coherencia_clave', `La clave de acceso no coincide con el comprobante en: ${diferencias.map(([nombre]) => nombre).join(', ')}.`));
  }
}

function buscar(nodo: Nodo, nombre: string, encontrados: Nodo[] = []): Nodo[] {
  if (nodo.nombre === nombre) encontrados.push(nodo);
  else for (const h of nodo.hijos) buscar(h, nombre, encontrados);
  return encontrados;
}

function leerAutorizacion(nodo: Nodo): Autorizacion {
  return {
    estado: texto(nodo, 'estado') ?? '',
    numero: texto(nodo, 'numeroAutorizacion'),
    fecha: texto(nodo, 'fechaAutorizacion'),
    ambiente: texto(nodo, 'ambiente'),
    mensajes: lista(nodo, 'mensajes', 'mensaje').map((m) => ({
      identificador: texto(m, 'identificador'),
      mensaje: texto(m, 'mensaje') ?? '',
      tipo: texto(m, 'tipo'),
      informacionAdicional: texto(m, 'informacionAdicional'),
    })),
  };
}

/**
 * Lee el XML de un comprobante: suelto, dentro de <autorizacion> (descarga del
 * portal) o dentro de la respuesta SOAP del servicio de autorización.
 * No verifica la firma electrónica ni consulta al SRI.
 */
export function leerComprobante(xml: string): ResultadoLectura {
  const errores: Problema[] = [];
  const avisos: Problema[] = [];
  const fin = (extra: Partial<ResultadoLectura> = {}): ResultadoLectura => ({ valido: errores.length === 0, errores, avisos, ...extra });
  try {
    let raiz = leerXml(xml);
    let autorizacion: Autorizacion | undefined;
    if (!(raiz.nombre in INFO)) {
      const autorizaciones = buscar(raiz, 'autorizacion');
      const elegida = autorizaciones.find((a) => texto(a, 'estado') === 'AUTORIZADO') ?? autorizaciones[0];
      const contenedor = hijo(elegida, 'comprobante');
      if (!elegida || !contenedor) {
        errores.push(problema('COMPROBANTE_NO_RECONOCIDO', 'comprobante.estructura', `El XML empieza con <${raiz.nombre}> y no contiene un comprobante del SRI.`));
        return fin();
      }
      autorizacion = leerAutorizacion(elegida);
      raiz = contenedor.hijos[0] ?? leerXml(contenedor.texto.trim());
      if (!(raiz.nombre in INFO)) {
        errores.push(problema('COMPROBANTE_NO_RECONOCIDO', 'comprobante.estructura', `<${raiz.nombre}> no es un tipo de comprobante conocido.`));
        return fin({ autorizacion });
      }
    }

    if (!autorizacion) {
      avisos.push(problema('COMPROBANTE_SIN_AUTORIZACION', 'comprobante.autorizacion', 'El archivo no trae los datos de autorización. Consulte la clave de acceso en el SRI antes de darlo por válido.'));
    } else if (autorizacion.estado !== 'AUTORIZADO') {
      const motivo = autorizacion.mensajes[0]?.mensaje;
      errores.push(problema('COMPROBANTE_NO_AUTORIZADO', 'comprobante.autorizacion', `El SRI no lo autorizó (estado "${autorizacion.estado}")${motivo ? `: ${motivo}` : ''}.`));
    }

    const comprobante = interpretar(raiz, errores, avisos);
    if (comprobante) {
      if (comprobante.claveAcceso) {
        revisarClave(comprobante, texto(hijo(raiz, 'infoTributaria'), 'ambiente'), errores, avisos);
      }
      const r = comprobante.receptor;
      if (r?.tipoIdentificacion && r.identificacion) {
        const id = validarIdentificacion(r.identificacion, r.tipoIdentificacion);
        for (const p of [...id.errores, ...id.avisos]) avisos.push({ ...p, mensaje: `Identificación del receptor: ${p.mensaje}` });
      }
    }
    return fin({ comprobante, autorizacion });
  } catch (e) {
    if (!(e instanceof ErrorXml)) throw e;
    errores.push(problema(e.codigo, ['XML_DOCTYPE', 'XML_DEMASIADO_GRANDE', 'XML_DEMASIADO_PROFUNDO'].includes(e.codigo) ? 'xml.seguridad' : 'xml.formato', e.message));
    return fin();
  }
}

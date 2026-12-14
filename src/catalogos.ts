// Ficha técnica 2.34, tablas 3, 4, 6, 16, 17, 19 y 24.

export const TIPOS_COMPROBANTE: Record<string, string> = {
  '01': 'factura',
  '03': 'liquidacionCompra',
  '04': 'notaCredito',
  '05': 'notaDebito',
  '06': 'guiaRemision',
  '07': 'comprobanteRetencion',
};

export const AMBIENTES: Record<string, 'pruebas' | 'produccion'> = { '1': 'pruebas', '2': 'produccion' };

export const TIPOS_IDENTIFICACION: Record<string, string> = {
  '04': 'RUC',
  '05': 'Cédula',
  '06': 'Pasaporte',
  '07': 'Consumidor final',
  '08': 'Identificación del exterior',
};

export const IMPUESTOS: Record<string, string> = { '2': 'IVA', '3': 'ICE', '5': 'IRBPNR' };

export const TARIFAS_IVA: Record<string, string> = {
  '0': '0%',
  '2': '12%',
  '3': '14%',
  '4': '15%',
  '5': '5%',
  '6': 'No objeto de impuesto',
  '7': 'Exento de IVA',
  '8': 'IVA diferenciado',
  '10': '13%',
};

export const IMPUESTOS_RETENCION: Record<string, string> = { '1': 'Renta', '2': 'IVA', '6': 'ISD' };

export const FORMAS_PAGO: Record<string, string> = {
  '01': 'Sin utilización del sistema financiero',
  '15': 'Compensación de deudas',
  '16': 'Tarjeta de débito',
  '17': 'Dinero electrónico',
  '18': 'Tarjeta prepago',
  '19': 'Tarjeta de crédito',
  '20': 'Otros con utilización del sistema financiero',
  '21': 'Endoso de títulos',
};

import { zipSync, strToU8 } from 'fflate';
import { mensajesFila } from './lote.js';

const MIME_EXCEL = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const ESPACIO_HOJA = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const ESPACIO_RELACIONES = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const ESPACIO_PAQUETE = 'http://schemas.openxmlformats.org/package/2006';
const DECLARACION_XML = '<?xml version="1.0" encoding="UTF-8"?>';
const CARACTERES_XML = { '&': '&amp;', '<': '&lt;', '>': '&gt;' };

function textoCelda(texto) {
  // Excel limita el texto de una celda a 32.767 unidades UTF-16.
  return texto.slice(0, 32767)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uD800-\uDFFF\uFFFE\uFFFF]/gu, '�')
    .replace(/_x[0-9a-f]{4}_/gi, (codigo) => `_x005F_${codigo.slice(1)}`)
    .replace(/[&<>]/g, (caracter) => CARACTERES_XML[caracter]);
}

function hojaExcel(filas, anchos) {
  const datos = filas.map((fila, indice) => {
    const numero = indice + 1;
    const celdas = fila.map((valor, columna) => {
      if (valor === undefined) return '';
      const referencia = `${String.fromCharCode(65 + columna)}${numero}`;
      // Los identificadores y todo texto de entrada se escriben como texto, incluso si parecen fórmulas.
      if (typeof valor === 'number') return `<c r="${referencia}"><v>${valor}</v></c>`;
      return `<c r="${referencia}" t="inlineStr"><is><t xml:space="preserve">${textoCelda(valor)}</t></is></c>`;
    }).join('');
    return `<row r="${numero}">${celdas}</row>`;
  }).join('');
  const columnas = anchos.map((ancho, i) => `<col min="${i + 1}" max="${i + 1}" width="${ancho}" customWidth="1"/>`).join('');
  const ultimaColumna = String.fromCharCode(64 + anchos.length);
  return `<worksheet xmlns="${ESPACIO_HOJA}">
    <sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
    <cols>${columnas}</cols><sheetData>${datos}</sheetData>
    <autoFilter ref="A1:${ultimaColumna}${filas.length}"/>
    </worksheet>`;
}

export function generarExcel(filas, nombres) {
  const comprobantes = [['Archivo', 'Fecha de emisión', 'Tipo', 'Número', 'Emisor', 'RUC', 'Clave de acceso', 'Estado en el XML', 'Moneda', 'Total']];
  const incidencias = [['Archivo', 'Clave de acceso', 'Con errores', 'Duplicado de', 'Detalle']];
  for (const fila of filas) {
    const { lectura, nombre, duplicadoDe } = fila;
    const { comprobante, autorizacion } = lectura;
    if (lectura.valido && comprobante && duplicadoDe === undefined) {
      const totales = comprobante.totales;
      comprobantes.push([
        nombre, comprobante.fechaEmision, nombres[comprobante.nombreTipo], comprobante.numero,
        comprobante.emisor.razonSocial, comprobante.emisor.ruc, comprobante.claveAcceso, autorizacion?.estado,
        totales?.moneda, totales && totales.totalCentavos / 100,
      ]);
    }
    const mensajes = mensajesFila(fila);
    if (mensajes.length) {
      incidencias.push([nombre, comprobante?.claveAcceso, lectura.valido ? 'No' : 'Sí', duplicadoDe, mensajes.join('\n')]);
    }
  }

  const hojas = ['Comprobantes', 'Incidencias'];
  const referencia = (id, tipo, destino) => `<Relationship Id="${id}" Type="${ESPACIO_RELACIONES}/${tipo}" Target="${destino}"/>`;
  const relaciones = (contenido) => `<Relationships xmlns="${ESPACIO_PAQUETE}/relationships">${contenido}</Relationships>`;
  const partes = {
    '[Content_Types].xml': `<Types xmlns="${ESPACIO_PAQUETE}/content-types">
      <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
      <Default Extension="xml" ContentType="application/xml"/>
      <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
      ${hojas.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}
      </Types>`,
    '_rels/.rels': relaciones(referencia('rId1', 'officeDocument', 'xl/workbook.xml')),
    'xl/workbook.xml': `<workbook xmlns="${ESPACIO_HOJA}" xmlns:r="${ESPACIO_RELACIONES}"><bookViews><workbookView/></bookViews><sheets>
      ${hojas.map((nombre, i) => `<sheet name="${nombre}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}
      </sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': relaciones(hojas.map((_, i) => referencia(`rId${i + 1}`, 'worksheet', `worksheets/sheet${i + 1}.xml`)).join('')),
    'xl/worksheets/sheet1.xml': hojaExcel(comprobantes, [32, 17, 24, 21, 36, 16, 53, 19, 12, 15]),
    'xl/worksheets/sheet2.xml': hojaExcel(incidencias, [32, 53, 15, 32, 95]),
  };
  const archivos = Object.fromEntries(Object.entries(partes).map(([ruta, xml]) => [ruta, strToU8(DECLARACION_XML + xml)]));
  return new Blob([zipSync(archivos)], { type: MIME_EXCEL });
}

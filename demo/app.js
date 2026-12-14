// Interfaz del visor. Todo texto que viene de un archivo se escribe con textContent.
const $ = (id) => document.getElementById(id);

function el(etiqueta, texto, clase) {
  const nodo = document.createElement(etiqueta);
  if (texto !== undefined) nodo.textContent = texto;
  if (clase) nodo.className = clase;
  return nodo;
}

const dinero = (centavos) => (centavos === undefined ? '' : (centavos / 100).toFixed(2));

// Quita los ceros sobrantes de los decimales, dejando al menos `minimo`.
function numero(texto, minimo = 0) {
  if (texto === undefined) return '';
  const [entero, decimales = ''] = texto.split('.');
  const resto = decimales.replace(/0+$/, '').padEnd(minimo, '0');
  return resto ? `${entero}.${resto}` : entero;
}

function problemas(titulo, lista, clase) {
  if (lista.length === 0) return [];
  const ul = el('ul', undefined, 'problemas');
  for (const p of lista) {
    const li = el('li', p.mensaje);
    if (REGLAS[p.regla].estado !== 'oficial') li.append(el('span', ' (regla sin fuente oficial)', 'suave'));
    ul.append(li);
  }
  return [el('h3', titulo, clase), ul];
}

function conClase(clase, nodo) {
  nodo.className = clase;
  return nodo;
}

function datos(pares) {
  const dl = el('dl');
  for (const [nombre, valor] of pares) {
    if (valor) dl.append(el('dt', nombre), el('dd', valor));
  }
  return dl;
}

function tabla(titulo, columnas, filas) {
  if (filas.length === 0) return [];
  const t = el('table');
  const cabecera = t.createTHead().insertRow();
  for (const [nombre, numerica] of columnas) cabecera.append(el('th', nombre, numerica ? 'num' : ''));
  const cuerpo = t.createTBody();
  for (const fila of filas) {
    const tr = cuerpo.insertRow();
    fila.forEach((celda, i) => tr.append(el('td', celda ?? '', columnas[i][1] ? 'num' : '')));
  }
  const marco = el('div', undefined, 'tabla');
  // Alcanzable con teclado cuando hay desplazamiento horizontal.
  marco.tabIndex = 0;
  marco.setAttribute('role', 'region');
  marco.setAttribute('aria-label', titulo);
  marco.append(t);
  return [el('h3', titulo), marco];
}

const NOMBRES = {
  factura: 'Factura',
  liquidacionCompra: 'Liquidación de compra',
  notaCredito: 'Nota de crédito',
  notaDebito: 'Nota de débito',
  guiaRemision: 'Guía de remisión',
  comprobanteRetencion: 'Comprobante de retención',
};

function detalle(c, autorizacion) {
  const t = c.totales;
  return [
    el('h2', `${NOMBRES[c.nombreTipo]} ${c.numero}`),
    datos([
      ['Emisor', c.emisor.razonSocial],
      ['RUC', c.emisor.ruc],
      ['Receptor', c.receptor?.razonSocial],
      ['Identificación', c.receptor?.identificacion],
      ['Fecha', c.fechaEmision],
      ['Ambiente', c.ambiente === 'produccion' ? 'Producción' : 'Pruebas'],
      ['Estado', autorizacion?.estado],
      ['Modifica', c.documentoModificado?.numero],
      ['Placa', c.guia?.placa],
      ['Clave de acceso', c.claveAcceso],
    ]),
    ...tabla(
      'Detalle',
      [['Descripción'], ['Cantidad', true], ['Precio', true], ['Total', true]],
      c.lineas.map((l) => [l.descripcion, numero(l.cantidad), numero(l.precioUnitario, 2), dinero(l.totalSinImpuestosCentavos)]),
    ),
    ...tabla('Motivos', [['Razón'], ['Valor', true]], c.motivos.map((m) => [m.razon, dinero(m.valorCentavos)])),
    ...tabla(
      'Retenciones',
      [['Impuesto'], ['Código'], ['Base', true], ['%', true], ['Valor', true]],
      c.retenciones.map((r) => [IMPUESTOS_RETENCION[r.impuesto] ?? r.impuesto, r.codigoRetencion, dinero(r.baseCentavos), r.porcentaje, dinero(r.valorCentavos)]),
    ),
    ...(c.guia?.destinatarios ?? []).flatMap((d) =>
      tabla(`Para ${d.razonSocial}`, [['Descripción'], ['Cantidad', true]], d.lineas.map((l) => [l.descripcion, numero(l.cantidad)])),
    ),
    ...(t
      ? [
          el('h3', 'Totales'),
          conClase('total', datos([
            ['Sin impuestos', dinero(t.sinImpuestosCentavos)],
            ...t.impuestos.map((i) => [`${IMPUESTOS[i.codigo] ?? i.codigo} ${i.codigo === '2' ? (TARIFAS_IVA[i.codigoPorcentaje] ?? '') : ''}`, dinero(i.valorCentavos)]),
            ['Propina', t.propinaCentavos ? dinero(t.propinaCentavos) : ''],
            ['Total', dinero(t.totalCentavos)],
          ])),
        ]
      : []),
  ];
}

function pintar(...nodos) {
  const salida = $('resultado');
  salida.replaceChildren(...nodos);
  salida.hidden = false;
  $('anuncio').textContent = salida.querySelector('.estado')?.textContent ?? '';
  salida.focus({ preventScroll: true });
  salida.scrollIntoView({ block: 'start' });
}

const estadoLinea = (texto, clase) => el('p', texto, `estado ${clase}`);

function mostrar(xml) {
  const r = leerComprobante(xml);
  const [texto, clase] = !r.valido
    ? ['No dé por bueno este archivo', 'mal']
    : r.avisos.length
      ? ['Se leyó, con avisos', 'ojo']
      : ['Se leyó sin problemas', 'bien'];
  pintar(
    estadoLinea(texto, clase),
    ...problemas('Errores', r.errores, 'mal'),
    ...problemas('Avisos', r.avisos, 'ojo'),
    ...(r.comprobante ? detalle(r.comprobante, r.autorizacion) : []),
  );
}

async function abrir(archivo) {
  if (!archivo) return;
  if (archivo.size > MAXIMO_CARACTERES) {
    pintar(estadoLinea('El archivo es demasiado grande para ser un comprobante.', 'mal'));
    return;
  }
  try {
    mostrar(await archivo.text());
  } catch {
    pintar(estadoLinea('No se pudo abrir el archivo. Vuelva a elegirlo.', 'mal'));
  }
}

const zona = $('soltar');
// Sin esto, soltar fuera de la zona abre el archivo en el navegador.
for (const tipo of ['dragover', 'drop']) document.addEventListener(tipo, (e) => e.preventDefault());
zona.addEventListener('dragover', () => zona.classList.add('encima'));
zona.addEventListener('dragleave', () => zona.classList.remove('encima'));
zona.addEventListener('drop', (e) => {
  zona.classList.remove('encima');
  abrir(e.dataTransfer.files[0]);
});
$('elegir').addEventListener('click', () => $('archivo').click());
$('archivo').addEventListener('change', (e) => {
  abrir(e.target.files[0]);
  e.target.value = '';
});
document.addEventListener('keydown', (e) => {
  if (e.altKey && e.code === 'KeyA') {
    e.preventDefault();
    $('archivo').click();
  }
});
for (const boton of document.querySelectorAll('[data-ejemplo]')) {
  boton.addEventListener('click', () => mostrar(EJEMPLOS[boton.dataset.ejemplo]));
}

$('numero').addEventListener('input', (e) => {
  const numero = e.target.value.trim();
  const salida = $('resultado-numero');
  if (numero === '') return salida.replaceChildren();
  const esClave = numero.length > 13;
  const r = esClave ? validarClaveAcceso(numero) : validarIdentificacion(numero);
  const tipos = { cedula: 'Cédula', ruc_natural: 'RUC de persona natural', ruc_publico: 'RUC de entidad pública', ruc_sociedad: 'RUC de sociedad', consumidor_final: 'Consumidor final' };
  const nombre = esClave ? 'Clave de acceso' : (tipos[r.tipo] ?? 'Número');
  salida.replaceChildren(
    el('p', `${nombre}: ${r.valido ? 'formato correcto' : 'no es válido'}`, `estado ${r.valido ? 'bien' : 'mal'}`),
    ...problemas('Errores', r.errores, 'mal'),
    ...problemas('Avisos', r.avisos, 'ojo'),
    ...(esClave && r.partes
      ? [datos([['Fecha', r.partes.fechaEmision], ['Tipo', NOMBRES[TIPOS_COMPROBANTE[r.partes.tipoComprobante]]], ['RUC emisor', r.partes.ruc], ['Número', `${r.partes.establecimiento}-${r.partes.puntoEmision}-${r.partes.secuencial}`]])]
      : []),
    el('p', 'Que el formato sea correcto no significa que exista.', 'suave'),
  );
});

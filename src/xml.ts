/**
 * Lector de XML mínimo para comprobantes. No admite DOCTYPE, así que no hay
 * entidades externas ni expansión de entidades propias.
 */
export interface Nodo {
  /** Nombre sin prefijo de espacio de nombres. */
  nombre: string;
  atributos: Record<string, string>;
  hijos: Nodo[];
  texto: string;
}

export class ErrorXml extends Error {
  codigo: string;
  constructor(codigo: string, mensaje: string) {
    super(mensaje);
    this.codigo = codigo;
  }
}

export const MAXIMO_CARACTERES = 5_000_000;
const MAXIMA_PROFUNDIDAD = 60;
const ENTIDADES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

const sinPrefijo = (nombre: string) => nombre.slice(nombre.indexOf(':') + 1);

function decodificar(texto: string): string {
  return texto.replace(/&([^&;]{0,10};)?/g, (todo, cuerpo: string | undefined) => {
    const nombre = cuerpo?.slice(0, -1);
    if (nombre !== undefined) {
      if (Object.hasOwn(ENTIDADES, nombre)) return ENTIDADES[nombre]!;
      const numerica = /^#(?:x([0-9a-fA-F]+)|(\d+))$/.exec(nombre);
      if (numerica) {
        const punto = numerica[1] ? parseInt(numerica[1], 16) : Number(numerica[2]);
        if (punto <= 0x10ffff) return String.fromCodePoint(punto);
      }
    }
    throw new ErrorXml('XML_AMPERSAND', `Hay un "&" sin escapar o una entidad desconocida ("${todo}"). El signo & se escribe &amp;.`);
  });
}

export function leerXml(entrada: string): Nodo {
  if (typeof entrada !== 'string' || entrada.trim() === '') {
    throw new ErrorXml('XML_VACIO', 'El archivo está vacío.');
  }
  if (entrada.length > MAXIMO_CARACTERES) {
    throw new ErrorXml('XML_DEMASIADO_GRANDE', 'El archivo es demasiado grande para ser un comprobante (más de 5 millones de caracteres).');
  }
  const xml = entrada.charCodeAt(0) === 0xfeff ? entrada.slice(1) : entrada;
  if (xml.trimStart()[0] !== '<') {
    throw new ErrorXml('XML_NO_ES_XML', 'El archivo no es XML. Si es el PDF (RIDE), descargue el XML del comprobante.');
  }

  const pila: Nodo[] = [];
  let raiz: Nodo | undefined;
  let i = 0;

  const saltarHasta = (cierre: string, desde: number): number => {
    const fin = xml.indexOf(cierre, desde);
    if (fin < 0) throw new ErrorXml('XML_INCOMPLETO', 'El archivo está cortado: falta el cierre de una sección. Descárguelo de nuevo.');
    return fin;
  };
  const agregarTexto = (texto: string) => {
    const actual = pila[pila.length - 1];
    if (actual) actual.texto += texto;
    else if (texto.trim() !== '') throw new ErrorXml('XML_MAL_FORMADO', 'Hay texto fuera del elemento principal.');
  };

  while (i < xml.length) {
    if (xml[i] !== '<') {
      const fin = xml.indexOf('<', i);
      const hasta = fin < 0 ? xml.length : fin;
      agregarTexto(decodificar(xml.slice(i, hasta)));
      i = hasta;
    } else if (xml.startsWith('<!--', i)) {
      i = saltarHasta('-->', i + 4) + 3;
    } else if (xml.startsWith('<![CDATA[', i)) {
      const fin = saltarHasta(']]>', i + 9);
      agregarTexto(xml.slice(i + 9, fin));
      i = fin + 3;
    } else if (xml.startsWith('<?', i)) {
      i = saltarHasta('?>', i + 2) + 2;
    } else if (xml.startsWith('<!', i)) {
      throw new ErrorXml('XML_DOCTYPE', 'El XML declara un DOCTYPE, que un comprobante del SRI no usa y se rechaza por seguridad.');
    } else {
      const etiqueta = /<(\/?)([^\s/>"'<=]+)((?:\s+[^\s/>"'<=]+\s*=\s*(?:"[^"<]*"|'[^'<]*'))*)\s*(\/?)>/y;
      etiqueta.lastIndex = i;
      const m = etiqueta.exec(xml);
      if (!m) {
        const linea = xml.slice(0, i).split('\n').length;
        throw new ErrorXml('XML_MAL_FORMADO', `Etiqueta mal escrita o cortada en la línea ${linea}.`);
      }
      i = etiqueta.lastIndex;
      const [, cierra, nombre, textoAtributos, autocierre] = m as unknown as string[];
      if (cierra) {
        const abierto = pila.pop();
        if (!abierto || abierto.nombre !== sinPrefijo(nombre!)) {
          throw new ErrorXml('XML_MAL_FORMADO', `La etiqueta de cierre </${nombre}> no corresponde a la que estaba abierta.`);
        }
        continue;
      }
      const nodo: Nodo = { nombre: sinPrefijo(nombre!), atributos: {}, hijos: [], texto: '' };
      for (const a of textoAtributos!.matchAll(/([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
        const clave = a[1]!;
        if (clave !== '__proto__') nodo.atributos[clave] = decodificar(a[2] ?? a[3] ?? '');
      }
      const padre = pila[pila.length - 1];
      if (padre) padre.hijos.push(nodo);
      else if (raiz) throw new ErrorXml('XML_MAL_FORMADO', 'Hay más de un elemento principal.');
      else raiz = nodo;
      if (!autocierre) {
        pila.push(nodo);
        if (pila.length > MAXIMA_PROFUNDIDAD) throw new ErrorXml('XML_DEMASIADO_PROFUNDO', 'El XML tiene demasiados niveles para ser un comprobante.');
      }
    }
  }
  if (pila.length > 0 || !raiz) {
    throw new ErrorXml('XML_INCOMPLETO', 'El archivo está cortado: quedaron etiquetas sin cerrar. Descárguelo de nuevo.');
  }
  return raiz;
}

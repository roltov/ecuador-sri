# ecuador-sri

[![Integración continua](https://github.com/roltov/ecuador-sri/actions/workflows/ci.yml/badge.svg)](https://github.com/roltov/ecuador-sri/actions/workflows/ci.yml)
[![Licencia: MIT](https://img.shields.io/badge/licencia-MIT-9e2a2b.svg)](LICENSE)

Entender los comprobantes electrónicos del SRI (Ecuador): validar cédula, RUC y clave de acceso, y leer los XML,
con errores que explican la causa. TypeScript, sin dependencias en ejecución.

**[Probar el visor en línea](https://roltov.github.io/ecuador-sri/)** · funciona en su navegador y no sube nada.

Puede abrir un lote de hasta 200 XML y descargar un archivo `.xlsx` con los comprobantes leídos y sus incidencias.
El visor detecta claves de acceso repetidas y conserva la lectura válida que incluye autorización cuando está disponible.
Los duplicados y archivos con errores quedan en la hoja de incidencias. La exportación también funciona al abrir
`demo/index.html` sin conexión.

> Proyecto de Roltov Group. No es un producto oficial del Servicio de Rentas Internas.

## Qué hace

- Cédula, RUC (natural, sociedad, entidad pública) y consumidor final.
- Clave de acceso de 49 dígitos: validar, descomponer y generar.
- XML de factura, liquidación de compra, nota de crédito, nota de débito, guía de remisión y retención
  (1.0.0 y 2.0.0), suelto, dentro de `<autorizacion>` o dentro de la respuesta SOAP.
- Casos de prueba en JSON ([casos/](casos/README.md)) para repetirlos en otro lenguaje.

No firma, no emite, no consulta al SRI y no verifica la firma electrónica.

## Uso

La versión 0.1.0 aún no está en npm. Clone el repositorio, ejecute `npm ci && npm run build` e importe `dist/`.

```ts
import { validarRuc, leerComprobante } from './dist/index.js';

validarRuc('1790000001001');
// { valido: true, tipo: 'ruc_sociedad', errores: [], avisos: [] }

const r = leerComprobante(xml);
if (!r.valido) console.log(r.errores.map((e) => e.mensaje));
else console.log(r.comprobante!.emisor.razonSocial, r.comprobante!.totales?.totalCentavos);
```

Ninguna función lanza excepciones por datos malos. Devuelven:

| Campo | Significado |
|---|---|
| `valido` | `false` si hay al menos un error |
| `errores` | Lo que impide darlo por bueno: `codigo`, `mensaje` y `regla` |
| `avisos` | Lo que conviene revisar, sin invalidar |

`REGLAS[problema.regla]` dice si la regla es `oficial` o `no_confirmada` y de dónde sale. Los importes vienen en
centavos enteros; cantidades, precios unitarios y porcentajes, como texto.

## Antes de confiar en el resultado

- Un número válido no significa que exista ni a quién pertenece.
- Un XML puede decir `AUTORIZADO` y ser falso. Consulte la clave de acceso en el SRI.
- Un RUC no se rechaza por el dígito verificador; se avisa ([ADR 0002](docs/adr/0002-ruc-no-se-rechaza-por-digito.md)).

## Guías

[Cédula y RUC](docs/guias/cedula-y-ruc.md) · [Clave de acceso](docs/guias/clave-de-acceso.md) ·
[Leer comprobantes XML](docs/guias/comprobantes-xml.md) ·
[Errores de autorización](docs/guias/errores-de-autorizacion.md) · [Firma electrónica](docs/guias/firma-electronica.md)

## Desarrollo

```
npm ci
npm test            # Node 22.18 o superior
npm run typecheck
npm run demo        # compila y regenera demo/index.html
```

`dist/` corre en Node 20 o superior.

## Documentación del proyecto

| Documento | Para qué |
|---|---|
| [Arquitectura](docs/ARQUITECTURA.md) y [decisiones](docs/adr/) | Cómo está hecho y por qué |
| [Seguridad](docs/SEGURIDAD.md) y [privacidad](docs/PRIVACIDAD.md) | Amenazas y datos |
| [Uso y accesibilidad](docs/UX.md) · [Estándares](docs/ESTANDARES.md) | Calidad y su estado real |
| [Gobernanza](GOVERNANCE.md) · [Contribuir](CONTRIBUTING.md) · [Conducta](CODE_OF_CONDUCT.md) | Cómo participar |
| [Reportar vulnerabilidades](SECURITY.md) · [Ayuda](SUPPORT.md) · [Cambios](CHANGELOG.md) | Soporte |

## Licencia

[MIT](LICENSE). El nombre y el logotipo de Roltov Group no están incluidos.

# Leer comprobantes XML

## Qué archivo sirve

El XML, no el PDF. El PDF (RIDE) es la representación para leer; los datos están en el XML que el emisor envía por
correo o que se descarga del portal del SRI.

El lector acepta:

- El comprobante suelto (`<factura>`, `<notaCredito>`, etc.). No trae autorización: se avisa.
- El archivo con `<autorizacion>`, con el comprobante dentro de `CDATA`.
- La respuesta SOAP del servicio de autorización.

Pásele texto ya decodificado en UTF-8.

## Qué devuelve

| Campo | Contenido |
|---|---|
| `tipo`, `nombreTipo`, `version` | Código del documento y versión del esquema |
| `claveAcceso`, `ambiente`, `numero`, `fechaEmision` | Identificación |
| `emisor` | RUC, razón social, direcciones, agente de retención, leyenda RIMPE |
| `receptor` | Comprador, proveedor (liquidación) o sujeto retenido |
| `lineas`, `totales`, `pagos` | Detalle e importes |
| `documentoModificado`, `motivos`, `motivoModificacion` | Notas de crédito y débito |
| `retenciones`, `periodoFiscal` | Retenciones |
| `guia` | Transportista, placa y destinatarios |
| `infoAdicional` | Pares nombre y valor tal como vienen |

## Registrar una compra desde el XML

1. `leerComprobante(xml)`. Si `valido` es `false`, muestre los errores y no registre nada.
2. Exija `ambiente === 'produccion'` y `autorizacion?.estado === 'AUTORIZADO'`.
3. Compruebe que `receptor.identificacion` es el RUC de su negocio.
4. Use `claveAcceso` como clave única en la base: así el mismo archivo no entra dos veces.
5. Muestre los avisos y deje que una persona confirme.
6. Confirme la autorización en el SRI antes de usarlo como sustento tributario.

## Lo que no hace

- No verifica la firma `XAdES-BES` ni consulta al SRI.
- No lee los reembolsos, los rubros de terceros, los datos de exportación, los subsidios ni los
  `detallesAdicionales`.
- No comprueba el XML contra los esquemas XSD.
- No recalcula impuestos; solo compara la suma de detalles con el total sin impuestos.

## Errores

| Código | Causa | Salida |
|---|---|---|
| `XML_NO_ES_XML` | Se subió el PDF u otro archivo | Descargar el XML |
| `XML_INCOMPLETO` | Archivo cortado | Descargarlo de nuevo |
| `XML_AMPERSAND` | Un `&` sin escapar | El emisor debe corregirlo (`&amp;`) |
| `XML_DOCTYPE` | Trae DOCTYPE | No abrirlo: no es un comprobante normal |
| `COMPROBANTE_NO_RECONOCIDO` | Es otro tipo de XML | Revisar el archivo |
| `COMPROBANTE_NO_AUTORIZADO` | El SRI no lo autorizó | Pedir al emisor uno autorizado |
| `COMPROBANTE_CLAVE_NO_COINCIDE` | La clave no corresponde a los datos (error 58) | No registrarlo |
| `COMPROBANTE_FALTA_CAMPO` | Falta una etiqueta obligatoria | Pedirlo de nuevo |

Los esquemas y ejemplos oficiales están en <https://www.sri.gob.ec/facturacion-electronica>.

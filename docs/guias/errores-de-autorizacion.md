# Errores de autorización del SRI

Resumen propio del numeral 11 de la ficha técnica 2.34. "Recepción" significa que se rechaza al enviarlo;
"autorización", al procesarlo. Ante una duda, manda el texto de la ficha.

Regla general: se corrige y se reenvía con la **misma clave de acceso y secuencial**. La ficha señala excepciones
cuando el impedimento está en el emisor (RUC o establecimiento) y no en el archivo.

## Del archivo o del sistema que emite

| Código | Qué pasó | Qué revisar |
|---|---|---|
| 26 | Archivo demasiado grande (recepción) | Recortar información adicional o dividir el lote |
| 35 | No pasa el esquema XSD (recepción) | Orden, nombres y formato de las etiquetas |
| 36 | Versión de esquema descontinuada (recepción) | El atributo `version` |
| 39 | Firma inválida (autorización) | Que el XML no se haya modificado después de firmar |
| 40 | No se pudo leer el certificado (autorización) | El archivo `.p12` y que la firma incluya el certificado |
| 43 | Clave de acceso ya registrada (recepción) | Consultar su estado antes de reenviar |
| 45 | Secuencial ya registrado (recepción) | La numeración del punto de emisión |
| 47 | Tipo de comprobante inexistente (recepción) | `codDoc` |
| 48 | No existe esquema para ese tipo (recepción) | Elemento raíz y versión |
| 49 | Parámetros nulos en el servicio web (recepción) | La petición |
| 52 | Diferencias en los cálculos (autorización) | Sumas, bases e impuestos; redondeo |
| 58 | La clave no coincide con el comprobante (autorización) | Que se arme con los mismos datos |
| 65 | Enviado fuera de plazo (emisor o recepción) | La fecha de emisión y el momento de envío |
| 67 | Fecha mal formada (recepción) | Formato `dd/mm/aaaa` |
| 70 | Ya está en procesamiento (recepción) | Esperar y consultar; no reenviar |
| 80 | Clave mal formada al consultar (autorización) | 49 dígitos, sin letras ni vacíos |
| 82 | Fecha de transporte anterior a la emisión de la guía (recepción) | Las fechas de la guía |
| 92 | Monto de devolución de IVA no autorizado (recepción) | El valor que devolvió el servicio DIG |

## Del emisor (no se arregla en el archivo)

| Código | Qué pasó |
|---|---|
| 2 | RUC no activo |
| 10 | Establecimiento clausurado |
| 27 | La clase de contribuyente no puede emitir electrónicamente |
| 28 | No aceptó el acuerdo de medios electrónicos |
| 37 | Sin autorización para emitir |
| 46 | RUC inexistente |
| 56 | Establecimiento cerrado |
| 57 | Autorización de emisión suspendida o posterior a la fecha |
| 63 | RUC clausurado |

El código 50 es un error interno del SRI: reintente más tarde.

El tiempo máximo que la ficha indica para procesar un comprobante es de 24 horas.

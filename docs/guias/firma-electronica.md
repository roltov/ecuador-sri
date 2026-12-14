# Firma electrónica de comprobantes

Esta librería **no firma ni verifica firmas**. La guía resume lo que pide el SRI (ficha técnica 2.34, numeral 6)
para quien va a emitir.

| Aspecto | Requisito |
|---|---|
| Estándar | XAdES-BES, esquema 1.3.2 |
| Tipo | Envolvente (`enveloped`): la firma va dentro del mismo XML |
| Codificación | UTF-8 |
| Algoritmo | RSA-SHA1, clave de 2048 bits |
| Certificado | Archivo PKCS12 (`.p12`) o token, de una entidad autorizada en el país |

`KeyInfo` debe incluir al menos el certificado firmante y quedar firmado.

## Recomendaciones

- Firme en el servidor o en el equipo del emisor. Un `.p12` y su clave no van a un repositorio, a un correo ni a
  un formulario de terceros.
- No modifique el XML después de firmarlo, ni para "ordenarlo": la firma deja de valer (error 39).
- Controle la fecha de caducidad del certificado y avise con semanas de anticipación.
- Escribir su propia firma XML es delicado. Use una librería mantenida y pruebe en el ambiente de pruebas. En
  Node existen `ec-sri-invoice-signer` y `firma-sri`; no se han evaluado aquí.

El SHA-1 ya no se considera seguro en general; se usa porque el SRI lo exige. Revise la ficha vigente antes de
implementar, por si cambia.

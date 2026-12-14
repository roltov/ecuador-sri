# Casos de prueba compartidos

Son el contrato de comportamiento: cualquier implementación (esta, o la de Go para la caja) debe dar lo mismo.
Todos los datos son inventados, salvo los dos ejemplos de clave de acceso y la cadena `41261533`, copiados de la
ficha técnica del SRI.

| Archivo | Contenido |
|---|---|
| `identificacion.json` | `funcion` (`cedula`, `ruc`, `identificacion`), `entrada`, `codigoTipo` opcional y resultado |
| `clave-acceso.json` | `digito` (módulo 11), `casos` (validación) y `generacion` |
| `comprobantes.json` | `archivo` de `xml/`, resultado y campos esperados del comprobante |

Cómo comparar:

- `valido` igual.
- `errores` y `avisos`: la misma lista de códigos, sin importar el orden. Los mensajes no se comparan.
- `tipo`: `null` significa que no se devuelve tipo.
- `comprobante`: cada campo declarado debe coincidir; los arreglos, con el mismo largo. Los campos no declarados
  no se revisan.

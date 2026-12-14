# Seguridad

La entrada peligrosa es el XML: llega de terceros.

| Amenaza (STRIDE) | Medida | Riesgo que queda |
|---|---|---|
| Suplantación: XML inventado que dice `AUTORIZADO` | Documentado; el resultado nunca afirma autenticidad | Alto si se usa como sustento sin consultar al SRI |
| Alteración de importes | Comparación de clave y de la suma de detalles | No se verifica la firma |
| Denegación de servicio | Máximo 5 millones de caracteres y 60 niveles; prueba con entradas patológicas | Quien la use debe limitar el tamaño antes de leer el archivo |
| Entidades externas y expansión (XXE) | Se rechaza todo DOCTYPE; solo entidades predefinidas y numéricas | Lector propio, sin auditoría externa |
| Contaminación de prototipo | Se ignora el atributo `__proto__` | ninguno conocido |
| Fuga de datos desde el visor | CSP sin conexiones de red (`default-src 'none'`), código permitido solo por resumen, sin recursos externos | Extensiones del navegador y GitHub Pages quedan fuera de nuestro control |
| Cadena de suministro | Sin dependencias en ejecución; acciones de integración fijadas por commit; Dependabot | Las herramientas de desarrollo siguen siendo de terceros |
| Inyección al mostrar datos | La librería devuelve texto sin escapar | Quien lo muestre debe escaparlo (`textContent`, no `innerHTML`) |

Datos personales: los comprobantes traen nombres, identificaciones, direcciones y correos (LOPDP). La librería no
guarda ni envía nada. El visor debe procesar en el navegador, sin subir archivos.

En el repositorio solo hay datos inventados. No hay secretos.

## Pendiente
- Pruebas con fuzzing más largo.
- Revisión externa del lector de XML antes de usarlo en un servidor público.

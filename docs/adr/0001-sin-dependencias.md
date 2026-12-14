# 0001. Sin dependencias y con lector de XML propio

Fecha: 14 de diciembre de 2026. Estado: aceptada.

## Contexto
La librería debe correr en el navegador (visor sin conexión) y en Node, y leer XML. Node no trae un lector de XML
y `DOMParser` solo existe en el navegador.

## Decisión
Un lector propio de unas 150 líneas, limitado a lo que usa un comprobante, que rechaza DOCTYPE.

## Alternativas
- `fast-xml-parser`: mantenida y muy usada, pero agrega dependencias y opciones que hay que configurar bien
  (conversión de tipos que rompe ceros iniciales y claves largas).
- `@xmldom/xmldom`: DOM completo, más de lo necesario.

## Consecuencias
No hay riesgo de cadena de suministro y el paquete es pequeño. A cambio, los errores del lector son nuestros: no
valida el XML al detalle de la norma. Si aparecen comprobantes reales que no lee, se agrega el caso a `casos/`; si
se repiten, se revisa esta decisión.

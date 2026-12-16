# Experiencia de uso y accesibilidad

## Quién y para qué

| Persona | Tarea | Pasos |
|---|---|---|
| Dueño de un negocio | Ver qué dice la factura que le enviaron | Arrastrar o elegir el archivo (1) |
| Contador o asistente | Revisar comprobantes recibidos y llevarlos a Excel | Elegir los XML, revisar incidencias y descargar el libro (3) |
| Contador o asistente | Revisar un número o una clave | Pegarlo (1) |
| Quien programa | Validar y explicar un error | Una llamada |

## Estados del visor

| Estado | Qué se ve |
|---|---|
| Vacío | Zona para soltar y cuatro ejemplos |
| Leyendo | Mensaje con la cantidad de archivos en el lote |
| Lote leído | Total de archivos, comprobantes para Excel, duplicados, errores y avisos |
| Éxito | Franja verde y datos |
| Con avisos | Franja amarilla, avisos y datos |
| Error | Franja roja con la causa y qué hacer; si se pudo leer, también los datos |
| Archivo demasiado grande o ilegible | Mensaje y se puede volver a elegir |
| Sin conexión | Funciona igual |
| Sin JavaScript | Mensaje que lo explica |

Cada selección reemplaza el lote anterior. Si se repite la clave de acceso, se conserva el resultado válido con
estado autorizado en el XML cuando existe. En igualdad de condiciones se conserva el primero del lote.
Excel contiene una hoja de comprobantes y otra con errores, avisos y duplicados.

## Accesibilidad (objetivo WCAG 2.2 AA)

Comprobado el 14 de diciembre de 2026 en tema claro y oscuro: contraste de los textos, controles de al menos 44 px, sin
desplazamiento horizontal a 360 px. Además: enlace para saltar al contenido, foco visible, etiquetas, resultados
anunciados, movimiento reducido y estados que no dependen solo del color. Atajo: `Alt+A` para elegir archivo.

**Falta:** probar con lectores de pantalla (NVDA, TalkBack), solo con teclado de principio a fin, ampliación al
200 %, y con personas que registren compras.

## Identidad

Marca Roltov Group: carbón, carmesí y vino, con el motivo de ladrillos. De los productos de la casa toma el titular
directo, las fichas limpias y las cifras alineadas con estados de color. Ver [ADR 0005](adr/0005-identidad-del-visor.md).

## Reglas de los mensajes
- Español, sin jerga, con la causa y qué hacer.
- Sin detalles internos.
- No sugieren el dígito correcto: la persona debe revisar el número, no cambiarle el último dígito.
- Los códigos son estables y sirven para traducir o enlazar ayuda.

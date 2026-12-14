# 0004. Visor en un solo archivo, sin servidor

Fecha: 14 de diciembre de 2026. Estado: aceptada.

## Contexto
El visor debe probarse en la web y también funcionar sin internet, sin que nadie suba sus comprobantes.

## Decisión
`npm run demo` une la librería compilada y la interfaz en `demo/index.html`, con CSP por resumen SHA-256 y sin
permisos de red. Ese archivo se guarda en el repositorio y se publica en GitHub Pages. La integración continua
falla si no coincide con el código.

## Alternativas
- Aplicación con servidor: obliga a subir datos personales.
- Marco de interfaz y empaquetador: dependencias para una sola pantalla.

## Consecuencias
Se puede descargar y auditar. El empaquetado es propio y simple: exige que los módulos no repitan nombres y que se
listen en orden. Si crece, se reemplaza por un empaquetador.

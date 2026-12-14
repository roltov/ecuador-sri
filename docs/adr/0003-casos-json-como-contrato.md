# 0003. Casos en JSON como contrato entre TypeScript y Go

Fecha: 14 de diciembre de 2026. Estado: aceptada.

## Contexto
Hay una aplicación en Go que necesita el mismo comportamiento que el visor.

## Decisión
Los casos viven en `casos/` como JSON y XML. Cada implementación los ejecuta.

## Alternativas
- Compilar TypeScript a WebAssembly o llamar a Node desde Go: más piezas que mantener.
- Solo una implementación en Go compilada a WebAssembly para el navegador: paquete más pesado.

## Consecuencias
Hay que escribir la lógica dos veces; los casos detectan diferencias solo en lo que cubren. La versión en Go
todavía no existe: solo se comprobó que Go lee los archivos JSON.

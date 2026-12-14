# Estándares de referencia

Lo que el proyecto toma de cada norma y en qué estado está. **No hay ninguna certificación ni auditoría externa.**

| Referencia | Ámbito | Estado |
|---|---|---|
| SRI, ficha técnica de comprobantes off-line 2.34 | Reglas y formatos | Aplicada en lo que lee la librería; sin validar contra los XSD |
| LOPDP (Ecuador) | Datos personales | Diseño sin recolección; sin revisión legal |
| RTE INEN 288 y NTE INEN-ISO/IEC 40500 (WCAG 2.0) | Accesibilidad web en Ecuador | Se apunta a WCAG 2.2 AA, que las supera |
| [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/) | Visor | Parcial: ver [UX](UX.md) |
| [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/) | Validación de entradas, salida segura, CSP | Referencia; sin evaluación formal |
| [STRIDE](https://learn.microsoft.com/es-es/azure/security/develop/threat-modeling-tool-threats) | Análisis de amenazas | Aplicado en [SEGURIDAD](SEGURIDAD.md) |
| ISO/IEC 25010 | Calidad del producto | Como guía, ver abajo |
| [SemVer 2.0.0](https://semver.org/lang/es/) | Versiones | Aplicado |
| [Conventional Commits 1.0.0](https://www.conventionalcommits.org/es/v1.0.0/) | Historial | Aplicado |
| [Keep a Changelog 1.1.0](https://keepachangelog.com/es-ES/1.1.0/) | Registro de cambios | Aplicado |
| SPDX (`MIT`) | Licencia | Aplicado |

## Calidad (ISO/IEC 25010)

| Característica | Cómo se atiende | Cómo se comprueba |
|---|---|---|
| Adecuación funcional | Reglas con fuente | `casos/` y pruebas |
| Fiabilidad | Ninguna entrada mala lanza excepciones | Prueba con miles de archivos dañados |
| Seguridad | Sin red, sin DOCTYPE, límites de tamaño | Pruebas y CSP |
| Usabilidad | Mensajes con causa y salida | Revisión; falta probar con usuarios |
| Mantenibilidad | Sin dependencias, módulos pequeños | Tipos estrictos en integración continua |
| Portabilidad | Navegador y Node 20 o superior | Integración continua en Node 22 y 24 |
| Compatibilidad | Casos en JSON para otros lenguajes | Falta una segunda implementación |
| Eficiencia | Un comprobante pequeño tarda milisegundos | Falta medir archivos grandes en teléfono |

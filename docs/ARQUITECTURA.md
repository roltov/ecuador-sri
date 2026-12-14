# Arquitectura

## Uso previsto
Desarrolladores, el visor de comprobantes (navegador) y una aplicación en Go (mediante los casos compartidos). Es una
librería: no hay usuarios simultáneos, base de datos ni datos que se acumulen.

## Cortes y recuperación
Todo corre en el proceso de quien la usa, sin red. No aplican RPO, RTO, copias ni alertas: no guarda estado. La
vuelta atrás es fijar la versión anterior del paquete.

## Objetivos
- Sin dependencias en ejecución.
- Un comprobante normal se lee en menos de 10 ms (estimación; en las pruebas, con archivos pequeños, cada uno
  tarda unos pocos milisegundos). Falta medir con comprobantes de cientos de líneas en un teléfono.
- Ninguna entrada provoca una excepción por datos malos.

## Contexto y contenedores

```
persona --> visor web ---+
                         |--> ecuador-sri (TypeScript) <-- casos/*.json --> versión en Go (pendiente)
otro programa -----------+
                              (ninguna conexión con el SRI)
```

## Módulos

| Archivo | Responsabilidad | Depende de |
|---|---|---|
| `reglas.ts` | Catálogo de reglas y forma de los errores | nada |
| `catalogos.ts` | Tablas de códigos del SRI | nada |
| `identificacion.ts` | Cédula y RUC | reglas |
| `clave-acceso.ts` | Clave de 49 dígitos | catálogos, identificación |
| `xml.ts` | Lector de XML | nada |
| `comprobante.ts` | De XML a datos | los anteriores |

Decisiones en [adr/](adr/). Capas, transacciones, idempotencia y estados del estándar de ingeniería no aplican:
no hay escritura ni proveedores. La idempotencia al registrar compras es responsabilidad de quien usa la librería
(la clave de acceso como clave única).

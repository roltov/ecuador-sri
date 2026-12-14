# Gobernanza

Cómo se decide, se publica y se mantiene `ecuador-sri`. Aplica a todo el repositorio: librería, casos de prueba,
guías y visor.

## 1. Propósito y principios

Ofrecer a quien desarrolla y a quien tiene un negocio en Ecuador una forma abierta y verificable de entender los
comprobantes electrónicos del SRI.

1. **Fuente antes que costumbre.** Toda regla se marca como `oficial` (con documento y sección) o `no_confirmada`.
2. **Privacidad por diseño.** Nada de lo que abre una persona sale de su equipo. No se consultan datos de terceros.
3. **No rechazar lo que puede ser legítimo** cuando la regla no está confirmada: se avisa.
4. **Explicar.** Un resultado negativo dice la causa en español claro.
5. **Pocas piezas.** Sin dependencias en ejecución salvo decisión registrada.

## 2. Alcance

Dentro: validación de identificadores, clave de acceso, lectura de comprobantes, guías y visor local.

Fuera: emisión y firma, consulta de datos de personas, automatización de portales del SRI, almacenamiento en
servidor y cualquier función que necesite las claves de un contribuyente.

## 3. Roles

| Rol | Quién | Puede |
|---|---|---|
| Titular | Roltov Group | Fijar el rumbo, la licencia y los nombres; nombrar mantenedores |
| Mantenedor | Designado por el titular | Revisar, integrar, publicar versiones y atender reportes |
| Colaborador | Cualquiera con un aporte aceptado o en revisión | Proponer cambios, reportar y revisar |
| Usuario | Quien usa la librería o el visor | Reportar problemas y pedir mejoras |

Un colaborador puede pasar a mantenedor tras aportes sostenidos y revisiones de calidad. Un mantenedor inactivo
seis meses puede dejar el rol.

## 4. Cómo se decide

| Cambio | Cómo | Quién aprueba |
|---|---|---|
| Errata, guía, caso de prueba | Pull request | Un mantenedor |
| Regla de validación o campo nuevo | Pull request con fuente y casos | Un mantenedor |
| API, códigos de error, formato de `casos/` | Incidencia, luego ADR y pull request | Un mantenedor, con 7 días abiertos a comentarios |
| Dependencia en ejecución, envío de datos, licencia o esta gobernanza | ADR | El titular |

Se busca consenso. Si no lo hay, decide el mantenedor y deja escrito el motivo; el titular resuelve en última
instancia. Las decisiones difíciles de revertir se registran en [docs/adr/](docs/adr/). Un ADR aceptado no se
reescribe: se reemplaza con otro.

## 5. Contrato público

Son parte de la interfaz pública: las funciones exportadas, la forma de sus resultados, los **códigos** de error y
aviso, los identificadores de regla y los archivos de `casos/`. Los textos de los mensajes pueden cambiar sin
considerarse ruptura.

## 6. Cambios en las fuentes oficiales

- Se revisa la ficha técnica del SRI al menos una vez al mes y ante cada reporte.
- Cada cambio anota la versión de la ficha en `src/reglas.ts` y en el registro de cambios.
- Una regla `no_confirmada` pasa a `oficial` solo con enlace o referencia a un documento público.
- Si una fuente oficial contradice el código, gana la fuente y se publica una corrección.

## 7. Versiones y publicación

- [Versionado semántico](https://semver.org/lang/es/). Antes de 1.0.0 una versión menor puede romper compatibilidad,
  y se indica.
- Cada versión tiene entrada en [CHANGELOG.md](CHANGELOG.md) y etiqueta `vX.Y.Z`.
- Requisitos para publicar: pruebas, tipos y compilación en verde; visor regenerado; documentación al día.
- El paquete no se publica en npm hasta que el titular lo decida.

## 8. Calidad y seguridad

La rama `main` debe estar siempre publicable. Los fallos se corrigen con una prueba que los reproduzca. Las
vulnerabilidades se tratan según [SECURITY.md](SECURITY.md) y los datos personales según
[docs/PRIVACIDAD.md](docs/PRIVACIDAD.md). Los estándares de referencia y su estado real están en
[docs/ESTANDARES.md](docs/ESTANDARES.md).

## 9. Conducta y conflictos

Rige el [código de conducta](CODE_OF_CONDUCT.md). Quien tenga un interés comercial en una decisión lo declara y no
la aprueba solo.

## 10. Continuidad y marca

La licencia MIT permite bifurcar el proyecto. El nombre y el logotipo de Roltov Group no se incluyen en la
licencia: una versión modificada debe usar otra identidad. Si el titular deja de mantenerlo, lo anunciará en el
README y archivará el repositorio.

## 11. Cambios a este documento

Por pull request, con el motivo, y aprobación del titular.

# Cómo contribuir

Gracias por ayudar. Antes de empezar, lea la [gobernanza](GOVERNANCE.md) y el [código de conducta](CODE_OF_CONDUCT.md).

## Regla de oro: sin datos reales

No suba comprobantes, cédulas, RUC, nombres, correos ni direcciones reales, ni en incidencias, ni en pruebas, ni
en capturas. Reproduzca el problema con datos inventados. Lo publicado en GitHub queda indexado y copiado.

## Preparar el entorno

Node 22.18 o superior.

```
npm ci
npm test
npm run typecheck
npm run demo      # compila y regenera demo/index.html
```

## Proponer un cambio

1. Abra una incidencia si cambia la API, un código o una regla.
2. Cree una rama desde `main`.
3. Escriba primero la prueba, de preferencia como caso en [casos/](casos/README.md).
4. Toda regla nueva lleva fuente en `src/reglas.ts`; sin documento oficial, márquela `no_confirmada`.
5. Si toca `src/` o `demo/`, ejecute `npm run demo` e incluya `demo/index.html`.
6. Anote el cambio en `CHANGELOG.md`.

## Mensajes de commit

[Conventional Commits](https://www.conventionalcommits.org/es/v1.0.0/): `feat:`, `fix:`, `docs:`, `test:`,
`refactor:`, `ci:`. Una ruptura lleva `!` y la explicación.

## Estilo

- TypeScript estricto, sin `any`, sin dependencias en ejecución.
- Nombres del dominio en español, como en la ficha técnica.
- Mensajes para personas: causa y qué hacer, sin jerga.
- La interfaz cumple [accesibilidad y uso](docs/UX.md).

Al contribuir, acepta que su aporte se publica bajo la [licencia MIT](LICENSE) y declara que tiene derecho a
entregarlo.

# Cédula y RUC

## Cédula

10 dígitos. Los dos primeros son la provincia (01 a 24, o 30), el tercero va de 0 a 5 y el último es un
verificador módulo 10:

1. Multiplique los nueve primeros por 2, 1, 2, 1, 2, 1, 2, 1, 2.
2. Si un producto pasa de 9, réstele 9.
3. Sume. El verificador es lo que falta para la siguiente decena (0 si ya es múltiplo de 10).

No se halló un documento oficial que publique esta regla: es la que aplica todo el mundo. La librería la marca
como `no_confirmada`.

## RUC

13 dígitos. La ficha técnica del SRI solo fija ese largo (y el `001` en sus ejemplos).

| Tercer dígito | Tipo | Verificador tradicional |
|---|---|---|
| 0 a 5 | Persona natural (cédula + `001`) | Módulo 10 sobre los primeros 9 |
| 6 | Entidad pública | Módulo 11, pesos 3 2 7 6 5 4 3 2, en la posición 9 |
| 9 | Sociedad privada o extranjero sin cédula | Módulo 11, pesos 4 3 2 7 6 5 4 3 2, en la posición 10 |

**No rechace un RUC por el verificador.** Hay RUC de sociedades emitidos que no lo cumplen. Varios proyectos
citan un comunicado del SRI de 2021; no se encontró en sri.gob.ec, así que aquí se trata como no confirmado y el
resultado es un aviso (`RUC_DIGITO_VERIFICADOR`).

Qué hacer con ese aviso: pida confirmar el número y, si importa, compruébelo a mano en la consulta de RUC del
portal del SRI.

## Errores frecuentes

- **Perder el cero inicial.** Guarde cédula y RUC como texto, nunca como número. Las hojas de cálculo lo borran.
- **Espacios o guiones** al copiar: límpielos en su formulario antes de validar.
- **Consumidor final:** `9999999999999`, código de tipo de identificación `07`. No es un RUC.

## Privacidad

Validar un número es un cálculo local. Averiguar de quién es implica datos personales (LOPDP); esta librería no
lo hace y no conviene construirlo sin una base legal.

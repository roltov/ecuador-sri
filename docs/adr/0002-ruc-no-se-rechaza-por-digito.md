# 0002. Un RUC no se rechaza por el dígito verificador

Fecha: 14 de diciembre de 2026. Estado: aceptada.

## Contexto
Hay reportes de RUC de sociedades reales que no cumplen módulo 11. No se encontró en sri.gob.ec ningún documento
que confirme ni niegue la regla; la ficha técnica no describe la estructura del RUC.

## Decisión
El verificador produce el aviso `RUC_DIGITO_VERIFICADOR` en los tres tipos de RUC, también en el de persona
natural. La cédula sí se rechaza por módulo 10.

## Alternativas
- Rechazar: bloquea ventas o compras legítimas.
- No calcularlo: se pierde la detección de errores de escritura.
- Rechazar solo el de persona natural: más estricto, pero sin fuente que lo respalde. Quien lo quiera puede
  revisar los avisos.

## Consecuencias
Pasan RUC mal escritos cuyo único defecto es el verificador; el sistema que la use debe mostrar el aviso. Se
revisa si el SRI publica la regla.

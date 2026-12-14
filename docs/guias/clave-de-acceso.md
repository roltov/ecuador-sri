# La clave de acceso

Es el número de 49 dígitos que identifica cada comprobante electrónico. En el esquema off-line es también el
número de autorización. Fuente de todo lo de esta guía: ficha técnica del SRI 2.34, numerales 5.2 a 5.9.

## Las partes

| Posiciones | Largo | Campo |
|---|---|---|
| 1 a 8 | 8 | Fecha de emisión `ddmmaaaa` |
| 9 y 10 | 2 | Tipo: 01 factura, 03 liquidación, 04 nota de crédito, 05 nota de débito, 06 guía, 07 retención |
| 11 a 23 | 13 | RUC del emisor |
| 24 | 1 | Ambiente: 1 pruebas, 2 producción |
| 25 a 30 | 6 | Serie: establecimiento (3) y punto de emisión (3) |
| 31 a 39 | 9 | Secuencial, con ceros a la izquierda |
| 40 a 47 | 8 | Código numérico, a elección del emisor |
| 48 | 1 | Tipo de emisión: 1 (normal) |
| 49 | 1 | Dígito verificador |

## El dígito verificador

Módulo 11 sobre los 48 primeros, con pesos 2, 3, 4, 5, 6, 7 repetidos **de derecha a izquierda**. Se toma
`11 - (suma mod 11)`; si da 11 es 0 y si da 10 es 1.

Ejemplo de la ficha, con la cadena `41261533`: la suma es 104, `104 mod 11 = 5` y el verificador es 6.

## En código

```ts
const r = validarClaveAcceso(clave);
r.partes?.fechaEmision; // '2026-01-15'

generarClaveAcceso({
  fechaEmision: '2026-01-15', tipoComprobante: '01', ruc: '1790000001001', ambiente: '1',
  establecimiento: '001', puntoEmision: '001', secuencial: '1', codigoNumerico: '12345678',
});
```

## Cuidados

- Guárdela como texto: como número pierde precisión desde el dígito 16.
- Si el SRI rechaza un comprobante por un error de datos, se corrige y se reenvía **con la misma clave y el mismo
  secuencial** (numeral 5.10).
- La clave correcta no prueba que el comprobante exista: solo que los dígitos son coherentes.

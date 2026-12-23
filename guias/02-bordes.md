# Dónde conviene probar

Si una nota va de 1 a 5, ¿hay que probar todos los números? No. Los errores se juntan en los bordes, donde alguien escribió `>` y quería `>=`.

## Tres grupos

| Grupo | Valores | Qué tendría que pasar |
|---|---|---|
| Antes del mínimo | …, -1, **0** | Se rechaza |
| Permitidos | **1**, 2, 3, 4, **5** | Se acepta |
| Después del máximo | **6**, 7, … | Se rechaza |

Con los cuatro en negrita ya cubrís los dos bordes. Un valor del medio casi nunca agrega información.

## Los que se olvidan

- Un número con coma, cuando se esperan enteros.
- El dato vacío, y el dato que directamente no se manda.
- Un texto donde va un número.
- El mismo dato por otra puerta. Por ejemplo, al crear y al modificar.

## Lo que tiene que seguir andando

Una prueba que solo mira el rechazo está incompleta. Si mañana el servidor rechaza todo, esa prueba pasa en verde y la tienda dejó de vender.

> Por cada «esto no se puede», escribí también un «esto sí se puede».

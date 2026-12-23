# El error que habla de más

> **La regla.** Una dirección inventada dentro de `/rest/` o `/api/` responde un 404 con un mensaje corto. No nombra archivos internos, programas ni versiones.

## La idea

Cuando algo falla, el programa sabe mucho: en qué archivo, en qué línea, con qué versión. Eso le sirve al equipo. A un desconocido le ahorra trabajo, porque puede buscar fallas conocidas de esa versión.

## Buscala

1. Abrí en el navegador una dirección inventada que empiece con `/rest/`.
2. Leé la página de error completa.
3. Anotá todo lo que aprendiste sobre el servidor sin haber entrado a ningún lado.

## Pistas

<details><summary>¿Qué datos cuentan como de más?</summary>

El nombre y la versión del servidor, las carpetas donde está instalado y la lista de funciones por las que pasó el pedido.

</details>

<details><summary>¿Ese número de respuesta está bien?</summary>

Un 500 dice «falló el servidor». Acá el servidor anda bien y la dirección no existe, así que corresponde un 404.

</details>

<details><summary>¿Hay otra forma de pedirlo?</summary>

La misma dirección se puede pedir como página o como JSON. Suelen armarse en lugares distintos del código, y una puede quedar sin arreglar.

</details>

## Contala

Sola, esta falla rara vez causa daño. Su valor es que ayuda a encontrar otras. Escribilo así y va a quedar en la prioridad correcta.

## Escribí la prueba

Buscar una palabra puntual alcanza para hoy. Pensá qué no tendría que aparecer nunca: nombres de archivo con número de línea, carpetas internas, el nombre del servidor.

Y no te olvides del número. Un arreglo exagerado contesta 200, como si la dirección existiera.

## Cómo se arregla

El detalle se guarda en el registro y afuera sale un mensaje corto:

```js
app.use((error, req, res, next) => {
  registro.error(error)
  res.status(error.status ?? 500).json({ error: 'No pudimos completar el pedido.' })
})
```

## Para una entrevista

«Si escondés el detalle del error, ¿cómo lo investiga soporte?» Con un código de seguimiento: la persona lo ve en pantalla y el equipo lo busca en el registro.

## Para leer

- [Manejo de errores, OWASP (en inglés)](https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html)

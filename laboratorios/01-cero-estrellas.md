# Cero estrellas

> **La regla.** Una opinión lleva una nota entera de 1 a 5. Cualquier otra se rechaza con un 400.

## La idea

El formulario de opiniones usa una barra que no baja de 1. Parece que la regla se cumple. La barra vive en tu navegador, y el servidor recibe nada más que un número. ¿Lo controla él también?

## Buscala

1. En la tienda, abrí el menú y entrá en **Customer Feedback**.
2. Con la pestaña **Red** abierta, mandá una opinión con nota 3.
3. Buscá el pedido `POST /api/Feedbacks` y mirá qué datos viajan.
4. Repetilo con otra nota. ¿Qué contesta la tienda?

El formulario pide el resultado de una suma o una resta. Cada resultado sirve una vez: si el pedido repetido dice que está mal, abrí el formulario de nuevo y copiá los valores nuevos.

## Pistas

<details><summary>¿Qué campo miro?</summary>

La nota viaja en `rating`. Es un número suelto dentro del cuerpo del pedido.

</details>

<details><summary>¿Con qué valores pruebo?</summary>

Con los que están justo afuera del borde: el anterior al mínimo y el siguiente al máximo.

</details>

<details><summary>¿Cómo sé que la aceptó?</summary>

Un 201 quiere decir «creado». Fijate además si la respuesta trae la opinión con la nota que mandaste.

</details>

## Contala

Pensá en el dueño de la tienda. Muestra un promedio de opiniones, y alguien puede correrlo con notas que nadie debería poder poner. ¿Es más grave que un robo de datos? Escribí por qué sí o por qué no.

## Escribí la prueba

`opinar(4)` manda una opinión y resuelve el cálculo por vos. La prueba que viene de regalo pasa con la falla puesta. Agregá los dos bordes: los últimos valores permitidos y los primeros prohibidos.

## Cómo se arregla

El control va en el servidor, antes de guardar:

```js
if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
  return res.status(400).json({ error: 'La nota tiene que ser un entero de 1 a 5.' })
}
```

La barra de la pantalla se queda: ayuda a la persona. El control del servidor cuida el dato.

## Para una entrevista

«¿Por qué probarías el 1 y el 5 si la falla está en el 0?» Si podés explicarlo con la versión arreglada de más, lo entendiste.

## Para leer

- [Validar entradas, OWASP (en inglés)](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html)

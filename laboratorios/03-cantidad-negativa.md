# Cantidad negativa

> **La regla.** La cantidad de un producto en el carrito es un entero desde 1. Otra cosa se rechaza con un 400, al agregarlo y también al cambiarlo.

## La idea

El total del carrito es precio por cantidad. Si la cantidad puede ser negativa, el producto **resta**. Es una falla de negocio: cada parte del programa hace bien su cuenta y el resultado no tiene sentido.

## Buscala

1. Creá una cuenta en la tienda y entrá.
2. Agregá un producto y mirá el pedido `POST /api/BasketItems`.
3. En el carrito, sumá una unidad. Ahora el pedido es un `PUT`, a otra dirección.
4. Repetí cada uno con una cantidad que no tenga sentido y volvé a mirar el carrito.

## Pistas

<details><summary>¿Por qué hay dos pedidos?</summary>

Uno crea el renglón y el otro lo modifica. Los suele escribir gente distinta en momentos distintos. Un arreglo en uno no arregla el otro.

</details>

<details><summary>¿Qué cantidades pruebo?</summary>

El 1 es el borde. Lo siguen el 0 y el -1, que fallan por motivos distintos: uno no compra nada, el otro da vuelta la cuenta.

</details>

<details><summary>¿Cómo muestro el problema?</summary>

Actualizá la página del carrito y mirá el total. Una captura con el total negativo se explica sola.

</details>

## Contala

¿Hasta dónde lo comprobaste? «El carrito muestra un total negativo» y «la tienda me pagó» son dos afirmaciones. Escribí solo la que viste.

## Escribí la prueba

Necesitás una persona con carrito: `personaNueva()`. Al agregar un producto, la respuesta trae el número de renglón que hace falta para cambiarlo.

## Cómo se arregla

La misma regla en las dos puertas. Conviene escribirla una sola vez:

```js
const cantidadValida = n => Number.isInteger(n) && n >= 1

app.post('/api/BasketItems', exigir(cantidadValida))
app.put('/api/BasketItems/:id', exigir(cantidadValida))
```

La base de datos también puede cuidarla con una restricción `CHECK (quantity >= 1)`.

## Para una entrevista

«Encontraste la falla al agregar y el equipo la arregló. ¿Qué probás antes de cerrar el ticket?»

## Para leer

- [Probar la lógica de negocio, guía de pruebas de OWASP (en inglés)](https://owasp.org/www-project-web-security-testing-guide/latest/4-Web_Application_Security_Testing/10-Business_Logic_Testing/README)

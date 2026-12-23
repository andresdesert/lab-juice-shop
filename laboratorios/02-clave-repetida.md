# Clave repetida

> **La regla.** Para crear una cuenta, las dos claves tienen que estar y ser iguales. Si no, la cuenta no se crea y la respuesta es un 400.

## La idea

La clave se pide dos veces para atrapar un error de tipeo. Si la comparación la hace solo la pantalla, cualquiera que mande el pedido por su cuenta se la saltea.

## Buscala

1. Entrá en **Account**, **Login** y después en **Not yet a customer?**
2. Escribí dos claves distintas. La pantalla te avisa.
3. Ahora escribilas iguales y mirá el pedido `POST /api/Users` cuando creás la cuenta.
4. Repetilo con otro correo y las claves distintas.

## Pistas

<details><summary>¿Dónde está la segunda clave?</summary>

Las dos viajan en el mismo pedido, en dos campos distintos: `password` y `passwordRepeat`.

</details>

<details><summary>Me dice que el correo ya existe</summary>

Cada correo sirve una vez. Cambialo en cada intento. En las pruebas, `correoNuevo()` lo hace por vos.

</details>

<details><summary>¿Alcanza con mirar el número de respuesta?</summary>

Es un buen comienzo. Lo seguro es comprobar que la cuenta no quedó creada: intentá entrar con ella.

</details>

## Contala

El daño es chico: la persona se equivoca al tipear y no puede entrar. Escribilo con esa medida. Exagerar una falla menor hace que te crean menos cuando encontrás una grave.

## Escribí la prueba

Pensá en comparaciones flojas. ¿Tu prueba notaría que alguien compara solo el largo? ¿Y si no distingue mayúsculas?

## Cómo se arregla

```js
if (password !== passwordRepeat) {
  return res.status(400).json({ error: 'Las dos claves tienen que ser iguales.' })
}
```

## Para una entrevista

«La pantalla ya lo valida. ¿Para qué lo repetís en el servidor?»

## Para leer

- [Validar entradas, OWASP (en inglés)](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html)

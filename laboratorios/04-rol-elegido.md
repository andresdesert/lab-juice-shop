# El rol elegido

> **La regla.** Toda cuenta nueva queda como «customer», aunque el pedido traiga otro rol.

## La idea

Al crear una cuenta, la respuesta muestra más campos de los que vos llenaste. Uno es el rol. Si el servidor guarda todo lo que recibe, quien se registra puede elegirlo.

Se llama **mass assignment**: el programa copia el pedido entero a la base sin preguntarse qué campos puede tocar cada quien.

## Buscala

1. Creá una cuenta con la pestaña **Red** abierta.
2. En la respuesta de `POST /api/Users`, buscá campos que no estaban en el formulario.
3. ¿Qué pasa si el pedido también trae uno de esos campos?
4. Entrá con la cuenta nueva y fijate cómo quedó.

## Pistas

<details><summary>¿Cómo averiguo el nombre del campo?</summary>

Lo dice la propia respuesta. Los nombres del pedido y de la respuesta suelen ser los mismos.

</details>

<details><summary>¿Qué valores acepta?</summary>

En la tienda hay más de un rol. Probá primero el más obvio. Después pensá qué pasaría con los otros si solo se prohibiera ese.

</details>

<details><summary>¿Cómo confirmo que quedó guardado?</summary>

La respuesta del registro puede decir una cosa y la base guardar otra. Iniciá sesión: el token lleva el rol real. En las pruebas, `personaNueva()` te lo devuelve en `rol`.

</details>

## Contala

Este es serio: con un registro común se consigue una cuenta con permisos de más. Contá qué permisos comprobaste vos, no todos los que un administrador podría tener.

## Escribí la prueba

Hay un arreglo a medias que miente: contesta «customer» y guarda el otro rol. Una prueba que solo lee la respuesta del registro le cree.

## Cómo se arregla

Se hace una lista de lo que se acepta y se ignora el resto:

```js
const { email, password, securityQuestion, securityAnswer } = req.body
await User.create({ email, password, securityQuestion, securityAnswer, role: 'customer' })
```

Prohibir «admin» no alcanza. Mañana se agrega un rol nuevo y nadie se acuerda de sumarlo a la lista de prohibidos.

## Para una entrevista

«¿Por qué una lista de campos permitidos es mejor que una de prohibidos?»

## Para leer

- [Mass assignment, OWASP (en inglés)](https://cheatsheetseries.owasp.org/cheatsheets/Mass_Assignment_Cheat_Sheet.html)

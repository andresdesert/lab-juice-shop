# El carrito ajeno

> **La regla.** Cada persona ve su carrito. Si pide el de otra, recibe un 403 y ningún dato.

## La idea

Son dos preguntas distintas. **Autenticación** es «¿quién sos?». **Autorización** es «¿esto es tuyo?». Muchas aplicaciones contestan bien la primera y se olvidan de la segunda.

En las APIs es la falla número uno de la lista de OWASP. La vas a encontrar como **BOLA** o **IDOR**.

## Buscala

1. Creá una cuenta, entrá y abrí tu carrito.
2. Buscá el pedido que lo trae: `GET /rest/basket/` y un número.
3. ¿De quién es ese número? ¿Qué pasa con el anterior?

Probá solo con cuentas creadas por vos y con las que trae la tienda de práctica.

## Pistas

<details><summary>¿Qué representa el número?</summary>

Es el número de carrito. Los carritos se numeran en orden, así que los de al lado son de otras personas.

</details>

<details><summary>¿Y si pido uno sin iniciar sesión?</summary>

Vas a ver un 401. La tienda sí sabe quién sos. Falta que se fije si eso es tuyo.

</details>

<details><summary>¿Qué necesita la prueba?</summary>

Dos personas. Una pone algo en su carrito y la otra lo pide. Con una sola persona no se puede ver esta falla.

</details>

## Contala

¿Qué se ve del otro lado? Anotá los datos que aparecen y los que no. Aclará también si pudiste solo leer o además cambiar algo.

## Escribí la prueba

`agregarAlCarrito(beto, 1, 1)` recibe la persona, el número de producto y la cantidad. El producto 1 existe siempre.

¿Alcanza con mirar el número de la respuesta? Pensá qué más podría venir en ella.

## Cómo se arregla

La consulta busca por carrito **y** por dueño. El dueño sale de la sesión, nunca del pedido:

```js
const carrito = await Basket.findOne({
  where: { id: req.params.id, UserId: sesion.usuario.id }
})
if (!carrito) return res.status(403).json({ error: 'Ese carrito no es tuyo.' })
```

Usar números difíciles de adivinar ayuda, pero no reemplaza el control. Un enlace se comparte, se copia y se filtra.

## Para una entrevista

«¿403 o 404 cuando el recurso existe y es de otra persona?» No hay una sola respuesta. El 404 no confirma que exista. Lo importante es elegir una y sostenerla.

## Para leer

- [BOLA en la lista de riesgos de API, OWASP (en inglés)](https://owasp.org/API-Security/editions/2023/en/0xa1-broken-object-level-authorization/)
- [Autorización, OWASP (en inglés)](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)

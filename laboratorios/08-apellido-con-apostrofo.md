# El apellido con apóstrofo

> **La regla.** Un correo con apóstrofo funciona como cualquier otro. Con la clave correcta entra. Con otra, recibe un 401. Nunca un error 500.

## La idea

Hay personas que se llaman O'Brien o D'Angelo, y el apóstrofo es válido en un correo. En SQL, ese mismo signo marca dónde empieza y dónde termina un texto.

Si el programa arma la consulta pegando pedazos, el apóstrofo del apellido corta el texto antes de tiempo. Lo que sigue deja de ser un dato y pasa a leerse como parte de la orden. Eso es una **inyección SQL**, y puede encontrarse probando con un apellido común.

## Buscala

1. Creá una cuenta con un correo como `o'brien@ejemplo.test`.
2. Intentá entrar con la clave correcta.
3. Compará la respuesta con la de una cuenta sin apóstrofo.
4. Leé el mensaje de error. ¿Qué parte del programa está hablando?

## Pistas

<details><summary>¿Qué me dice el 500?</summary>

Que el servidor no esperaba ese dato. Con una clave equivocada contesta 401 y sigue andando. Acá se rompió.

</details>

<details><summary>¿Alcanza para afirmar que hay una inyección?</summary>

Es una señal fuerte, sobre todo si el mensaje viene de la base de datos. Muestra que tu dato llegó a la consulta sin tratar. Contá eso, que es lo que comprobaste.

</details>

<details><summary>¿Por qué no prohibir el apóstrofo?</summary>

Porque dejás afuera a personas reales, y la consulta sigue armada igual. Otro signo u otro campo puede traer el mismo problema.

</details>

## Contala

Tenés dos hallazgos en uno. Hay gente que no puede entrar a su cuenta, y hay una consulta que mezcla datos con órdenes. El segundo define la prioridad.

## Escribí la prueba

Pensá en dos preguntas. ¿Quién tiene que poder entrar? ¿Quién no? Hacelas para más de un apellido.

`correoNuevo("o'brien")` arma un correo con apóstrofo que nadie usó.

## Cómo se arregla

La consulta y los datos viajan por separado. La base nunca lee el dato como una orden:

```js
sequelize.query(
  'SELECT * FROM Users WHERE email = $correo AND password = $clave',
  { bind: { correo, clave } }
)
```

En el laboratorio, el juez simula este resultado duplicando el apóstrofo antes de pasarle el dato a la tienda. Sirve para la práctica. En un programa de verdad, usá consultas con parámetros.

## Para una entrevista

«¿Cómo probarías si un formulario arma mal sus consultas sin dañar la base?» Un apellido con apóstrofo es una respuesta excelente: es un dato legítimo y no modifica nada.

## Para leer

- [Prevenir inyección SQL, OWASP (en inglés)](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html)

# Cómo trabaja el juez

Una prueba en verde puede significar dos cosas: que todo anda bien, o que la prueba no mira. Desde afuera se ven iguales.

Para distinguirlas, el juez corre **tu misma prueba** contra varias versiones de la tienda.

| Versión | Qué hace la tienda | Tu prueba tiene que |
|---|---|---|
| Con la falla | Rompe la regla | Fallar |
| Arreglada | Cumple la regla | Pasar |
| Arreglada de más | Arregla la falla y rompe algo que andaba bien | Fallar |
| Arreglos a medias | Tapan un caso y se olvidan de otro | Fallar |

## Qué te puede decir

- **No ve la falla.** Pasa en verde con la falla puesta.
- **Protesta aunque la falla esté arreglada.** Pide algo que la regla no pide.
- **Ve la falla y descuida lo que andaba bien.** Le falta el «esto sí se puede».
- **Se rompe, pero no comprueba.** Falló por un error del programa antes de comparar.
- **La prueba cambia de resultado.** Dio distinto dos veces seguidas contra la misma versión.
- **Atrapa la falla.** Los arreglos a medias son el nivel siguiente.

## Lo que el juez no sabe

Prueba contra las versiones que este laboratorio trae, seis o siete. Una prueba floja puede acertar en todas por casualidad: por ejemplo, si compara el largo de la respuesta en vez de su contenido. Tampoco mira si el código es claro.

Que diga «atrapa la falla» significa que vio estas, no que vería todas. Preguntate siempre: ¿mi prueba falla por el motivo que dice la regla?

Esta idea se llama **mutation testing**: se cambia el programa a propósito para saber si las pruebas se dan cuenta. Herramientas como Stryker lo hacen con cientos de cambios automáticos.

> Los laboratorios arrancan con una prueba que pasa y no cuida la regla. Juzgala antes de tocarla, así ves cómo se ve un falso verde.

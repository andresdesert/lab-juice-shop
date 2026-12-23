# Lab Juice Shop

![Lab Juice Shop: tres botellas muestran si tu prueba distingue la tienda con la falla, la arreglada y la arreglada de más](assets/portada.png)

**Encontrás una falla, escribís una prueba y un juez comprueba si la atrapa.** Ocho laboratorios en español sobre [OWASP Juice Shop](https://owasp-juice.shop), una tienda hecha con fallas a propósito. Todo corre en tu computadora.

*English: eight hands-on labs, in Spanish, on top of OWASP Juice Shop. You write an automated test for each flaw, and a judge runs it against a broken, a fixed and an over-fixed shop to tell you whether the test is any good.*

## Qué tiene de distinto

Juice Shop te avisa cuando **explotaste** una falla. Este laboratorio mira lo que viene después: si tu **prueba** la detectaría cuando alguien la vuelva a meter.

El juez corre tu misma prueba contra varias versiones de la tienda:

| Versión | Tu prueba tiene que |
|---|---|
| Con la falla | Fallar |
| Arreglada | Pasar |
| Arreglada de más: rompe algo que andaba bien | Fallar |
| Tres o cuatro arreglos a medias | Fallar |

Las pruebas que vienen de regalo pasan en verde y no ven nada. Juzgalas antes de tocarlas.

![El panel con el laboratorio 5. La prueba atrapa la falla, pero no ve uno de los arreglos a medias](assets/panel.png)

## Empezar

Necesitás **una** de estas dos cosas: [Docker](https://docs.docker.com/get-started/get-docker/) abierto, o [Node.js](https://nodejs.org) 22, 24 o 26.

| Sistema | Qué hacer |
|---|---|
| Windows | Doble clic en `lab.cmd` |
| Linux | `./lab.sh` |
| macOS con Apple Silicon | `./lab.sh` |

Se abre el panel en `http://127.0.0.1:4000`. La tienda queda en `http://127.0.0.1:3000`.

Con Docker, la primera vez baja dos imágenes. Con Node, te pregunta antes de bajar Juice Shop, entre 60 y 80 MB. Después funciona sin internet.

Para cerrar: `lab cerrar` en Windows o `./lab.sh cerrar`. Si lo abriste con Node, Ctrl+C en su ventana.

<details>
<summary>Si el puerto 3000 o el 4000 están ocupados</summary>

En Windows, desde una terminal en esta carpeta:

```bat
set PUERTO_TIENDA=3001
set PUERTO_PANEL=4001
lab
```

En Linux o macOS:

```sh
PUERTO_TIENDA=3001 PUERTO_PANEL=4001 ./lab.sh
```

Para usar Node aunque Docker esté abierto, agregá `node`: `lab node`.

</details>

## Los laboratorios

| | Laboratorio | Qué se aprende |
|---|---|---|
| 1 | [Cero estrellas](laboratorios/01-cero-estrellas.md) | Probar en los bordes |
| 2 | [Clave repetida](laboratorios/02-clave-repetida.md) | Reglas que viven solo en la pantalla |
| 3 | [Cantidad negativa](laboratorios/03-cantidad-negativa.md) | El mismo dato por dos puertas |
| 4 | [El rol elegido](laboratorios/04-rol-elegido.md) | Campos de más, *mass assignment* |
| 5 | [El carrito ajeno](laboratorios/05-carrito-ajeno.md) | Permisos sobre datos de otra persona, BOLA |
| 6 | [Un documento a la vista](laboratorios/06-documento-a-la-vista.md) | Archivos que nadie revisó |
| 7 | [El error que habla de más](laboratorios/07-error-que-habla.md) | Mensajes que cuentan de más |
| 8 | [El apellido con apóstrofo](laboratorios/08-apellido-con-apostrofo.md) | Datos que se vuelven órdenes, inyección SQL |

Cada uno trae la regla, la idea, los pasos para encontrar la falla, tres pistas, cómo contarla en un informe, cómo se arregla y una pregunta de entrevista. Antes hay cinco [guías cortas](guias/00-empezar.md). Hace falta leer algo de JavaScript.

Tus pruebas y tus informes quedan en `mi-trabajo/`, como archivos comunes. Si querés practicar con un asistente de IA, mirá [INSTRUCTOR.md](INSTRUCTOR.md).

## Seguridad

- Los dos puertos se abren **solo en tu computadora**. En el modo con Node, un archivo propio limita a Juice Shop, que por su cuenta escucha en toda la red.
- Las versiones están fijas y con su huella SHA-256. Si la descarga no coincide, se borra y no se ejecuta.
- No hay dependencias de npm. El código es el de esta carpeta, más Juice Shop.
- Con Docker, los programas corren sin permisos extra y el panel solo puede escribir en `mi-trabajo/`. Con Node no hay ese aislamiento.
- El juez ejecuta las pruebas que escribas. No juzgues una prueba ajena sin leerla.
- Practicá solo contra esta tienda. Probar un sitio ajeno sin permiso puede ser delito.

## Hasta dónde llega

El juez prueba contra seis o siete versiones por laboratorio. «Atrapa la falla» quiere decir que vio esas, no que vería todas. Otro agente de IA escribió once pruebas flojas que el juez daba por buenas. Diez ya no pasan. La otra acierta por casualidad y sigue pasando, y puede haber más. Los arreglos los hace un intermediario delante de la tienda: el código de Juice Shop no se modifica. En el laboratorio 8 el intermediario imita el resultado de una consulta con parámetros, que es como se arregla de verdad.

## Comprobar el laboratorio

```sh
npm test               # el juez, los textos, el panel y la descarga
npm run test:tienda    # con la tienda abierta: las soluciones, las pruebas de regalo y las trampas
```

## Créditos

[OWASP Juice Shop](https://github.com/juice-shop/juice-shop) es de Björn Kimminich y sus colaboradores, con licencia MIT. Este proyecto no pertenece a OWASP. Para seguir, están la [guía oficial](https://pwning.owasp-juice.shop) y los más de cien retos de la tienda.

La idea de cambiar el programa para examinar las pruebas se llama *mutation testing*.

Dirección del proyecto: Andrés Simahan. Hecho con agentes de IA. [Licencia MIT](LICENSE).

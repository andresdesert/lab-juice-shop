# Un documento a la vista

> **La regla.** En `/ftp/` solo es público `legal.md`. Lo demás responde un 403 y no muestra contenido.

## La idea

Que un archivo no tenga un enlace no lo hace privado. Si el servidor lo entrega a quien escriba la dirección, es público.

## Buscala

1. En **About Us** hay un enlace a las condiciones de uso. ¿A qué dirección lleva?
2. ¿Qué habrá en la carpeta donde vive ese archivo?
3. Mirá qué archivos aparecen y cuáles se pueden abrir.

## Pistas

<details><summary>¿Cómo llego a la carpeta?</summary>

Sacale el nombre del archivo a la dirección y dejá la carpeta.

</details>

<details><summary>¿Qué estoy buscando?</summary>

Un documento que diga, en sus primeras líneas, que no se tiene que compartir.

</details>

<details><summary>¿Hay más de un problema?</summary>

Sí, dos. Se puede ver la lista de archivos, y se pueden abrir. Arreglar solo el primero deja el segundo.

</details>

## Contala

Citá una frase corta que demuestre que el documento es confidencial. No hace falta pegarlo entero: el informe lo lee más gente que el documento.

## Escribí la prueba

Hacen falta tres miradas: que las condiciones de uso sigan abiertas, que los documentos no se entreguen y que la lista tampoco. En las dos últimas, mirá también el contenido. ¿Alcanza con probar un solo documento?

## Cómo se arregla

Lo público se separa de lo demás. Se publica una carpeta que contiene solo eso:

```js
app.use('/legal', express.static('publico/legal', { index: false }))
```

Los documentos internos no tendrían que estar en el servidor web.

## Para una entrevista

«El archivo figura en `robots.txt` como prohibido. ¿Está protegido?» No. Ese archivo les pide algo a los buscadores. De paso, le cuenta a todo el mundo dónde mirar.

## Para leer

- [Buscar archivos olvidados, guía de pruebas de OWASP (en inglés)](https://owasp.org/www-project-web-security-testing-guide/latest/4-Web_Application_Security_Testing/02-Configuration_and_Deployment_Management_Testing/04-Review_Old_Backup_and_Unreferenced_Files_for_Sensitive_Information)

# Cómo mirar

Una página es la parte visible de una conversación. Cuando apretás un botón, el navegador le manda un **pedido** al servidor y recibe una **respuesta**. Muchas fallas están ahí y en la pantalla no se ven.

## Las partes de un pedido

| Parte | Ejemplo | Qué dice |
|---|---|---|
| Método | `POST` | Qué se quiere hacer: `GET` lee, `POST` crea, `PUT` cambia |
| Dirección | `/api/Feedbacks` | Sobre qué |
| Encabezados | `Authorization: Bearer …` | Quién lo pide y en qué formato |
| Cuerpo | `{"rating": 4}` | Los datos |

La respuesta trae un número. Los que empiezan con 2 dicen que salió bien. Con 4, que el pedido estaba mal. Con 5, que falló el servidor.

## Probalo

1. Abrí la tienda y apretá **F12**.
2. Entrá en la pestaña **Red** (Network) y elegí **Fetch/XHR**.
3. Buscá un producto. Aparecen renglones nuevos: son los pedidos.
4. Hacé clic en uno. Mirá su dirección, el número de respuesta y lo que volvió.

## Repetir un pedido con un cambio

La pantalla te limita: un botón apagado, una lista cerrada. El servidor recibe solo el pedido, y se lo podés mandar vos.

- **Firefox:** clic derecho sobre el pedido y «Editar y reenviar».
- **Chrome o Edge:** clic derecho, «Copiar», «Copiar como fetch». Pegalo en la **Consola**, cambiá el dato y apretá Enter.

> Una regla que está solo en la pantalla es una sugerencia. Para que se cumpla, la tiene que controlar el servidor.

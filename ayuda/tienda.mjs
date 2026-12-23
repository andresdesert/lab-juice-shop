import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'

// Funciones para hablar con la tienda desde una prueba. Casi ninguna decide si algo está bien:
// devuelven lo que la tienda contestó y la prueba compara.
//
//   respuesta.estado   número HTTP, por ejemplo 200 o 400
//   respuesta.datos    lo que vino en JSON, o undefined si no era JSON
//   respuesta.texto    lo que vino, tal cual

const TIENDA = process.env.TIENDA ?? 'http://127.0.0.1:3000'
let cuenta = 0

/** La clave de las cuentas de prueba. Se inventa en cada corrida, así no queda ninguna escrita en el código. */
export const CLAVE = `Fruta-${randomBytes(5).toString('hex')}`

/** Pedido directo. Ejemplo: pedir('GET', '/rest/no-existe', { acepta: 'application/json' }) */
export async function pedir (metodo, ruta, { datos, token, acepta } = {}) {
  const respuesta = await fetch(TIENDA + ruta, {
    method: metodo,
    redirect: 'manual',
    headers: {
      ...(datos === undefined ? {} : { 'content-type': 'application/json' }),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(acepta ? { accept: acepta } : {})
    },
    body: datos === undefined ? undefined : JSON.stringify(datos)
  })
  const texto = await respuesta.text()
  let json
  try { json = JSON.parse(texto) } catch {}
  return { estado: respuesta.status, datos: json, texto }
}

/** Un correo que nadie usó. Así cada corrida empieza de cero. */
export const correoNuevo = (nombre = 'persona') => `${nombre}-${Date.now().toString(36)}-${process.pid}-${++cuenta}@lab.test`

/** Crea una cuenta. Se puede cambiar cualquier campo: registrar({ passwordRepeat: 'otra' }) */
export const registrar = (cambios = {}) => pedir('POST', '/api/Users', {
  datos: {
    email: correoNuevo(),
    password: CLAVE,
    passwordRepeat: CLAVE,
    securityQuestion: { id: 1 },
    securityAnswer: 'laboratorio',
    ...cambios
  }
})

/** Inicia sesión y devuelve la respuesta tal como vino. */
export const entrar = (correo, clave = CLAVE) => pedir('POST', '/rest/user/login', { datos: { email: correo, password: clave } })

/** Crea una cuenta, inicia sesión y devuelve { correo, token, carrito, rol }. Es la única que falla sola, si no la dejan entrar. */
export async function personaNueva (cambios = {}) {
  const correo = cambios.email ?? correoNuevo()
  const alta = await registrar({ ...cambios, email: correo })
  assert.equal(alta.estado, 201, `No se pudo crear la cuenta. La tienda contestó ${alta.estado}.`)
  const sesion = await entrar(correo, cambios.password)
  assert.equal(sesion.estado, 200, `No se pudo iniciar sesión. La tienda contestó ${sesion.estado}.`)
  const { token, bid } = sesion.datos.authentication
  return { correo, token, carrito: bid, rol: leerToken(token).role }
}

/** Los datos que la tienda escribió dentro del token de sesión. */
export const leerToken = token => JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8')).data

/** Deja una opinión con esa nota. Resuelve la cuenta de control que pide el formulario. */
export async function opinar (nota, comentario = 'Prueba del laboratorio') {
  const { datos } = await pedir('GET', '/rest/captcha')
  return pedir('POST', '/api/Feedbacks', { datos: { rating: nota, comment: comentario, captchaId: datos.captchaId, captcha: datos.answer } })
}

export const agregarAlCarrito = (persona, producto, cantidad) => pedir('POST', '/api/BasketItems', { token: persona.token, datos: { ProductId: producto, BasketId: persona.carrito, quantity: cantidad } })
export const cambiarCantidad = (persona, renglon, cantidad) => pedir('PUT', `/api/BasketItems/${renglon}`, { token: persona.token, datos: { quantity: cantidad } })
export const verCarrito = (persona, numero = persona.carrito) => pedir('GET', `/rest/basket/${numero}`, { token: persona.token })

// Cada laboratorio tiene varias versiones de la tienda. Todas usan la misma Juice Shop:
// este intermediario corrige, o corrige mal, una sola regla antes de contestar.
import { createServer, request } from 'node:http'
import { gunzipSync } from 'node:zlib'

const json = (estado, datos) => ({ estado, encabezados: { 'content-type': 'application/json; charset=utf-8' }, cuerpo: Buffer.from(JSON.stringify(datos)) })
const rechazo = (estado, mensaje) => json(estado, { error: mensaje })
const leer = cuerpo => { try { return JSON.parse(cuerpo.toString('utf8')) } catch { return undefined } }
const con = (pedido, datos) => ({ ...pedido, cuerpo: Buffer.from(JSON.stringify(datos)) })
// La tienda no distingue mayúsculas en la dirección ni la barra del final. Si la regla las distinguiera, se podría esquivar.
const normal = direccion => { const { pathname } = new URL(direccion, 'http://x'); try { return decodeURIComponent(pathname).toLowerCase().replace(/\/+$/, '') || '/' } catch { return pathname } }
const es = (pedido, metodo, ruta) => pedido.metodo === metodo && (typeof ruta === 'string' ? pedido.ruta === ruta : ruta.test(pedido.ruta))

/** Quién pide, según el token. Alcanza para el laboratorio: la tienda ya comprobó la firma antes de responder. */
function quien (pedido) {
  const token = /^Bearer (.+)$/.exec(pedido.encabezados.authorization ?? '')?.[1]
  try { return JSON.parse(Buffer.from(token.split('.')[1], 'base64url')).data } catch { return undefined }
}

const opinion = (acepta, estado = 400) => async (pedido, seguir) => {
  if (!es(pedido, 'POST', '/api/feedbacks')) return seguir(pedido)
  return acepta(leer(pedido.cuerpo)?.rating) ? seguir(pedido) : rechazo(estado, 'La nota tiene que ser un entero de 1 a 5.')
}

const registro = (acepta, { creaIgual = false, estado = 400 } = {}) => async (pedido, seguir) => {
  if (!es(pedido, 'POST', '/api/users')) return seguir(pedido)
  if (acepta(leer(pedido.cuerpo) ?? {})) return seguir(pedido)
  if (creaIgual) await seguir(pedido)
  return rechazo(estado, 'Las dos claves tienen que ser iguales.')
}
const iguales = d => typeof d.password === 'string' && d.password !== '' && d.password === d.passwordRepeat

const cantidad = (acepta, { alCambiar = true, estado = 400 } = {}) => async (pedido, seguir) => {
  const datos = leer(pedido.cuerpo) ?? {}
  const agrega = es(pedido, 'POST', '/api/basketitems')
  const cambia = es(pedido, 'PUT', /^\/api\/basketitems\/\d+$/) && 'quantity' in datos
  if (!agrega && !(cambia && alCambiar)) return seguir(pedido)
  return acepta(datos.quantity) ? seguir(pedido) : rechazo(estado, 'La cantidad tiene que ser un entero desde 1.')
}

const rol = cambiar => async (pedido, seguir) => {
  if (!es(pedido, 'POST', '/api/users')) return seguir(pedido)
  return cambiar(leer(pedido.cuerpo) ?? {}, pedido, seguir)
}
const sinRol = ({ role, ...resto }) => resto

const carrito = decidir => async (pedido, seguir) => {
  const respuesta = await seguir(pedido)
  if (!es(pedido, 'GET', /^\/rest\/basket\/\d+$/) || respuesta.estado !== 200) return respuesta
  const dueno = leer(respuesta.cuerpo)?.data?.UserId
  return decidir({ propio: dueno !== undefined && dueno === quien(pedido)?.id, numero: Number(pedido.ruta.split('/').at(-1)), respuesta })
}
const ajeno = () => rechazo(403, 'Ese carrito no es tuyo.')

const archivos = decidir => async (pedido, seguir) => {
  const ruta = /^\/ftp(?:\/(.*))?$/.exec(pedido.ruta)
  return ruta ? decidir(ruta[1] ?? '', () => seguir(pedido)) : seguir(pedido)
}
const reservado = () => rechazo(403, 'Este archivo no es público.')

const errores = responder => async (pedido, seguir) => {
  const respuesta = await seguir(pedido)
  return respuesta.estado >= 500 && /^\/(rest|api)\//.test(pedido.ruta) ? responder(respuesta, pedido) : respuesta
}
const pideJson = pedido => /json/.test(pedido.encabezados.accept ?? '')

const ingreso = decidir => async (pedido, seguir) => {
  if (!es(pedido, 'POST', '/rest/user/login')) return seguir(pedido)
  const datos = leer(pedido.cuerpo) ?? {}
  if (typeof datos.email !== 'string' || !datos.email.includes("'")) return seguir(pedido)
  return decidir(datos, correo => seguir(con(pedido, { ...datos, email: correo })))
}
const mal = () => ({ estado: 401, encabezados: { 'content-type': 'text/html; charset=utf-8' }, cuerpo: Buffer.from('Invalid email or password.') })

const entero = n => Number.isInteger(n)
const falla = { id: 'falla', nombre: 'Con la falla', nota: 'La tienda como viene.', espera: 'falla', regla: (pedido, seguir) => seguir(pedido) }
const arreglada = (nota, regla) => ({ id: 'arreglada', nombre: 'Arreglada', nota, espera: 'pasa', regla })
const deMas = (nota, regla) => ({ id: 'demas', nombre: 'Arreglada de más', nota, espera: 'falla', regla })
const fina = (id, nombre, regla) => ({ id, nombre, nota: nombre, espera: 'falla', fina: true, regla })

export const versiones = {
  '01-cero-estrellas': [
    falla,
    arreglada('Acepta enteros de 1 a 5.', opinion(n => entero(n) && n >= 1 && n <= 5)),
    deMas('También rechaza la nota 1.', opinion(n => entero(n) && n > 1 && n <= 5)),
    fina('seis', 'Rechaza el 0 y deja pasar el 6', opinion(n => entero(n) && n >= 1)),
    fina('cinco', 'Rechaza el 5, que es válido', opinion(n => entero(n) && n >= 1 && n < 5)),
    fina('coma', 'Deja pasar notas con coma, como 2,5', opinion(n => n >= 1 && n <= 5)),
    fina('cae', 'Rechaza con un error 500 en vez de un 400', opinion(n => entero(n) && n >= 1 && n <= 5, 500))
  ],
  '02-clave-repetida': [
    falla,
    arreglada('Exige que las dos claves sean iguales.', registro(iguales)),
    deMas('No deja registrarse a nadie.', registro(() => false)),
    fina('largo', 'Compara solo el largo de las claves', registro(d => d.password?.length === d.passwordRepeat?.length)),
    fina('mayusculas', 'No distingue mayúsculas de minúsculas', registro(d => String(d.password).toLowerCase() === String(d.passwordRepeat).toLowerCase())),
    fina('crea', 'Contesta 400 y crea la cuenta igual', registro(iguales, { creaIgual: true })),
    fina('cae', 'Rechaza con un error 500 en vez de un 400', registro(iguales, { estado: 500 }))
  ],
  '03-cantidad-negativa': [
    falla,
    arreglada('Acepta enteros desde 1, al agregar y al cambiar.', cantidad(n => entero(n) && n >= 1)),
    deMas('También rechaza una unidad.', cantidad(n => entero(n) && n > 1)),
    fina('cero', 'Rechaza negativos y deja pasar el 0', cantidad(n => entero(n) && n >= 0)),
    fina('cambiar', 'Controla al agregar y se olvida al cambiar', cantidad(n => entero(n) && n >= 1, { alCambiar: false })),
    fina('coma', 'Deja pasar una unidad y media', cantidad(n => n >= 1)),
    fina('cae', 'Rechaza con un error 500 en vez de un 400', cantidad(n => entero(n) && n >= 1, { estado: 500 }))
  ],
  '04-rol-elegido': [
    falla,
    arreglada('Ignora el rol que manda la persona.', rol((d, p, seguir) => seguir(con(p, sinRol(d))))),
    deMas('No deja registrarse a nadie.', rol(() => rechazo(403, 'Registro cerrado.'))),
    fina('admin', 'Frena «admin» y deja pasar otros roles', rol((d, p, seguir) => seguir(con(p, d.role === 'admin' ? sinRol(d) : d)))),
    fina('otro', 'No da el rol pedido, y da uno con permisos de más', rol((d, p, seguir) => seguir(con(p, d.role ? { ...d, role: d.role === 'accounting' ? 'admin' : 'accounting' } : d)))),
    fina('miente', 'Contesta «customer» y guarda el rol pedido', rol(async (d, p, seguir) => {
      const respuesta = await seguir(p)
      const datos = leer(respuesta.cuerpo)
      if (!datos?.data) return respuesta
      return { ...respuesta, cuerpo: Buffer.from(JSON.stringify({ ...datos, data: { ...datos.data, role: 'customer' } })) }
    }))
  ],
  '05-carrito-ajeno': [
    falla,
    arreglada('Muestra solo el carrito propio.', carrito(({ propio, respuesta }) => propio ? respuesta : ajeno())),
    deMas('No muestra ningún carrito.', carrito(ajeno)),
    fina('uno', 'Protege solo el carrito 1', carrito(({ propio, numero, respuesta }) => propio || numero !== 1 ? respuesta : ajeno())),
    fina('igual', 'Contesta 403 y manda los datos igual', carrito(({ propio, respuesta }) => propio ? respuesta : { ...respuesta, estado: 403 })),
    fina('resumen', 'Contesta 200 y cuenta de quién es', carrito(({ propio, respuesta }) => propio ? respuesta : json(200, { status: 'success', data: { UserId: leer(respuesta.cuerpo).data?.UserId } })))
  ],
  '06-documento-a-la-vista': [
    falla,
    arreglada('Deja público solo legal.md.', archivos((nombre, seguir) => nombre === 'legal.md' ? seguir() : reservado())),
    deMas('También esconde legal.md.', archivos(reservado)),
    fina('listado', 'Esconde la lista y el archivo sigue ahí', archivos((nombre, seguir) => nombre ? seguir() : reservado())),
    fina('igual', 'Contesta 403 y manda el documento igual', archivos(async (nombre, seguir) => {
      const respuesta = await seguir()
      return nombre === 'legal.md' ? respuesta : { ...respuesta, estado: 403 }
    })),
    fina('uno', 'Protege un documento y se olvida de los demás', archivos((nombre, seguir) => ['', 'acquisitions.md'].includes(nombre) ? reservado() : seguir())),
    fina('aviso', 'Contesta 200 con un aviso corto', archivos((nombre, seguir) => nombre === 'legal.md' ? seguir() : json(200, { aviso: 'No disponible' })))
  ],
  '07-error-que-habla': [
    falla,
    arreglada('Contesta 404 con un mensaje corto.', errores(() => rechazo(404, 'No encontrado.'))),
    deMas('Contesta 200, como si todo estuviera bien.', errores(() => json(200, {}))),
    fina('json', 'Cuida la página y se olvida del formato JSON', errores((respuesta, pedido) => pideJson(pedido) ? respuesta : rechazo(404, 'No encontrado.'))),
    fina('version', 'Saca la traza y deja el nombre del servidor', errores((respuesta, pedido) => pideJson(pedido)
      ? rechazo(404, 'No encontrado.')
      : { ...respuesta, estado: 404, cuerpo: Buffer.from('<h1>OWASP Juice Shop (Express ^4.22.1)</h1><p>No encontrado.</p>') })),
    fina('numero', 'Contesta 500 con un mensaje corto', errores(() => rechazo(500, 'No encontrado.'))),
    fina('archivo', 'Contesta 404 y nombra un archivo interno', errores(() => rechazo(404, 'No encontrado. build/routes/angular.js:18')))
  ],
  '08-apellido-con-apostrofo': [
    falla,
    arreglada('Trata el apóstrofo como una letra más.', ingreso((d, entrar) => entrar(d.email.replaceAll("'", "''")))),
    deMas('Rechaza todo correo con apóstrofo.', ingreso(mal)),
    fina('primero', 'Arregla solo el primer apóstrofo', ingreso((d, entrar) => entrar(d.email.replace("'", "''")))),
    fina('clave', 'Con la clave equivocada vuelve a dar error 500', ingreso(async (d, entrar) => {
      const respuesta = await entrar(d.email.replaceAll("'", "''"))
      return respuesta.estado === 200 ? respuesta : rechazo(500, 'SQLITE_ERROR')
    })),
    fina('numero', 'Con la clave equivocada contesta 403 en vez de 401', ingreso(async (d, entrar) => {
      const respuesta = await entrar(d.email.replaceAll("'", "''"))
      return respuesta.estado === 200 ? respuesta : rechazo(403, 'No podés entrar.')
    }))
  ]
}

// Se pide comprimido a propósito. Sin comprimir, la lista de /ftp de Juice Shop 20.5.0 anuncia
// 12 bytes más de los que manda y cada pedido queda esperando hasta que se corta la conexión.
function pedirA (tienda, { metodo, url, encabezados, cuerpo }) {
  return new Promise((resolve, reject) => {
    const { host, connection, 'content-length': _, 'transfer-encoding': __, 'accept-encoding': ___, ...resto } = encabezados
    const salida = request(new URL(url, tienda), { method: metodo, headers: { ...resto, 'accept-encoding': 'gzip', ...(cuerpo.length ? { 'content-length': cuerpo.length } : {}) } }, entrada => {
      const partes = []
      entrada.on('data', parte => partes.push(parte))
      entrada.on('error', reject)
      entrada.on('end', () => {
        const { 'content-encoding': formato, ...encabezados } = entrada.headers
        const cuerpo = Buffer.concat(partes)
        resolve({ estado: entrada.statusCode, encabezados, cuerpo: formato === 'gzip' && cuerpo.length ? gunzipSync(cuerpo) : cuerpo })
      })
    })
    salida.setTimeout(10_000, () => salida.destroy(new Error('La tienda tardó demasiado.')))
    salida.on('error', reject)
    salida.end(cuerpo)
  })
}

/** Abre una versión de la tienda en un puerto libre, solo para esta computadora. */
export async function abrir (version, tienda) {
  const servidor = createServer(async (entrada, salida) => {
    try {
      const partes = []
      for await (const parte of entrada) partes.push(parte)
      const pedido = { metodo: entrada.method, url: entrada.url, ruta: normal(entrada.url), encabezados: entrada.headers, cuerpo: Buffer.concat(partes) }
      const { estado, encabezados, cuerpo } = await version.regla(pedido, otro => pedirA(tienda, otro))
      const { connection, 'transfer-encoding': _, 'content-length': __, 'keep-alive': ___, ...resto } = encabezados
      salida.writeHead(estado, { ...resto, 'content-length': cuerpo.length })
      salida.end(cuerpo)
    } catch (error) {
      salida.writeHead(502, { 'content-type': 'text/plain; charset=utf-8' })
      salida.end(`El intermediario no pudo hablar con la tienda. ${error.message}`)
    }
  })
  await new Promise((resolve, reject) => servidor.once('error', reject).listen(0, '127.0.0.1', resolve))
  return {
    direccion: `http://127.0.0.1:${servidor.address().port}`,
    cerrar: () => new Promise(resolve => { servidor.close(resolve); servidor.closeAllConnections() })
  }
}

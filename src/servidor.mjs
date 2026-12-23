// El panel. Escucha solo en esta computadora y corre las pruebas de la carpeta mi-trabajo.
import { createServer } from 'node:http'
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { extname, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { APROBADAS, juzgar, RAIZ } from './juez.mjs'
import { existe, guias, laboratorios, leerPagina, titulo } from './laboratorios.mjs'

const TIPOS = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml' }
const PANEL = { '/': 'index.html', '/panel.css': 'panel.css', '/panel.js': 'panel.js', '/texto.js': 'texto.js', '/marca.svg': 'marca.svg' }
const CAMPOS = ['titulo', 'pasos', 'esperado', 'obtenido', 'impacto', 'prioridad', 'arreglo']
const huella = texto => createHash('sha256').update(texto).digest('hex').slice(0, 16)

class Aviso extends Error { constructor (estado, mensaje) { super(mensaje); this.estado = estado } }

export function crearPanel ({ tienda = 'http://127.0.0.1:3000', publica = tienda, puerto = 4000, trabajo = join(RAIZ, 'mi-trabajo') } = {}) {
  const pruebas = join(trabajo, 'pruebas'); const informes = join(trabajo, 'informes'); const diario = join(trabajo, 'progreso.json')
  for (const carpeta of [pruebas, informes]) mkdirSync(carpeta, { recursive: true })
  for (const { id } of laboratorios) if (!existsSync(join(pruebas, `${id}.test.mjs`))) copyFileSync(join(RAIZ, 'plantillas', `${id}.test.mjs`), join(pruebas, `${id}.test.mjs`))

  const leerDiario = () => {
    if (!existsSync(diario)) return { laboratorios: {}, informes: {} }
    try { return { laboratorios: {}, informes: {}, ...JSON.parse(readFileSync(diario, 'utf8')) } } catch { throw new Aviso(500, 'No se puede leer mi-trabajo/progreso.json. Revisalo o renombralo para empezar de nuevo.') }
  }
  // Se escribe aparte y después se cambia el nombre: si se corta la luz, queda el archivo anterior entero.
  const guardarDiario = datos => { writeFileSync(`${diario}.nuevo`, JSON.stringify(datos, null, 2) + '\n'); renameSync(`${diario}.nuevo`, diario) }
  const archivo = id => join(pruebas, `${id}.test.mjs`)
  const aTienda = (ruta, opciones) => fetch(tienda + ruta, { signal: AbortSignal.timeout(4000), ...opciones })

  async function estado () {
    const datos = leerDiario()
    let local = { abierta: false }
    try {
      const { version } = await (await aTienda('/rest/admin/application-version')).json()
      const { data } = await (await aTienda('/api/Challenges')).json()
      const resueltos = data.filter(reto => reto.solved)
      local = { abierta: true, version, resueltos: resueltos.length, total: data.length, claves: resueltos.map(reto => reto.key) }
      if (resueltos.length > (datos.tienda?.resueltos ?? 0)) {
        const { continueCode } = await (await aTienda('/rest/continue-code')).json()
        datos.tienda = { codigo: continueCode, resueltos: resueltos.length, fecha: new Date().toISOString() }
        guardarDiario(datos)
      }
    } catch (error) { if (error instanceof Aviso) throw error }
    return {
      tienda: { ...local, direccion: publica, guardados: datos.tienda?.resueltos ?? 0 },
      guias: guias.map(id => ({ id, titulo: titulo(id) })),
      laboratorios: laboratorios.map(l => ({
        ...l, titulo: titulo(l.id), encontrada: Boolean(l.reto && local.claves?.includes(l.reto)),
        juicio: datos.laboratorios[l.id], informe: Boolean(datos.informes[l.id]?.titulo)
      }))
    }
  }

  const texto = (id, campos) => {
    const parte = (nombre, clave) => campos[clave] ? `\n## ${nombre}\n\n${campos[clave]}\n` : ''
    return `# ${campos.titulo || titulo(id)}\n\nLaboratorio: ${titulo(id)}. Aplicación: OWASP Juice Shop, en mi computadora.\n` +
      parte('Pasos', 'pasos') + parte('Qué esperaba', 'esperado') + parte('Qué pasó', 'obtenido') +
      parte('A quién afecta', 'impacto') + parte('Prioridad y motivo', 'prioridad') + parte('Cómo se arregla', 'arreglo')
  }

  let ocupado = false
  const rutas = {
    'GET estado': estado,
    'GET pagina': id => ({ id, texto: leerPagina(id) ?? (() => { throw new Aviso(404, 'No existe esa página.') })() }),
    'GET prueba': id => { const codigo = readFileSync(archivo(id), 'utf8'); return { codigo, huella: huella(codigo) } },
    'PUT prueba': (id, { codigo, huella: anterior }) => {
      if (typeof codigo !== 'string') throw new Aviso(400, 'Falta el código.')
      if (huella(readFileSync(archivo(id), 'utf8')) !== anterior) throw new Aviso(409, 'El archivo cambió fuera del panel. Volvé a abrir el laboratorio para no pisar esos cambios.')
      writeFileSync(archivo(id), codigo)
      return { huella: huella(codigo) }
    },
    'POST juzgar': async id => {
      if (ocupado) throw new Aviso(429, 'Ya hay una prueba corriendo.')
      ocupado = true
      try {
        try { await aTienda('/rest/admin/application-version') } catch { throw new Aviso(503, 'La tienda no contesta. Abrila y probá de nuevo.') }
        const juicio = await juzgar(id, archivo(id), tienda)
        const datos = leerDiario()
        const mejor = APROBADAS.has(juicio.veredicto.id) || !datos.laboratorios[id]?.aprobado
        if (mejor && datos.laboratorios[id]?.veredicto !== 'fina') {
          datos.laboratorios[id] = { veredicto: juicio.veredicto.id, aprobado: APROBADAS.has(juicio.veredicto.id), fecha: new Date().toISOString() }
          guardarDiario(datos)
        }
        return juicio
      } finally { ocupado = false }
    },
    'GET solucion': id => ({ codigo: readFileSync(join(RAIZ, 'soluciones', `${id}.test.mjs`), 'utf8') }),
    'GET informe': id => leerDiario().informes[id] ?? {},
    'PUT informe': (id, cuerpo) => {
      const campos = Object.fromEntries(CAMPOS.map(campo => [campo, String(cuerpo[campo] ?? '').slice(0, 20_000)]))
      const datos = leerDiario(); datos.informes[id] = campos; guardarDiario(datos)
      writeFileSync(join(informes, `${id}.md`), texto(id, campos))
      return { archivo: `mi-trabajo/informes/${id}.md` }
    },
    'POST recuperar': async () => {
      const guardado = leerDiario().tienda
      if (!guardado) throw new Aviso(404, 'Todavía no hay progreso guardado.')
      const respuesta = await aTienda(`/rest/continue-code/apply/${encodeURIComponent(guardado.codigo)}`, { method: 'PUT' })
      if (!respuesta.ok) throw new Aviso(502, 'La tienda no aceptó el progreso guardado. Puede ser de otra versión.')
      return estado()
    }
  }
  const SIN_ID = new Set(['estado', 'recuperar'])

  // Otra página abierta en el navegador podría intentar hablarle a este puerto.
  // Se exige que la dirección sea la propia y que los cambios lleven un encabezado que otra página no puede mandar.
  const propias = new Set([`127.0.0.1:${puerto}`, `localhost:${puerto}`])
  const seguridad = {
    'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'",
    'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'cache-control': 'no-store'
  }

  return createServer(async (pedido, respuesta) => {
    const enviar = (codigo, tipo, cuerpo) => { respuesta.writeHead(codigo, { ...seguridad, 'content-type': `${tipo}; charset=utf-8` }); respuesta.end(cuerpo) }
    const contestar = (codigo, datos) => enviar(codigo, 'application/json', JSON.stringify(datos))
    try {
      if (!propias.has(pedido.headers.host)) throw new Aviso(403, 'Dirección no permitida.')
      const { pathname } = new URL(pedido.url, 'http://panel')
      if (pedido.method === 'GET' && pathname in PANEL) return enviar(200, TIPOS[extname(PANEL[pathname])], readFileSync(join(RAIZ, 'panel', PANEL[pathname])))
      const [, accion, id] = /^\/api\/([a-z]+)(?:\/([\w-]+))?$/.exec(pathname) ?? []
      const ruta = rutas[`${pedido.method} ${accion}`]
      if (!ruta) throw new Aviso(404, 'No existe.')
      if (pedido.method !== 'GET' && pedido.headers['x-lab'] !== '1') throw new Aviso(403, 'Falta el encabezado del panel.')
      if (!SIN_ID.has(accion) && accion !== 'pagina' && !existe(id)) throw new Aviso(404, 'No existe ese laboratorio.')
      let cuerpo = ''
      for await (const parte of pedido) { cuerpo += parte; if (cuerpo.length > 200_000) throw new Aviso(413, 'Es demasiado largo.') }
      let datos = {}
      try { if (cuerpo) datos = JSON.parse(cuerpo) } catch { throw new Aviso(400, 'El pedido no es JSON válido.') }
      contestar(200, await ruta(id, datos ?? {}))
    } catch (error) {
      if (!(error instanceof Aviso)) console.error(error)
      if (!respuesta.headersSent) contestar(error.estado ?? 500, { error: error instanceof Aviso ? error.message : 'El panel tuvo un problema. El detalle está en la ventana donde lo abriste.' })
    }
  })
}

export const abrirPanel = opciones => new Promise((resolve, reject) => {
  const panel = crearPanel(opciones)
  panel.once('error', reject).listen(opciones.puerto, opciones.escucha ?? '127.0.0.1', () => resolve(panel))
})

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const puerto = Number(process.env.PUERTO_PANEL ?? 4000)
  await abrirPanel({ puerto, tienda: process.env.TIENDA_URL, publica: process.env.TIENDA_PUBLICA ?? process.env.TIENDA_URL, escucha: process.env.PANEL_ESCUCHA })
  console.log(`Panel listo en http://127.0.0.1:${puerto}`)
  for (const senal of ['SIGINT', 'SIGTERM']) process.on(senal, () => process.exit(0))
}

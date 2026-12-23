// El juez no lee la prueba ni opina sobre su código. La corre contra varias versiones de la tienda
// y mira en cuáles falla. Una prueba útil falla donde la regla está rota y pasa donde se cumple.
import { spawn } from 'node:child_process'
import { basename, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { abrir, versiones } from './versiones.mjs'

const REPORTE = new URL('./reporte.mjs', import.meta.url).href
export const RAIZ = dirname(dirname(fileURLToPath(import.meta.url)))

export function correr (archivo, direccion, { limite = 20_000 } = {}) {
  return new Promise(resolve => {
    // La prueba recibe lo justo para correr. Tus claves y tokens del entorno no le llegan.
    const entorno = Object.fromEntries(['PATH', 'Path', 'SystemRoot', 'windir', 'TEMP', 'TMP', 'TMPDIR', 'LANG', 'TZ'].filter(v => process.env[v]).map(v => [v, process.env[v]]))
    const proceso = spawn(process.execPath, ['--test', `--test-reporter=${REPORTE}`, '--test-reporter-destination=stdout', archivo], {
      cwd: RAIZ, env: { ...entorno, TIENDA: direccion }, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true
    })
    let salida = ''; let errores = ''; let vencido = false
    const reloj = setTimeout(() => { vencido = true; proceso.kill('SIGKILL') }, limite)
    proceso.stdout.on('data', parte => { salida += parte })
    proceso.stderr.on('data', parte => { errores += parte })
    proceso.on('error', error => { errores += error.message })
    proceso.on('close', codigo => {
      clearTimeout(reloj)
      const todo = salida.split('\n').filter(Boolean).flatMap(linea => { try { return [JSON.parse(linea)] } catch { return [] } })
      const lineas = todo.filter(l => l.nombre !== undefined)
      errores += todo.map(l => l.aviso ?? '').join('')
      // Si el archivo no tiene pruebas, o no se puede leer, Node informa el archivo mismo como si fuera una prueba.
      const propias = lineas.filter(p => basename(p.nombre) !== basename(archivo))
      const propio = /(?:SyntaxError|ReferenceError|TypeError|Error)[^\n]*/.exec(errores)?.[0]
      const corridas = propias.filter(p => !p.salteada)
      const fallas = corridas.filter(p => !p.pasa)
      resolve({
        pasa: codigo === 0 && !vencido,
        pruebas: corridas.length,
        vencido,
        porComprobacion: fallas.length > 0 && fallas.every(p => p.comprobacion),
        falla: vencido ? { nombre: 'Tiempo agotado', error: `La prueba no terminó en ${limite / 1000} segundos.` }
          : fallas[0] ?? (codigo === 0 ? undefined : { nombre: 'El archivo no se pudo correr', error: propio ?? 'Node no pudo leer el archivo. Fijate si falta cerrar un paréntesis o una comilla.' })
      })
    })
  })
}

/** Resume las corridas en un veredicto. No depende de la red, así se puede probar aparte. */
export function dictar ({ arreglada, falla, demas, otraVez, finas = [] }) {
  if (!arreglada.pasa && arreglada.pruebas === 0) return { id: 'no-corre', titulo: 'La prueba no llegó a correr', detalle: 'Hay un error en el archivo. Leé el mensaje y volvé a intentar.' }
  if (arreglada.pruebas === 0) return { id: 'vacia', titulo: 'Todavía no hay ninguna prueba', detalle: 'El archivo corrió, pero no tiene pruebas activas.' }
  if (arreglada.pasa !== otraVez.pasa) return { id: 'inestable', titulo: 'La prueba cambia de resultado', detalle: 'Corrió dos veces contra la misma versión y dio distinto. Suele pasar cuando depende de datos que dejó una corrida anterior.' }
  if (!arreglada.pasa) return { id: 'protesta', titulo: 'Protesta aunque la falla esté arreglada', detalle: 'La regla ya se cumple y la prueba falla igual. Revisá qué espera.' }
  if (falla.pasa) return { id: 'ciega', titulo: 'No ve la falla', detalle: 'Pasa en verde con la falla puesta. Si alguien rompiera esta regla mañana, nadie se enteraría.' }
  if (!falla.porComprobacion) return { id: 'choca', titulo: 'Se rompe, pero no comprueba', detalle: 'Falla por un error del programa antes de llegar a comparar. Eso no dice qué regla se rompió.' }
  if (demas.pasa) return { id: 'confiada', titulo: 'Ve la falla y descuida lo que andaba bien', detalle: 'El arreglo se pasó de largo y rompió algo que tenía que seguir igual. La prueba no lo notó.' }
  if (!demas.porComprobacion) return { id: 'choca', titulo: 'Se rompe, pero no comprueba', detalle: 'Con el arreglo exagerado falla por un error del programa antes de llegar a comparar.' }
  const vistas = finas.filter(v => !v.pasa && v.porComprobacion).length
  return vistas === finas.length
    ? { id: 'fina', titulo: 'Atrapa la falla y los arreglos a medias', detalle: 'Está lista para quedarse en el proyecto.' }
    : { id: 'atrapa', titulo: 'Atrapa la falla', detalle: `Cuida la regla y el uso normal. De los arreglos a medias vio ${vistas} de ${finas.length}.` }
}
export const APROBADAS = new Set(['atrapa', 'fina'])

export async function juzgar (laboratorio, archivo, tienda) {
  const lista = versiones[laboratorio]
  if (!lista) throw new Error(`No existe el laboratorio ${laboratorio}.`)
  const buscar = id => lista.find(v => v.id === id)
  const probar = async version => {
    const abierta = await abrir(version, tienda)
    try { return await correr(archivo, abierta.direccion) } finally { await abierta.cerrar() }
  }
  const arreglada = await probar(buscar('arreglada'))
  const resultados = { arreglada, falla: await probar(buscar('falla')), demas: await probar(buscar('demas')), otraVez: await probar(buscar('arreglada')), finas: [] }
  const base = dictar(resultados)
  const finas = lista.filter(v => v.fina)
  if (APROBADAS.has(base.id)) for (const version of finas) resultados.finas.push({ id: version.id, ...await probar(version) })
  const ver = (version, corrida) => ({
    id: version.id, nombre: version.nombre, nota: version.nota, fina: Boolean(version.fina), espera: version.espera,
    paso: corrida?.pasa, bien: corrida && (corrida.pasa ? 'pasa' : 'falla') === version.espera && (corrida.pasa || corrida.porComprobacion),
    prueba: corrida?.falla?.nombre, mensaje: corrida?.falla?.error
  })
  return {
    laboratorio,
    veredicto: dictar(resultados),
    pruebas: arreglada.pruebas,
    versiones: [
      ...['falla', 'arreglada', 'demas'].map(id => ver(buscar(id), resultados[id])),
      ...finas.map(version => ver(version, resultados.finas.find(r => r.id === version.id)))
    ]
  }
}

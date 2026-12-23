// Abre el laboratorio sin Docker. La primera vez pregunta antes de bajar Juice Shop,
// y no la ejecuta si la huella no coincide con la que publica el proyecto.
import { spawn, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createReadStream, createWriteStream, existsSync, mkdirSync, renameSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { pathToFileURL } from 'node:url'
import { RAIZ } from './juez.mjs'
import { abrirPanel } from './servidor.mjs'

export const VERSION = '20.5.0'
// Huellas SHA-256 de https://github.com/juice-shop/juice-shop/releases/tag/v20.5.0
export const HUELLAS = {
  'node22-linux-x64.tgz': '575002323d9b26d543d713f09998830ff540fe59c041acb66dad631b23f9c210',
  'node22-linux-arm64.tgz': 'cef2afddb5e2e7bcec8bb277295d2723e6c0c10282cd3e1ccdd0e863e8a2ab09',
  'node22-win32-x64.zip': 'fdb31ef80ad281b69b33b306c9ff4f952af356bad66677fe54fd668c77173623',
  'node22-darwin-arm64.zip': 'e9fed9357e75e5bc4e4e5bb847d2c705ed6cab85deb19d5ebf89a2d553dd9d36',
  'node24-linux-x64.tgz': '555199de5c06cbc7eae3dbbe9d7d30ba37b2ef6c088ad77d6c4c08812322109d',
  'node24-linux-arm64.tgz': 'e5b88ba9f55681519fc14244033bc5a15f7fe10cb08a9e15837dde4bf84e1cc0',
  'node24-win32-x64.zip': 'dcbf0cafea22091349a0fb033bf43ef5ba4a4cafa65cecbc7e4212a9b3c2e617',
  'node24-darwin-arm64.zip': '8c36d4bf6c481288f5fa2b78a0db56728617ac1b7491f8d069f4482b6d228905',
  'node26-linux-x64.tgz': 'ef466709984e7657bed5307996b9325f5b35412849684e0f460f2265bbe0a86e',
  'node26-linux-arm64.tgz': 'cd8cc38f15316f1d106df6201379f74f727a5c2d7e1181e42601a472deb478fb',
  'node26-win32-x64.zip': '13f3c68aed650a7bf1266791cb0dd2e37dd7642ae4350c2540452a85a6953de8',
  'node26-darwin-arm64.zip': '0e4005575d6d8cf5066c37b5a5fa52dbe684d9749d04d011049a54a35b606f4d'
}

export function paquete ({ node = process.versions.node, sistema = process.platform, equipo = process.arch } = {}) {
  const clave = `node${node.split('.')[0]}-${sistema}-${equipo}.${sistema === 'linux' ? 'tgz' : 'zip'}`
  if (!HUELLAS[clave]) throw new Error(`Juice Shop ${VERSION} no tiene un paquete para Node ${node} en ${sistema} ${equipo}. Usá Node 22, 24 o 26, o abrí el laboratorio con Docker.`)
  const nombre = `juice-shop-${VERSION}_${clave.replaceAll('-', '_')}`
  return { nombre, huella: HUELLAS[clave], direccion: `https://github.com/juice-shop/juice-shop/releases/download/v${VERSION}/${nombre}` }
}

export async function huellaDe (archivo) {
  const cuenta = createHash('sha256')
  await pipeline(createReadStream(archivo), cuenta)
  return cuenta.digest('hex')
}

const responde = async direccion => { try { return (await (await fetch(`${direccion}/rest/admin/application-version`, { signal: AbortSignal.timeout(2000) })).json()).version } catch { return undefined } }

/** El tar de Windows no puede con dos nombres de archivo de este paquete. .NET sí, y viene con el sistema. */
export function descomprimir (archivo, destino) {
  if (process.platform !== 'win32') return spawnSync(process.platform === 'darwin' ? '/usr/bin/tar' : 'tar', ['-xf', archivo, '-C', destino])
  const raiz = process.env.SystemRoot ?? 'C:\\Windows'
  // Las rutas van por variables de entorno, así un nombre de carpeta raro no se lee como parte de la orden.
  return spawnSync(join(raiz, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe'), ['-NoProfile', '-NonInteractive', '-Command',
    "$ErrorActionPreference = 'Stop'; Add-Type -AssemblyName System.IO.Compression.FileSystem; [IO.Compression.ZipFile]::ExtractToDirectory($env:LAB_ZIP, $env:LAB_DESTINO)"],
  { env: { SystemRoot: raiz, PATH: process.env.PATH ?? process.env.Path, TEMP: process.env.TEMP, LAB_ZIP: archivo, LAB_DESTINO: destino }, windowsHide: true })
}

async function preparar (carpeta) {
  const destino = join(carpeta, `juice-shop_${VERSION}`)
  if (existsSync(destino)) return destino
  const { nombre, huella, direccion } = paquete()
  mkdirSync(carpeta, { recursive: true })
  const bajado = join(carpeta, nombre)
  if (!existsSync(bajado) || await huellaDe(bajado) !== huella) {
    console.log(`\nFalta bajar OWASP Juice Shop ${VERSION}, la tienda de práctica.\n\n  Origen   ${direccion}\n  Tamaño   entre 60 y 80 MB. Descomprimida ocupa unos 250 MB.\n  Destino  ${carpeta}\n`)
    if (!process.argv.includes('--si')) {
      if (!process.stdin.isTTY) throw new Error('No puedo preguntarte desde acá. Si estás de acuerdo, agregá --si.')
      const consola = createInterface({ input: process.stdin, output: process.stdout })
      const contesta = await consola.question('¿La bajo? [s/N] '); consola.close()
      if (!/^s(í|i)?$/i.test(contesta.trim())) throw new Error('No bajé nada.')
    }
    const respuesta = await fetch(direccion)
    if (!respuesta.ok) throw new Error(`GitHub contestó ${respuesta.status}. Probá de nuevo más tarde.`)
    await pipeline(Readable.fromWeb(respuesta.body), createWriteStream(`${bajado}.parte`))
    const real = await huellaDe(`${bajado}.parte`)
    if (real !== huella) { rmSync(`${bajado}.parte`); throw new Error(`La huella no coincide, así que borré la descarga y no ejecuté nada.\n  Esperada ${huella}\n  Recibida ${real}`) }
    renameSync(`${bajado}.parte`, bajado)
    console.log('Huella verificada.')
  }
  console.log('Descomprimiendo…')
  const armando = join(carpeta, 'armando')
  rmSync(armando, { recursive: true, force: true }); mkdirSync(armando)
  const hecho = descomprimir(bajado, armando)
  if (hecho.status !== 0) throw new Error(`No se pudo descomprimir.\n${hecho.stderr?.toString().trim().slice(0, 600) || hecho.error?.message || ''}`)
  renameSync(join(armando, `juice-shop_${VERSION}`), destino)
  rmSync(armando, { recursive: true, force: true }); rmSync(bajado)
  return destino
}

async function abrirTienda (carpeta, puerto) {
  const destino = await preparar(carpeta)
  const casa = join(carpeta, 'casa'); mkdirSync(casa, { recursive: true })
  // La tienda recibe solo lo indispensable: ni tus claves ni tu carpeta personal quedan en sus variables.
  const minimo = Object.fromEntries(['PATH', 'Path', 'SystemRoot', 'windir', 'ComSpec', 'LANG'].filter(v => process.env[v]).map(v => [v, process.env[v]]))
  const tienda = spawn(process.execPath, ['--import', new URL('./solo-local.mjs', import.meta.url).href, 'build/app.js'], {
    cwd: destino, env: { ...minimo, HOME: casa, USERPROFILE: casa, TEMP: casa, TMP: casa, TMPDIR: casa, PORT: String(puerto) }, stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true
  })
  let errores = ''
  tienda.stderr.on('data', parte => { errores = (errores + parte).slice(-2000) })
  const direccion = `http://127.0.0.1:${puerto}`
  for (let intento = 0; intento < 240; intento++) {
    if (tienda.exitCode !== null) throw new Error(`Juice Shop se cerró al abrir.\n${errores}`)
    if (await responde(direccion)) return tienda
    await new Promise(resolve => setTimeout(resolve, 500))
  }
  tienda.kill(); throw new Error('Juice Shop tardó más de dos minutos en abrir.')
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const puertoTienda = Number(process.env.PUERTO_TIENDA ?? 3000); const puerto = Number(process.env.PUERTO_PANEL ?? 4000)
  const tienda = `http://127.0.0.1:${puertoTienda}`
  let proceso; let cerrando = false
  const cerrar = codigo => { if (cerrando) return; cerrando = true; proceso?.kill(); process.exit(codigo) }
  process.on('SIGINT', () => cerrar(0)); process.on('SIGTERM', () => cerrar(0)); process.on('SIGHUP', () => cerrar(0))
  try {
    const version = await responde(tienda)
    if (version) console.log(`Ya hay una Juice Shop ${version} abierta en ${tienda}. Uso esa.`)
    else { proceso = await abrirTienda(join(RAIZ, '.tienda'), puertoTienda); proceso.on('exit', () => { if (!cerrando) { console.error('Juice Shop se cerró.'); cerrar(1) } }) }
    await abrirPanel({ puerto, tienda })
    console.log(`\n  Panel    http://127.0.0.1:${puerto}\n  Tienda   ${tienda}\n\n  Dejá esta ventana abierta. Para cerrar todo, apretá Ctrl+C.\n`)
    if (process.argv.includes('--abrir')) {
      const [programa, ...resto] = process.platform === 'win32' ? ['explorer.exe'] : process.platform === 'darwin' ? ['open'] : ['xdg-open']
      spawn(programa, [...resto, `http://127.0.0.1:${puerto}`], { stdio: 'ignore', detached: true }).on('error', () => {}).unref()
    }
  } catch (error) {
    console.error(`\n${error.code === 'EADDRINUSE' ? `El puerto ${puerto} está ocupado. Elegí otro con la variable PUERTO_PANEL.` : error.message}\n`)
    cerrar(1)
  }
}

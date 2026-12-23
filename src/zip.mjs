// Descomprime un ZIP con Node solo. El descompresor de Windows PowerShell no acepta rutas de más de
// 260 letras, y la tienda trae archivos que las pasan apenas la carpeta del laboratorio es un poco larga.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve, sep } from 'node:path'
import { crc32, inflateRawSync } from 'node:zlib'

const FIN = 0x06054b50; const FICHA = 0x02014b50; const LOCAL = 0x04034b50

export function descomprimirZip (archivo, destino) {
  const zip = readFileSync(archivo)
  // El índice está al final. Antes puede haber un comentario de hasta 65535 bytes.
  let fin = zip.length - 22
  while (fin >= 0 && fin >= zip.length - 22 - 0xffff && zip.readUInt32LE(fin) !== FIN) fin--
  if (fin < 0 || zip.readUInt32LE(fin) !== FIN) throw new Error('El archivo no es un ZIP o está cortado.')
  const cantidad = zip.readUInt16LE(fin + 10); let ficha = zip.readUInt32LE(fin + 16)
  if (cantidad === 0xffff || ficha === 0xffffffff) throw new Error('El ZIP es más grande de lo que sé leer.')

  const base = resolve(destino); const carpetas = new Set()
  const crear = carpeta => { if (!carpetas.has(carpeta)) { mkdirSync(carpeta, { recursive: true }); carpetas.add(carpeta) } }
  let escritos = 0
  for (let i = 0; i < cantidad; i++) {
    if (zip.readUInt32LE(ficha) !== FICHA) throw new Error('El índice del ZIP está dañado.')
    const metodo = zip.readUInt16LE(ficha + 10); const suma = zip.readUInt32LE(ficha + 16)
    const ocupa = zip.readUInt32LE(ficha + 20); const mide = zip.readUInt32LE(ficha + 24)
    const largo = zip.readUInt16LE(ficha + 28); const extra = zip.readUInt16LE(ficha + 30); const comentario = zip.readUInt16LE(ficha + 32)
    const tipo = zip.readUInt32LE(ficha + 38) >>> 28; const inicio = zip.readUInt32LE(ficha + 42)
    const nombre = zip.toString('utf8', ficha + 46, ficha + 46 + largo)
    ficha += 46 + largo + extra + comentario

    const ruta = resolve(base, nombre)
    if (ruta !== base && !ruta.startsWith(base + sep)) throw new Error(`El ZIP quiere escribir afuera de su carpeta: ${nombre}`)
    if (tipo === 0xa) throw new Error(`El ZIP trae un enlace y no lo voy a crear: ${nombre}`)
    if (/[\\/]$/.test(nombre)) { crear(ruta); continue }

    if (zip.readUInt32LE(inicio) !== LOCAL) throw new Error(`El ZIP está dañado en ${nombre}`)
    const desde = inicio + 30 + zip.readUInt16LE(inicio + 26) + zip.readUInt16LE(inicio + 28)
    const crudo = zip.subarray(desde, desde + ocupa)
    if (metodo !== 0 && metodo !== 8) throw new Error(`No sé descomprimir ${nombre}`)
    const datos = metodo === 8 ? inflateRawSync(crudo, { maxOutputLength: Math.max(mide, 1) }) : crudo
    if (datos.length !== mide || crc32(datos) !== suma) throw new Error(`${nombre} llegó dañado.`)
    crear(dirname(ruta))
    writeFileSync(ruta, datos); escritos++
  }
  return escritos
}

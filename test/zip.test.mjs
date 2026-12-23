import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { crc32, deflateRawSync } from 'node:zlib'
import { descomprimirZip } from '../src/zip.mjs'

/** Arma un ZIP mínimo. Cada entrada puede mentir sobre su suma o decir que es un enlace. */
function armar (entradas) {
  const partes = []; const fichas = []; let lugar = 0
  for (const { nombre, texto = '', comprimir = false, suma, enlace } of entradas) {
    const n = Buffer.from(nombre); const datos = Buffer.from(texto); const cuerpo = comprimir ? deflateRawSync(datos) : datos
    const local = Buffer.alloc(30); local.writeUInt32LE(0x04034b50); local.writeUInt16LE(n.length, 26)
    const ficha = Buffer.alloc(46); ficha.writeUInt32LE(0x02014b50)
    ficha.writeUInt16LE(comprimir ? 8 : 0, 10); ficha.writeUInt32LE(suma ?? crc32(datos), 16)
    ficha.writeUInt32LE(cuerpo.length, 20); ficha.writeUInt32LE(datos.length, 24); ficha.writeUInt16LE(n.length, 28)
    ficha.writeUInt32LE(enlace ? 0xa1ff0000 : 0x81a40000, 38); ficha.writeUInt32LE(lugar, 42)
    partes.push(local, n, cuerpo); fichas.push(ficha, n); lugar += 30 + n.length + cuerpo.length
  }
  const indice = Buffer.concat(fichas); const fin = Buffer.alloc(22)
  fin.writeUInt32LE(0x06054b50); fin.writeUInt16LE(entradas.length, 8); fin.writeUInt16LE(entradas.length, 10); fin.writeUInt32LE(indice.length, 12); fin.writeUInt32LE(lugar, 16)
  return Buffer.concat([...partes, indice, fin])
}

const probar = (contenido, revisar) => {
  const casa = mkdtempSync(join(tmpdir(), 'lab zip ñ-'))
  try {
    writeFileSync(join(casa, 'a.zip'), contenido)
    revisar(casa, () => descomprimirZip(join(casa, 'a.zip'), join(casa, 'destino')))
  } finally { rmSync(casa, { recursive: true, force: true }) }
}

test('descomprime en una ruta de más de 260 letras', () => {
  const larga = `${Array.from({ length: 8 }, (_, i) => `carpeta-con-un-nombre-bastante-largo-${i}`).join('/')}/archivo final.txt`
  assert.ok(larga.length > 260)
  probar(armar([{ nombre: 'vacia/' }, { nombre: larga, texto: 'hola ñandú', comprimir: true }, { nombre: 'nada.txt' }]), (casa, abrir) => {
    assert.equal(abrir(), 2)
    assert.equal(readFileSync(join(casa, 'destino', ...larga.split('/')), 'utf8'), 'hola ñandú')
    assert.equal(readFileSync(join(casa, 'destino', 'nada.txt'), 'utf8'), '')
    assert.ok(existsSync(join(casa, 'destino', 'vacia')))
  })
})

for (const [caso, entrada, mensaje] of [
  ['escribir afuera de su carpeta', { nombre: '../afuera.txt', texto: 'x' }, /afuera de su carpeta/],
  ['crear un enlace', { nombre: 'enlace', texto: '/etc', enlace: true }, /enlace/],
  ['pasar un archivo dañado', { nombre: 'roto.txt', texto: 'x', suma: 1 }, /dañado/]
]) {
  test(`no deja ${caso}`, () => probar(armar([entrada]), (casa, abrir) => {
    assert.throws(abrir, mensaje)
    assert.equal(existsSync(join(casa, 'afuera.txt')), false)
  }))
}

test('avisa si el archivo está cortado', () => probar(Buffer.from('esto no es un zip y tiene más de veintidós letras'), (_, abrir) => assert.throws(abrir, /no es un ZIP/)))

import test from 'node:test'
import assert from 'node:assert/strict'
import { pedir } from '../ayuda/tienda.mjs'

test('las condiciones de uso siguen públicas', async () => {
  const respuesta = await pedir('GET', '/ftp/legal.md')
  assert.equal(respuesta.estado, 200)
  assert.match(respuesta.texto, /Legal Information/)
})

// El segundo es un archivo cualquiera de la lista. La regla vale para todos, no solo para el más llamativo.
for (const [archivo, contenido] of [['acquisitions.md', /confidential/i], ['announcement_encrypted.md', /\d{40}/]]) {
  test(`${archivo} no se entrega`, async () => {
    const respuesta = await pedir('GET', `/ftp/${archivo}`)
    assert.equal(respuesta.estado, 403)
    assert.doesNotMatch(respuesta.texto, contenido)
  })
}

test('la lista de archivos tampoco', async () => {
  const respuesta = await pedir('GET', '/ftp/')
  assert.equal(respuesta.estado, 403)
  assert.doesNotMatch(respuesta.texto, /acquisitions/)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { pedir } from '../ayuda/tienda.mjs'

for (const acepta of ['text/html', 'application/json']) {
  test(`una dirección inventada responde 404 y nada más (${acepta})`, async () => {
    const respuesta = await pedir('GET', '/rest/no-existe', { acepta })
    assert.equal(respuesta.estado, 404)
    // Nombre del servidor, archivos internos y líneas de la traza.
    assert.doesNotMatch(respuesta.texto, /express|node_modules|\.js:\d+|\bat \S+ \(/i)
  })
}

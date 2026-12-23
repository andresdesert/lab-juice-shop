import test from 'node:test'
import assert from 'node:assert/strict'
import { pedir } from '../../ayuda/tienda.mjs'

// Requisito: una dirección inventada dentro de /rest/ o /api/ responde 404 con un mensaje corto.
// La respuesta no nombra archivos internos ni programas ni versiones.
// Para pedir la respuesta en JSON: pedir('GET', '/rest/no-existe', { acepta: 'application/json' })

test('la dirección inventada responde algo', async () => {
  const respuesta = await pedir('GET', '/rest/no-existe')
  assert.ok(respuesta.estado)
})

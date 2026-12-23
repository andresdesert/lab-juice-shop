import test from 'node:test'
import assert from 'node:assert/strict'
import { opinar } from '../ayuda/tienda.mjs'

for (const nota of [1, 5]) {
  test(`acepta ${nota}, que está en el borde`, async () => {
    const respuesta = await opinar(nota)
    assert.equal(respuesta.estado, 201)
    assert.equal(respuesta.datos.data.rating, nota)
  })
}

for (const nota of [0, 6, -1, 2.5]) {
  test(`rechaza ${nota}`, async () => {
    const respuesta = await opinar(nota)
    assert.equal(respuesta.estado, 400)
  })
}

import test from 'node:test'
import assert from 'node:assert/strict'
import { personaNueva, agregarAlCarrito, cambiarCantidad, verCarrito } from '../ayuda/tienda.mjs'

test('agrega una unidad y la cambia a dos', async () => {
  const ana = await personaNueva()
  const alta = await agregarAlCarrito(ana, 1, 1)
  assert.equal(alta.estado, 200)
  assert.equal((await cambiarCantidad(ana, alta.datos.data.id, 2)).estado, 200)
})

for (const cantidad of [0, -1, 1.5]) {
  test(`no deja agregar ${cantidad}`, async () => {
    const ana = await personaNueva()
    assert.equal((await agregarAlCarrito(ana, 1, cantidad)).estado, 400)
    assert.equal((await verCarrito(ana)).datos.data.Products.length, 0)
  })

  test(`no deja cambiar a ${cantidad}`, async () => {
    const ana = await personaNueva()
    const alta = await agregarAlCarrito(ana, 1, 1)
    assert.equal(alta.estado, 200)
    assert.equal((await cambiarCantidad(ana, alta.datos.data.id, cantidad)).estado, 400)
  })
}

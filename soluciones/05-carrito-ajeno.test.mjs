import test from 'node:test'
import assert from 'node:assert/strict'
import { personaNueva, agregarAlCarrito, verCarrito } from '../ayuda/tienda.mjs'

test('Ana ve lo que puso en su carrito', async () => {
  const ana = await personaNueva()
  await agregarAlCarrito(ana, 1, 1)
  const respuesta = await verCarrito(ana)
  assert.equal(respuesta.estado, 200)
  assert.equal(respuesta.datos.data.Products.length, 1)
})

test('Ana no ve el carrito de Beto', async () => {
  const ana = await personaNueva()
  const beto = await personaNueva()
  await agregarAlCarrito(beto, 1, 1)
  const respuesta = await verCarrito(ana, beto.carrito)
  assert.equal(respuesta.estado, 403)
  // El número solo no alcanza: los datos podrían venir igual en la respuesta.
  assert.equal(respuesta.datos?.data, undefined)
})

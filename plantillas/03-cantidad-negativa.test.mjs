import test from 'node:test'
import assert from 'node:assert/strict'
import { personaNueva, agregarAlCarrito, cambiarCantidad } from '../../ayuda/tienda.mjs'

// Requisito: la cantidad de un producto es un entero desde 1. Otra cosa se rechaza con 400.
// Vale al agregar el producto y también al cambiar la cantidad después.

test('agrega una unidad', async () => {
  const ana = await personaNueva()
  const respuesta = await agregarAlCarrito(ana, 1, 1)
  assert.equal(respuesta.estado, 200)
  // El número de renglón sirve para cambiar la cantidad: cambiarCantidad(ana, renglon, 2)
  const renglon = respuesta.datos.data.id
  assert.ok(renglon)
})

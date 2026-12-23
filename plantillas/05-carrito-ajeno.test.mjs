import test from 'node:test'
import assert from 'node:assert/strict'
import { personaNueva, agregarAlCarrito, verCarrito } from '../../ayuda/tienda.mjs'

// Requisito: cada persona ve su carrito. Si pide el de otra, recibe 403 y ningún dato.
// agregarAlCarrito(beto, 1, 1) recibe persona, número de producto y cantidad.
// verCarrito(ana) muestra el suyo. verCarrito(ana, beto.carrito) pide el de Beto.

test('Ana ve su carrito', async () => {
  const ana = await personaNueva()
  const respuesta = await verCarrito(ana)
  assert.equal(respuesta.estado, 200)
})

// Necesitás dos personas. ¿Qué mirás de la respuesta?

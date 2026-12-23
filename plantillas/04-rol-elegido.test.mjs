import test from 'node:test'
import assert from 'node:assert/strict'
import { personaNueva } from '../../ayuda/tienda.mjs'

// Requisito: toda cuenta nueva queda como «customer», aunque el pedido traiga otro rol.
// personaNueva() crea la cuenta, inicia sesión y devuelve el rol con el que quedó de verdad.

test('una cuenta común queda como customer', async () => {
  const ana = await personaNueva()
  assert.equal(ana.rol, 'customer')
})

// ¿Qué campo de más podría mandar alguien al registrarse?

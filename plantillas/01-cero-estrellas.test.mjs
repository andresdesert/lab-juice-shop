import test from 'node:test'
import assert from 'node:assert/strict'
import { opinar } from '../../ayuda/tienda.mjs'

// Requisito: la nota es un número entero de 1 a 5. Cualquier otra se rechaza con 400.
// Esta prueba pasa en verde, pero no cuida el requisito. Juzgala así como está y mirá qué dice.

test('acepta una nota común', async () => {
  const respuesta = await opinar(4)
  assert.equal(respuesta.estado, 201)
})

// Ahora escribí las que faltan. ¿Qué notas están justo en el borde de lo permitido?

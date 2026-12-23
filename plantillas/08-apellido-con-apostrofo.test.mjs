import test from 'node:test'
import assert from 'node:assert/strict'
import { correoNuevo, registrar, entrar } from '../../ayuda/tienda.mjs'

// Requisito: un correo con apóstrofo funciona como cualquier otro.
// Con la clave correcta entra (200). Con otra clave responde 401. Nunca da error 500.

test('una persona sin apóstrofo entra', async () => {
  const correo = correoNuevo('perez')
  await registrar({ email: correo })
  const respuesta = await entrar(correo)
  assert.equal(respuesta.estado, 200)
})

// Probá con correoNuevo("o'brien"). ¿Y si el apellido tiene dos apóstrofos?

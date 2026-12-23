import test from 'node:test'
import assert from 'node:assert/strict'
import { registrar } from '../../ayuda/tienda.mjs'

// Requisito: si las dos claves no están o no son iguales, la cuenta no se crea y la respuesta es 400.
// registrar() crea una cuenta válida. Podés cambiar un campo: registrar({ passwordRepeat: 'otra' })

test('crea la cuenta cuando las claves son iguales', async () => {
  const respuesta = await registrar()
  assert.equal(respuesta.estado, 201)
})

// ¿Qué pasa si son distintas? ¿Y si se parecen mucho?

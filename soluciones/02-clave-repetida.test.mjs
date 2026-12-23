import test from 'node:test'
import assert from 'node:assert/strict'
import { CLAVE, registrar, entrar, correoNuevo } from '../ayuda/tienda.mjs'

test('crea la cuenta cuando las claves son iguales', async () => {
  assert.equal((await registrar()).estado, 201)
})

// Misma cantidad de letras, y la misma palabra con otra mayúscula: dos comparaciones flojas las dejarían pasar.
const DISTINTAS = { 'cambia la última letra': CLAVE.slice(0, -1) + '_', 'cambia la mayúscula': CLAVE.toLowerCase(), 'es más corta': 'corta', 'está vacía': '' }
for (const [caso, otra] of Object.entries(DISTINTAS)) {
  test(`rechaza cuando la segunda clave ${caso}`, async () => {
    const correo = correoNuevo()
    const respuesta = await registrar({ email: correo, passwordRepeat: otra })
    assert.equal(respuesta.estado, 400)
    assert.equal((await entrar(correo)).estado, 401, 'la cuenta no tiene que existir')
  })
}

import test from 'node:test'
import assert from 'node:assert/strict'
import { registrar, entrar, correoNuevo } from '../ayuda/tienda.mjs'

test('crea la cuenta cuando las claves son iguales', async () => {
  assert.equal((await registrar()).estado, 201)
})

// Misma cantidad de letras, y la misma palabra con otra mayúscula: dos comparaciones flojas las dejarían pasar.
for (const otra of ['Limonada-2027', 'limonada-2026', 'corta', '']) {
  test(`rechaza cuando la segunda clave es «${otra}»`, async () => {
    const correo = correoNuevo()
    const respuesta = await registrar({ email: correo, passwordRepeat: otra })
    assert.equal(respuesta.estado, 400)
    assert.equal((await entrar(correo)).estado, 401, 'la cuenta no tiene que existir')
  })
}

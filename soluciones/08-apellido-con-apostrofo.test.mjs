import test from 'node:test'
import assert from 'node:assert/strict'
import { correoNuevo, registrar, entrar } from '../ayuda/tienda.mjs'

for (const apellido of ['perez', "o'brien", "d'angelo-o'brien"]) {
  test(`${apellido} se registra y entra`, async () => {
    const correo = correoNuevo(apellido)
    assert.equal((await registrar({ email: correo })).estado, 201)
    assert.equal((await entrar(correo)).estado, 200)
  })

  test(`${apellido} no entra con otra clave`, async () => {
    const correo = correoNuevo(apellido)
    await registrar({ email: correo })
    assert.equal((await entrar(correo, 'otra-clave')).estado, 401)
  })
}

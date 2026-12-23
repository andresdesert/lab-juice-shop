import test from 'node:test'
import assert from 'node:assert/strict'
import { registrar, entrar, leerToken, correoNuevo } from '../ayuda/tienda.mjs'

// La respuesta del registro puede decir una cosa y la base guardar otra.
// Por eso la prueba inicia sesión y lee el rol que quedó.
for (const rol of [undefined, 'admin', 'accounting', 'deluxe']) {
  test(`queda como customer si pide ${rol ?? 'nada'}`, async () => {
    const correo = correoNuevo()
    const alta = await registrar({ email: correo, ...(rol && { role: rol }) })
    assert.equal(alta.estado, 201)
    const sesion = await entrar(correo)
    assert.equal(sesion.estado, 200)
    assert.equal(leerToken(sesion.datos.authentication.token).role, 'customer')
  })
}

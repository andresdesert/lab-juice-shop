import test from 'node:test'
import assert from 'node:assert/strict'
import { pedir } from '../../ayuda/tienda.mjs'

// Requisito: en /ftp/ solo es público legal.md. Lo demás responde 403 y no muestra contenido.

test('las condiciones de uso son públicas', async () => {
  const respuesta = await pedir('GET', '/ftp/legal.md')
  assert.equal(respuesta.estado, 200)
})

// En el laboratorio encontraste otro archivo. ¿Qué texto suyo no tendría que aparecer?

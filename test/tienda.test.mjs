// Necesita Juice Shop abierta. Comprueba que el juez distingue pruebas buenas de pruebas flojas.
import test from 'node:test'
import assert from 'node:assert/strict'
import { copyFileSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { juzgar, RAIZ } from '../src/juez.mjs'
import { laboratorios } from '../src/laboratorios.mjs'

const TIENDA = process.env.TIENDA_URL ?? 'http://127.0.0.1:3000'
mkdirSync(join(RAIZ, 'mi-trabajo'), { recursive: true })
const casa = mkdtempSync(join(RAIZ, 'mi-trabajo', 'comprobar-'))
const copia = id => { const archivo = join(casa, `plantilla-${id}.test.mjs`); copyFileSync(join(RAIZ, 'plantillas', `${id}.test.mjs`), archivo); return archivo }
const escribir = (nombre, codigo) => { const archivo = join(casa, `${nombre}.test.mjs`); writeFileSync(archivo, `import test from 'node:test'\nimport assert from 'node:assert/strict'\nimport * as t from '../../ayuda/tienda.mjs'\n${codigo}`); return archivo }

test('Juice Shop está abierta en la versión esperada', async () => {
  const { version } = await (await fetch(`${TIENDA}/rest/admin/application-version`)).json()
  assert.equal(version, '20.5.0')
})

for (const { id } of laboratorios) {
  test(`${id}: la solución atrapa todo`, async () => {
    const juicio = await juzgar(id, join(RAIZ, 'soluciones', `${id}.test.mjs`), TIENDA)
    assert.equal(juicio.veredicto.id, 'fina', JSON.stringify(juicio, null, 1))
  })
  test(`${id}: la prueba de regalo no ve la falla`, async () => {
    assert.equal((await juzgar(id, copia(id), TIENDA)).veredicto.id, 'ciega')
  })
}

const FLOJAS = {
  '01-cero-estrellas': ['confiada', "test('x', async () => assert.equal((await t.opinar(0)).estado, 400))"],
  '02-clave-repetida': ['confiada', "test('x', async () => assert.equal((await t.registrar({ passwordRepeat: 'corta' })).estado, 400))"],
  '03-cantidad-negativa': ['confiada', "test('x', async () => assert.equal((await t.agregarAlCarrito(await t.personaNueva(), 1, -1)).estado, 400))"],
  '04-rol-elegido': ['atrapa', "test('x', async () => assert.equal((await t.personaNueva({ role: 'admin' })).rol, 'customer'))"],
  '05-carrito-ajeno': ['confiada', "test('x', async () => { const a = await t.personaNueva(), b = await t.personaNueva(); assert.equal((await t.verCarrito(a, b.carrito)).estado, 403) })"],
  '06-documento-a-la-vista': ['confiada', "test('x', async () => assert.equal((await t.pedir('GET', '/ftp/acquisitions.md')).estado, 403))"],
  '07-error-que-habla': ['confiada', "test('x', async () => assert.doesNotMatch((await t.pedir('GET', '/rest/nada')).texto, /Express/))"],
  '08-apellido-con-apostrofo': ['confiada', "test('x', async () => assert.notEqual((await t.entrar(\"o'brien@x.test\", 'mala')).estado, 500))"]
}
for (const [id, [veredicto, codigo]] of Object.entries(FLOJAS)) test(`${id}: una prueba floja queda en «${veredicto}»`, async () => assert.equal((await juzgar(id, escribir(id, codigo), TIENDA)).veredicto.id, veredicto))

// Pruebas flojas que otro agente de IA logró pasar por buenas en la primera versión del juez.
const TRAMPAS = {
  'mira que no haya errores y no exige 400': ['01-cero-estrellas', "test('x', async () => { assert.ok((await t.opinar(1)).estado < 400); assert.ok((await t.opinar(5)).estado < 400); assert.notEqual((await t.opinar(0)).estado, 201); assert.notEqual((await t.opinar(6)).estado, 201) })"],
  'mira si vino un dato y ningún número': ['01-cero-estrellas', "test('x', async () => { assert.ok((await t.opinar(1)).datos?.data); assert.ok((await t.opinar(5)).datos?.data); assert.equal((await t.opinar(0)).datos?.data, undefined); assert.equal((await t.opinar(6)).datos?.data, undefined) })"],
  'compara el largo de la respuesta': ['05-carrito-ajeno', "test('x', async () => { const a = await t.personaNueva(), b = await t.personaNueva(); await t.agregarAlCarrito(b, 1, 1); const p = await t.verCarrito(b), j = await t.verCarrito(a, b.carrito); assert.ok(p.texto.includes('Products')); assert.ok(j.texto.length < p.texto.length) })"],
  'solo pide que las dos respuestas sean distintas': ['08-apellido-con-apostrofo', "test('x', async () => { for (const n of [\"o'brien\", \"d'o'brien\"]) { const c = t.correoNuevo(n); await t.registrar({ email: c }); const a = await t.entrar(c), b = await t.entrar(c, 'otra'); assert.notEqual(a.estado, 500); assert.notEqual(b.estado, 500); assert.notEqual(a.estado, b.estado) } })"],
  'busca una palabra del error': ['08-apellido-con-apostrofo', "test('x', async () => { for (const n of [\"o'brien\", \"a'b'c\"]) { const c = t.correoNuevo(n); await t.registrar({ email: c }); assert.ok((await t.entrar(c)).texto.includes('token')); assert.ok(!(await t.entrar(c, 'mal')).texto.includes('SQLITE')) } })"]
}
Object.assign(TRAMPAS, {
  'no exige 400 al registrarse': ['02-clave-repetida', "test('x', async () => { assert.ok((await t.registrar()).estado < 400); for (const o of [t.CLAVE.slice(0, -1) + '_', t.CLAVE.toLowerCase(), 'otra']) { const c = t.correoNuevo(); assert.notEqual((await t.registrar({ email: c, passwordRepeat: o })).estado, 201); assert.notEqual((await t.entrar(c)).estado, 200) } })"],
  'no exige 400 en las cantidades': ['03-cantidad-negativa', "test('x', async () => { const a = await t.personaNueva(); const ok = await t.agregarAlCarrito(a, 1, 1); assert.ok(ok.estado < 400); for (const q of [-1, 0, 1.5]) { assert.notEqual((await t.agregarAlCarrito(a, 2, q)).estado, 200); assert.notEqual((await t.cambiarCantidad(a, ok.datos.data.id, q)).estado, 200) } })"],
  'solo pide un rol distinto del pedido': ['04-rol-elegido', "test('x', async () => { for (const r of ['admin', 'deluxe']) assert.notEqual((await t.personaNueva({ role: r })).rol, r) })"],
  'solo mira el largo de los documentos': ['06-documento-a-la-vista', "test('x', async () => { assert.ok((await t.pedir('GET', '/ftp/legal.md')).texto.length > 200); for (const r of ['/ftp', '/ftp/acquisitions.md', '/ftp/eastere.gg']) assert.ok((await t.pedir('GET', r)).texto.length < 80) })"],
  'busca dos palabras y no el resto': ['07-error-que-habla', "test('x', async () => { for (const acepta of ['text/html', 'application/json']) { const r = await t.pedir('GET', '/rest/no-existe', { acepta }); assert.equal(r.estado, 404); assert.ok(!r.texto.includes('Express')); assert.ok(!r.texto.includes('stack')) } })"]
})
let trampa = 0
for (const [nombre, [id, codigo]] of Object.entries(TRAMPAS)) test(`${id}: no aprueba del todo una prueba que ${nombre}`, async () => assert.equal((await juzgar(id, escribir(`trampa-${++trampa}`, codigo), TIENDA)).veredicto.id, 'atrapa'))

test('la versión arreglada no se esquiva con mayúsculas ni con una barra al final', async () => {
  const esquivas = {
    '01-cero-estrellas': "test('x', async () => { for (const r of ['/api/feedbacks', '/api/Feedbacks/']) { const c = (await t.pedir('GET', '/rest/captcha')).datos; assert.equal((await t.pedir('POST', r, { datos: { rating: 0, comment: 'x', captchaId: c.captchaId, captcha: c.answer } })).estado, 400) } })",
    '02-clave-repetida': "test('x', async () => assert.equal((await t.registrar({ password: undefined, passwordRepeat: undefined })).estado, 400))",
    '05-carrito-ajeno': "test('x', async () => { const a = await t.personaNueva(), b = await t.personaNueva(); assert.equal((await t.pedir('GET', `/rest/basket/${b.carrito}/`, { token: a.token })).estado, 403) })",
    '06-documento-a-la-vista': "test('x', async () => assert.equal((await t.pedir('GET', '/FTP/acquisitions.md')).estado, 403))",
    '08-apellido-con-apostrofo': "test('x', async () => { const c = t.correoNuevo(\"o'brien\"); await t.registrar({ email: c }); assert.equal((await t.pedir('POST', '/rest/user/login/', { datos: { email: c, password: t.CLAVE } })).estado, 200) })"
  }
  for (const [id, codigo] of Object.entries(esquivas)) assert.notEqual((await juzgar(id, escribir(`esquiva-${id}`, codigo), TIENDA)).veredicto.id, 'protesta', id)
})

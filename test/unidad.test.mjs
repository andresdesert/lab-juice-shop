// No necesita la tienda abierta.
import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createServer, request } from 'node:http'
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { correr, dictar, RAIZ } from '../src/juez.mjs'
import { guias, laboratorios, leerPagina, titulo } from '../src/laboratorios.mjs'
import { huellaDe, HUELLAS, paquete } from '../src/portatil.mjs'
import { crearPanel } from '../src/servidor.mjs'
import { versiones } from '../src/versiones.mjs'
import { aHtml } from '../panel/texto.js'

const carpeta = () => mkdtempSync(join(tmpdir(), 'lab-'))
const paso = { pasa: true, pruebas: 1 }; const fallo = { pasa: false, pruebas: 1, porComprobacion: true }; const choque = { pasa: false, pruebas: 1, porComprobacion: false }
const bueno = { arreglada: paso, otraVez: paso, falla: fallo, demas: fallo }

for (const [veredicto, cambios] of [
  ['fina', { finas: [fallo, fallo] }],
  ['atrapa', { finas: [fallo, paso] }],
  ['atrapa', { finas: [fallo, choque] }],
  ['ciega', { falla: paso }],
  ['confiada', { demas: paso }],
  ['protesta', { arreglada: fallo, otraVez: fallo }],
  ['inestable', { otraVez: fallo }],
  ['choca', { falla: choque }],
  ['choca', { demas: choque }],
  ['vacia', { arreglada: { pasa: true, pruebas: 0 } }],
  ['no-corre', { arreglada: { pasa: false, pruebas: 0 } }]
]) test(`el juez dicta «${veredicto}» con ${JSON.stringify(cambios)}`, () => assert.equal(dictar({ ...bueno, ...cambios }).id, veredicto))

test('distingue comparar mal de romperse, y no cuenta un archivo vacío', async () => {
  const casa = carpeta()
  const probar = async (nombre, codigo) => { const archivo = join(casa, `${nombre}.test.mjs`); writeFileSync(archivo, `import test from 'node:test'\nimport assert from 'node:assert/strict'\n${codigo}`); return correr(archivo, 'http://127.0.0.1:1', { limite: 4000 }) }
  const compara = await probar('compara', "test('x', () => assert.equal(1, 2))")
  assert.deepEqual([compara.pasa, compara.pruebas, compara.porComprobacion], [false, 1, true])
  const rompe = await probar('rompe', "test('x', () => { null.y })")
  assert.deepEqual([rompe.pasa, rompe.porComprobacion], [false, false])
  assert.equal((await probar('vacio', '')).pruebas, 0)
  assert.equal((await probar('salteada', "test.skip('x', () => {})")).pruebas, 0)
  const sintaxis = await probar('sintaxis', 'test(')
  assert.deepEqual([sintaxis.pasa, sintaxis.pruebas], [false, 0]); assert.match(sintaxis.falla.error, /SyntaxError|Unexpected/)
  const colgada = await probar('colgada', "test('x', async () => { setInterval(() => {}, 1000); await new Promise(() => {}) })")
  assert.deepEqual([colgada.pasa, colgada.vencido], [false, true])
})

test('cada laboratorio está completo', () => {
  for (const carpeta of ['laboratorios', 'plantillas', 'soluciones']) assert.deepEqual(readdirSync(join(RAIZ, carpeta)).map(n => n.split('.')[0]).sort(), laboratorios.map(l => l.id))
  assert.deepEqual(Object.keys(versiones), laboratorios.map(l => l.id))
  for (const { id } of laboratorios) {
    const texto = leerPagina(id)
    for (const parte of ['La idea', 'Buscala', 'Pistas', 'Contala', 'Escribí la prueba', 'Cómo se arregla', 'Para una entrevista', 'Para leer']) assert.ok(texto.includes(`\n## ${parte}\n`), `${id}: ${parte}`)
    assert.equal(texto.match(/<details>/g).length, 3); assert.equal(texto.match(/<\/details>/g).length, 3)
    assert.deepEqual(versiones[id].slice(0, 3).map(v => v.espera), ['falla', 'pasa', 'falla'])
    const finas = versiones[id].slice(3)
    assert.ok(finas.length >= 2 && finas.every(v => v.fina && v.espera === 'falla'), id)
    assert.equal(new Set(versiones[id].map(v => v.id)).size, versiones[id].length)
  }
  for (const id of [...guias, ...laboratorios.map(l => l.id)]) assert.ok(titulo(id))
})

test('los textos se escapan antes de mostrarse', () => {
  const html = aHtml('# <img src=x onerror=alert(1)>\n\n[malo](javascript:alert(1)) y `<script>`\n\n| a | b |\n|---|---|\n| <b>1</b> | **2** |\n\n<details><summary>Pista</summary>\n\nhola\n\n</details>')
  assert.doesNotMatch(html, /<img|<script|<b>|href="javascript/)
  assert.match(html, /<td><strong>2<\/strong><\/td>/); assert.match(html, /<details><summary>Pista<\/summary>\n<p>hola<\/p>\n<\/details>/)
  for (const id of [...guias, ...laboratorios.map(l => l.id)]) assert.doesNotMatch(aHtml(leerPagina(id)).replace(/<pre[\s\S]*?<\/pre>/g, ''), /\*\*|^#|\]\(/m, id)
})

test('la descarga es de una versión fija y lleva su huella', async () => {
  assert.equal(new Set(Object.values(HUELLAS)).size, 12)
  assert.deepEqual(paquete({ node: '24.21.0', sistema: 'win32', equipo: 'x64' }), {
    nombre: 'juice-shop-20.5.0_node24_win32_x64.zip', huella: HUELLAS['node24-win32-x64.zip'],
    direccion: 'https://github.com/juice-shop/juice-shop/releases/download/v20.5.0/juice-shop-20.5.0_node24_win32_x64.zip'
  })
  assert.throws(() => paquete({ node: '23.0.0', sistema: 'linux', equipo: 'x64' }), /Usá Node 22, 24 o 26/)
  const archivo = join(carpeta(), 'x'); writeFileSync(archivo, 'hola')
  assert.equal(await huellaDe(archivo), 'b221d9dbb083a7f33428d7c2a3c3198ae925614d70210e28716ccaa7cd4ddb79')
})

test('Docker abre los puertos solo en esta computadora y con imágenes fijas', () => {
  const texto = readFileSync(join(RAIZ, 'compose.yaml'), 'utf8')
  for (const [, puerto] of texto.matchAll(/ports: \["([^"]+)"\]/g)) assert.match(puerto, /^127\.0\.0\.1:/)
  assert.equal(texto.match(/image: .+@sha256:[0-9a-f]{64}$/gm).length, 2)
})

test('la tienda portátil queda limitada a esta computadora', async () => {
  const guion = "const s=require('node:http').createServer();s.listen(0,()=>{console.log(s.address().address);s.listen;const t=require('node:net').createServer();t.listen({port:0,host:'0.0.0.0'},()=>{console.log(t.address().address);process.exit()})})"
  const proceso = spawn(process.execPath, ['--import', new URL('../src/solo-local.mjs', import.meta.url).href, '-e', guion])
  let salida = ''; for await (const parte of proceso.stdout) salida += parte
  assert.deepEqual(salida.trim().split(/\r?\n/), ['127.0.0.1', '127.0.0.1'])
})

test('el panel solo atiende a su propia página', async t => {
  const libre = createServer(); await new Promise(r => libre.listen(0, '127.0.0.1', r)); const puerto = libre.address().port; await new Promise(r => libre.close(r))
  const panel = crearPanel({ puerto, tienda: 'http://127.0.0.1:1', trabajo: carpeta() }); await new Promise(r => panel.listen(puerto, '127.0.0.1', r)); t.after(() => { panel.close(); panel.closeAllConnections() })
  const pedir = (metodo, ruta, { cuerpo, ...encabezados } = {}) => new Promise((resolve, reject) => {
    const p = request({ host: '127.0.0.1', port: puerto, method: metodo, path: ruta, headers: encabezados }, r => { let x = ''; r.on('data', d => { x += d }).on('end', () => resolve({ estado: r.statusCode, encabezados: r.headers, texto: x })) }); p.on('error', reject); p.end(cuerpo)
  })
  assert.equal((await pedir('GET', '/')).estado, 200)
  assert.match((await pedir('GET', '/')).encabezados['content-security-policy'], /default-src 'none'/)
  assert.equal((await pedir('GET', '/', { host: 'otro.example' })).estado, 403)
  assert.equal((await pedir('POST', '/api/juzgar/01-cero-estrellas')).estado, 403)
  assert.equal((await pedir('POST', '/api/juzgar/01-cero-estrellas', { 'x-lab': '1' })).estado, 503)
  for (const ruta of ['/api/prueba/..%2f..%2fpackage', '/api/prueba/99-nada', '/api/pagina/README', '/../package.json', '/src/juez.mjs']) assert.equal((await pedir('GET', ruta)).estado, 404, ruta)
  const { codigo, huella } = JSON.parse((await pedir('GET', '/api/prueba/01-cero-estrellas')).texto)
  const guardar = datos => pedir('PUT', '/api/prueba/01-cero-estrellas', { 'x-lab': '1', cuerpo: JSON.stringify(datos) })
  assert.equal((await guardar({ codigo: codigo + '\n// uno', huella })).estado, 200)
  assert.equal((await guardar({ codigo: codigo + '\n// dos', huella })).estado, 409, 'no pisa un cambio hecho desde otro lado')
  assert.equal((await guardar({ codigo: 5, huella })).estado, 400)
  const informe = await pedir('PUT', '/api/informe/01-cero-estrellas', { 'x-lab': '1', cuerpo: JSON.stringify({ titulo: 'Nota 0', pasos: '1. Mandar 0', otro: 'x' }) })
  assert.match(informe.texto, /informes\/01-cero-estrellas\.md/)
  assert.deepEqual(Object.keys(JSON.parse((await pedir('GET', '/api/informe/01-cero-estrellas')).texto)).includes('otro'), false)
  const estado = JSON.parse((await pedir('GET', '/api/estado')).texto)
  assert.equal(estado.tienda.abierta, false); assert.equal(estado.laboratorios.length, 8); assert.equal(estado.laboratorios[0].informe, true)
})

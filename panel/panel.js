import { aHtml } from './texto.js'

const buscar = (selector, desde = document) => desde.querySelector(selector)
const escapar = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const contenido = buscar('#contenido')
let datos; let pagina; let huella; let guardado = ''; let sucio = false

async function pedir (metodo, ruta, cuerpo) {
  let respuesta
  try {
    respuesta = await fetch(`/api/${ruta}`, { method: metodo, headers: metodo === 'GET' ? {} : { 'x-lab': '1', 'content-type': 'application/json' }, body: cuerpo && JSON.stringify(cuerpo) })
  } catch { throw new Error('El panel no contesta. Fijate si la ventana del laboratorio sigue abierta.') }
  const vuelta = await respuesta.json()
  if (!respuesta.ok) throw new Error(vuelta.error)
  return vuelta
}

let reloj
function avisar (mensaje) { clearTimeout(reloj); buscar('#aviso').textContent = mensaje; reloj = setTimeout(() => { buscar('#aviso').textContent = '' }, 6000) }
const intentar = tarea => async evento => { try { await tarea(evento) } catch (error) { avisar(error.message) } }

const VIDRIO = 'M12 2h8v6l4 6v24a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3V14l4-6z'
const botella = (nivel, clase = '') => `<svg class="${clase}" viewBox="0 0 32 43" aria-hidden="true">${nivel ? `<path class="liquido" d="M10 ${39 - nivel * 22}h12v${nivel * 22 - 1.5}a1.500 1.500 0 0 1-1.500 1.500h-9a1.500 1.500 0 0 1-1.500-1.500z"/>` : ''}<path class="vidrio" d="${VIDRIO}"/></svg>`
const nivel = juicio => !juicio ? 0 : juicio.veredicto === 'fina' ? 1 : juicio.aprobado ? 0.7 : 0.25
const dicho = juicio => !juicio ? 'sin juzgar' : juicio.veredicto === 'fina' ? 'lista, con los arreglos a medias' : juicio.aprobado ? 'atrapa la falla' : 'juzgada, falta ajustar'

function pintarLado () {
  const { tienda, guias, laboratorios } = datos
  buscar('#tienda').innerHTML = tienda.abierta
    ? `<p><strong>La tienda está abierta</strong></p><p>Juice Shop ${escapar(tienda.version)}</p><p>${tienda.resueltos} de ${tienda.total} retos resueltos</p>
       <a href="${escapar(tienda.direccion)}" target="_blank" rel="noopener">Abrir la tienda</a>
       ${tienda.guardados > tienda.resueltos ? `<p>Hay ${tienda.guardados} retos guardados de antes.</p><button type="button" id="recuperar">Recuperarlos</button>` : ''}`
    : '<p><strong>La tienda no contesta</strong></p><p>Puede tardar un minuto en abrir. Las guías se pueden leer igual.</p><button type="button" id="reintentar">Probar de nuevo</button>'
  const enlace = (id, titulo, dibujo, estado) => `<li><a href="#${id}" ${id === pagina ? 'aria-current="page"' : ''} ${dibujo ? '' : 'class="guia"'}>${dibujo}<span>${escapar(titulo)}${estado ? `<span class="saltar">, ${estado}</span>` : ''}</span></a></li>`
  buscar('nav').innerHTML = `<h2>Guías</h2><ul>${guias.map(g => enlace(g.id, g.titulo, '')).join('')}</ul>
    <h2>Laboratorios</h2><ul>${laboratorios.map(l => enlace(l.id, l.titulo, botella(nivel(l.juicio), 'mini'), dicho(l.juicio))).join('')}</ul>`
  const recuperar = buscar('#recuperar'); if (recuperar) recuperar.onclick = intentar(async () => { datos = await pedir('POST', 'recuperar'); pintarLado(); avisar('Listo, recuperaste tu avance.') })
  const reintentar = buscar('#reintentar'); if (reintentar) reintentar.onclick = intentar(actualizar)
}
async function actualizar () { datos = await pedir('GET', 'estado'); pintarLado() }

const CAMPOS = [
  ['titulo', 'Título', 'Qué pasa y dónde.', true],
  ['pasos', 'Pasos', 'Desde cero, con los datos que usaste.'],
  ['esperado', 'Qué esperabas', 'Lo que dice la regla.'],
  ['obtenido', 'Qué pasó', 'Copiá la respuesta tal cual vino.'],
  ['impacto', 'A quién afecta', 'Solo lo que comprobaste.'],
  ['prioridad', 'Prioridad y motivo', 'Alta, media o baja, y por qué.'],
  ['arreglo', 'Cómo se arregla', 'Dónde pondrías el control.']
]

function pintarJuicio ({ veredicto, versiones, pruebas }) {
  const corrieron = versiones.filter(v => v.paso !== undefined)
  const base = versiones.filter(v => !v.fina)
  const finas = corrieron.filter(v => v.fina)
  const mirada = corrieron.find(v => !v.bien && v.mensaje) ?? (veredicto.id === 'no-corre' ? corrieron.find(v => v.mensaje) : undefined)
  const frase = v => `${v.paso ? 'Tu prueba pasó' : 'Tu prueba falló'}. ${v.bien ? 'Bien.' : v.espera === 'pasa' ? 'Tenía que pasar.' : v.paso ? 'Tenía que fallar.' : 'No llegó a comparar.'}`
  const caja = buscar('#juicio')
  caja.innerHTML = `<h3 tabindex="-1">${escapar(veredicto.titulo)}</h3><p>${escapar(veredicto.detalle)}</p>
    ${pruebas ? `<ul class="botellas">${base.map(v => `<li class="botella ${v.bien ? 'bien' : 'mala'}">${botella(v.bien ? 1 : 0.12)}<strong>${escapar(v.nombre)}</strong><span>${escapar(v.nota)}</span><span class="dicho">${frase(v)}</span></li>`).join('')}</ul>` : ''}
    ${finas.length ? `<h4>Arreglos a medias</h4><ul class="medias">${finas.map(v => `<li class="${v.bien ? 'bien' : 'mala'}"><span>${escapar(v.nombre)}</span><b>${v.bien ? 'Lo vio' : 'No lo vio'}</b></li>`).join('')}</ul>` : ''}
    ${mirada ? `<h4>${veredicto.id === 'no-corre' ? 'Qué dijo Node' : `Qué dijo tu prueba con «${escapar(mirada.nombre)}»`}</h4><pre tabindex="0"><code>${escapar(mirada.prueba)}\n\n${escapar(mirada.mensaje)}</code></pre>` : ''}
    <details id="solucion"><summary>Ver una solución posible</summary><pre tabindex="0"><code>Buscando…</code></pre></details>`
  buscar('#solucion').addEventListener('toggle', intentar(async () => { buscar('#solucion code').textContent = (await pedir('GET', `solucion/${pagina}`)).codigo }), { once: true })
  buscar('h3', caja).focus({ preventScroll: true })
  caja.scrollIntoView({ block: 'nearest' })
}

async function guardarPrueba () {
  const codigo = buscar('#codigo').value
  if (codigo === guardado) return
  huella = (await pedir('PUT', `prueba/${pagina}`, { codigo, huella })).huella
  guardado = codigo; sucio = false
}

async function abrirLaboratorio (texto) {
  const id = pagina
  const [prueba, informe] = await Promise.all([pedir('GET', `prueba/${id}`), pedir('GET', `informe/${id}`)])
  if (id !== pagina) return
  huella = prueba.huella; guardado = prueba.codigo
  contenido.innerHTML = `<div class="laboratorio"><article class="texto">${texto}</article>
    <section class="trabajo" aria-label="Tu trabajo">
      <div class="solapas" role="tablist">
        <button type="button" role="tab" id="s-prueba" aria-controls="h-prueba" aria-selected="true">Tu prueba</button>
        <button type="button" role="tab" id="s-informe" aria-controls="h-informe" aria-selected="false" tabindex="-1">Tu informe</button>
      </div>
      <div class="hoja" id="h-prueba" role="tabpanel" aria-labelledby="s-prueba">
        <p class="nota" id="ayuda">Se guarda en <code>mi-trabajo/pruebas/${id}.test.mjs</code>. Tab agrega dos espacios. Para salir del cuadro con el teclado, Escape y después Tab.</p>
        <textarea id="codigo" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Código de tu prueba" aria-describedby="ayuda"></textarea>
        <div class="acciones"><button type="button" class="principal" id="juzgar">Juzgar mi prueba</button><button type="button" class="otro" id="guardar">Guardar</button></div>
        <div id="juicio" aria-live="polite"></div>
      </div>
      <form class="hoja" id="h-informe" role="tabpanel" aria-labelledby="s-informe" hidden>
        <p class="nota">Se guarda en <code>mi-trabajo/informes/${id}.md</code>, listo para pegar en un ticket.</p>
        ${CAMPOS.map(([clave, nombre, ayuda, corto]) => `<div class="campo"><label for="c-${clave}">${nombre}</label><small id="a-${clave}">${ayuda}</small>${corto ? `<input id="c-${clave}" name="${clave}" aria-describedby="a-${clave}" value="${escapar(informe[clave])}">` : `<textarea id="c-${clave}" name="${clave}" aria-describedby="a-${clave}">${escapar(informe[clave])}</textarea>`}</div>`).join('')}
        <button class="principal">Guardar el informe</button>
      </form>
    </section></div>`
  const editor = buscar('#codigo'); editor.value = prueba.codigo
  editor.oninput = () => { sucio = true }
  let salir = false
  editor.onkeydown = evento => {
    if ((evento.ctrlKey || evento.metaKey) && evento.key.toLowerCase() === 's') { evento.preventDefault(); buscar('#guardar').click(); return }
    if (evento.key === 'Escape') { salir = true; return }
    if (evento.key === 'Tab' && !evento.shiftKey && !salir) { evento.preventDefault(); editor.setRangeText('  ', editor.selectionStart, editor.selectionEnd, 'end'); sucio = true }
    if (evento.key !== 'Shift') salir = false
  }
  const solapas = [...document.querySelectorAll('[role=tab]')]
  const elegir = solapa => solapas.forEach(s => {
    const activa = s === solapa
    s.setAttribute('aria-selected', activa); s.tabIndex = activa ? 0 : -1; buscar(`#${s.getAttribute('aria-controls')}`).hidden = !activa
  })
  solapas.forEach((solapa, i) => {
    solapa.onclick = () => elegir(solapa)
    solapa.onkeydown = e => { if (['ArrowLeft', 'ArrowRight'].includes(e.key)) { const otra = solapas[1 - i]; elegir(otra); otra.focus() } }
  })
  buscar('#guardar').onclick = intentar(async () => { await guardarPrueba(); avisar('Prueba guardada.') })
  buscar('#juzgar').onclick = intentar(async () => {
    const boton = buscar('#juzgar')
    boton.disabled = true; boton.textContent = 'Corriendo contra cada versión…'
    try {
      await guardarPrueba()
      const juicio = await pedir('POST', `juzgar/${id}`)
      if (id === pagina) pintarJuicio(juicio)
      await actualizar()
    } finally { boton.disabled = false; boton.textContent = 'Juzgar mi prueba' }
  })
  const formulario = buscar('#h-informe')
  formulario.oninput = () => { sucio = true }
  formulario.onsubmit = intentar(async evento => {
    evento.preventDefault()
    const { archivo } = await pedir('PUT', `informe/${id}`, Object.fromEntries(new FormData(formulario)))
    sucio = buscar('#codigo').value !== guardado; avisar(`Informe guardado en ${archivo}.`)
  })
}

async function abrir () {
  const pedida = location.hash.slice(1) || datos.guias[0].id
  if (pedida === 'contenido') return
  if (sucio && pedida !== pagina && !confirm('Hay cambios sin guardar. ¿Salir igual?')) { history.replaceState(null, '', `#${pagina}`); return }
  sucio = false
  const lista = [...datos.guias, ...datos.laboratorios]
  const actual = lista.find(p => p.id === pedida)
  if (!actual) { location.hash = datos.guias[0].id; return }
  const primera = pagina === undefined
  pagina = pedida
  const texto = aHtml((await pedir('GET', `pagina/${pagina}`)).texto)
  document.title = `${actual.titulo} · Lab Juice Shop`
  if (datos.laboratorios.includes(actual)) await abrirLaboratorio(texto)
  else {
    const siguiente = lista[lista.indexOf(actual) + 1]
    contenido.innerHTML = `<article class="texto">${texto}<p><a href="#${siguiente.id}"><strong>Seguir con «${escapar(siguiente.titulo)}»</strong></a></p></article>`
  }
  buscar('#indice').classList.remove('abierto'); buscar('#menu').setAttribute('aria-expanded', 'false')
  pintarLado(); scrollTo(0, 0); if (!primera) contenido.focus({ preventScroll: true })
}

buscar('#menu').onclick = () => { const abierto = buscar('#indice').classList.toggle('abierto'); buscar('#menu').setAttribute('aria-expanded', abierto) }
addEventListener('hashchange', intentar(abrir))
addEventListener('beforeunload', evento => { if (sucio) evento.preventDefault() })
addEventListener('focus', () => { actualizar().catch(() => {}) })
try { await actualizar(); await abrir() } catch (error) { contenido.innerHTML = `<article class="texto"><h1>No se pudo abrir el panel</h1><p>${escapar(error.message)}</p></article>` }

// Convierte los textos del laboratorio en HTML. Entiende lo que esos textos usan y nada más.
// Todo se escapa primero, así un archivo no puede meter código en la página.
const escapar = t => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

const linea = texto => escapar(texto)
  .split(/(`[^`]+`)/)
  .map((parte, i) => i % 2
    ? `<code>${parte.slice(1, -1)}</code>`
    : parte
      .replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>'))
  .join('')
  // Una negrita puede tener código adentro, y ahí el reemplazo anterior no la ve entera.
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')

export function aHtml (texto) {
  const lineas = texto.replaceAll('\r\n', '\n').split('\n')
  const salida = []
  const juntar = cumple => { const parte = []; while (lineas.length && cumple(lineas[0])) parte.push(lineas.shift()); return parte }
  const fila = (texto, celda) => `<tr>${texto.trim().replace(/^\||\|$/g, '').split('|').map(c => `<${celda}>${linea(c.trim())}</${celda}>`).join('')}</tr>`
  while (lineas.length) {
    const actual = lineas[0]
    let partes
    if (!actual.trim()) lineas.shift()
    else if ((partes = /^(#{1,3}) (.+)$/.exec(actual))) { lineas.shift(); salida.push(`<h${partes[1].length}>${linea(partes[2])}</h${partes[1].length}>`) }
    else if (actual.startsWith('```')) {
      lineas.shift()
      const codigo = juntar(l => !l.startsWith('```')); lineas.shift()
      salida.push(`<pre tabindex="0"><code>${escapar(codigo.join('\n'))}</code></pre>`)
    }
    else if ((partes = /^<details><summary>(.+)<\/summary>$/.exec(actual))) { lineas.shift(); salida.push(`<details><summary>${linea(partes[1])}</summary>`) }
    else if (actual === '</details>') { lineas.shift(); salida.push('</details>') }
    else if (actual.startsWith('|')) {
      const [titulos, , ...filas] = juntar(l => l.startsWith('|'))
      salida.push(`<div class="tabla" tabindex="0"><table><thead>${fila(titulos, 'th')}</thead><tbody>${filas.map(f => fila(f, 'td')).join('')}</tbody></table></div>`)
    }
    else if (actual.startsWith('> ')) salida.push(`<blockquote><p>${linea(juntar(l => l.startsWith('> ')).map(l => l.slice(2)).join(' '))}</p></blockquote>`)
    else if (/^- /.test(actual)) salida.push(`<ul>${juntar(l => /^- /.test(l)).map(l => `<li>${linea(l.slice(2))}</li>`).join('')}</ul>`)
    else if (/^\d+\. /.test(actual)) salida.push(`<ol>${juntar(l => /^\d+\. /.test(l)).map(l => `<li>${linea(l.replace(/^\d+\. /, ''))}</li>`).join('')}</ol>`)
    else salida.push(`<p>${linea([lineas.shift(), ...juntar(l => l.trim() && !/^(#{1,3} |```|<\/?details|\||> |- |\d+\. )/.test(l))].join(' '))}</p>`)
  }
  return salida.join('\n')
}

// Convierte los eventos de `node --test` en una línea de JSON por prueba.
export default async function * (eventos) {
  for await (const { type, data } of eventos) {
    if (type === 'test:stderr') { yield JSON.stringify({ aviso: data.message }) + '\n'; continue }
    if (type !== 'test:pass' && type !== 'test:fail') continue
    if (data.details?.type === 'suite') continue
    const error = data.details?.error
    const causa = error?.cause ?? error
    yield JSON.stringify({
      nombre: data.name,
      archivo: data.file,
      pasa: type === 'test:pass',
      salteada: data.skip !== undefined || data.todo !== undefined,
      comprobacion: causa?.code === 'ERR_ASSERTION',
      error: error && String(causa?.message ?? causa).split('\n').slice(0, 12).join('\n')
    }) + '\n'
  }
}

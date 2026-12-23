import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { RAIZ } from './juez.mjs'

export const guias = ['00-empezar', '01-como-mirar', '02-bordes', '03-contar-un-hallazgo', '04-el-juez']
export const laboratorios = [
  { id: '01-cero-estrellas', tema: 'Valores en el borde', reto: 'zeroStarsChallenge' },
  { id: '02-clave-repetida', tema: 'Reglas que viven solo en la pantalla', reto: 'passwordRepeatChallenge' },
  { id: '03-cantidad-negativa', tema: 'Dos puertas para el mismo dato' },
  { id: '04-rol-elegido', tema: 'Campos de más', reto: 'registerAdminChallenge' },
  { id: '05-carrito-ajeno', tema: 'Permisos sobre datos de otra persona', reto: 'basketAccessChallenge' },
  { id: '06-documento-a-la-vista', tema: 'Archivos que nadie revisó', reto: 'directoryListingChallenge' },
  { id: '07-error-que-habla', tema: 'Mensajes que cuentan de más', reto: 'errorHandlingChallenge' },
  { id: '08-apellido-con-apostrofo', tema: 'Datos que se vuelven código' }
]
export const existe = id => laboratorios.some(l => l.id === id)

export const leerPagina = id => {
  const carpeta = guias.includes(id) ? 'guias' : existe(id) ? 'laboratorios' : undefined
  return carpeta && readFileSync(join(RAIZ, carpeta, `${id}.md`), 'utf8')
}
export const titulo = id => /^# (.+)$/m.exec(leerPagina(id))[1]

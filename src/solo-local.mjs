// Juice Shop escucha en todas las conexiones de red. Es una tienda con fallas a propósito,
// así que este archivo, que se carga antes que ella, la limita a esta computadora.
import { Server } from 'node:net'

const escuchar = Server.prototype.listen
Server.prototype.listen = function (primero, ...resto) {
  if (primero !== null && typeof primero === 'object') return escuchar.call(this, { ...primero, ...(primero.path ? {} : { host: '127.0.0.1' }) }, ...resto)
  if (typeof primero === 'string' && !/^\d+$/.test(primero)) return escuchar.call(this, primero, ...resto)
  return escuchar.call(this, { port: Number(primero ?? 0), host: '127.0.0.1' }, ...resto.filter(valor => typeof valor === 'function'))
}

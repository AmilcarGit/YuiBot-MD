// Código Oficial de YuiBot-MD.by AmilcarGit
// Conversaciones de "espera": un comando pide algo (por ejemplo un audio) y el siguiente mensaje de esa misma persona,
// en ese mismo chat y al mismo bot, lo continúa. Cada persona+chat tiene la suya: varias a la vez no se cruzan.
import { soloNumero } from './utiles.js'

const esperas = new Map()
const MAX = 300

/** Identifica a quien escribe dentro de un chat (el mismo valor en el comando y en el mensaje que lo continúa). */
export const claveEspera = m => `${m.key.remoteJid}|${soloNumero(m.key.participant || m.key.remoteJid)}`

/**
 * Deja una espera para quien envió `m`. `datos` debe traer `acepta(m)` (¿este mensaje la continúa?) y `alRecibir(ctx)`.
 * Reemplaza la que tuviera esa persona en ese chat.
 */
export function esperar(sock, m, datos, ms = 180000) {
  const clave = claveEspera(m)
  esperas.delete(clave)
  esperas.set(clave, { ...datos, sock, expira: Date.now() + ms })
  if (esperas.size > MAX) esperas.delete(esperas.keys().next().value)
  return clave
}

/** La espera de quien escribió `m`, si es de este bot, no venció y `m` la continúa; si no, null. */
export function esperaDe(sock, m) {
  if (!m?.key?.remoteJid) return null
  const clave = claveEspera(m)
  const e = esperas.get(clave)
  if (!e) return null
  if (e.expira < Date.now()) { esperas.delete(clave); return null }
  if (e.sock !== sock) return null
  try { return e.acepta(m) ? e : null } catch { return null }
}

/** Lo pendiente de esa persona (sin importar el mensaje), para comandos que reutilizan lo guardado. */
export function pendienteDe(sock, m) {
  const clave = claveEspera(m); const e = esperas.get(clave)
  if (!e || e.expira < Date.now() || e.sock !== sock) return null
  return e
}

export const quitarEspera = m => esperas.delete(claveEspera(m))
export const _vaciarEsperas = () => esperas.clear()

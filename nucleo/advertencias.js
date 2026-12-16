// Código Oficial de YuiBot-MD.by AmilcarGit
// Advertencias de grupo: al llegar al máximo del grupo, la persona queda para expulsar.
import ajustes from '../ajustes.js'
export const MAX_POR_DEFECTO = ajustes.maxAdvertencias
export const MAX_PERMITIDO = 10

export const maximo = chat => Math.min(MAX_PERMITIDO, Math.max(1, Number(chat.maxAdvertencias) || MAX_POR_DEFECTO))
export const lista = (chat, numero) => chat.advertencias?.[numero] || []

export function fijarMaximo(chat, n) {
  n = Math.floor(Number(n))
  if (!Number.isFinite(n) || n < 1 || n > MAX_PERMITIDO) throw new Error(`El máximo va de 1 a ${MAX_PERMITIDO}.`)
  chat.maxAdvertencias = n
  return n
}

/** Suma una advertencia. Devuelve { total, max, llegoAlMaximo }. */
export function advertir(chat, numero, motivo, por, ahora = Date.now()) {
  chat.advertencias ??= {}
  const l = (chat.advertencias[numero] ??= [])
  l.push({ motivo: String(motivo || '').trim().slice(0, 120) || 'sin motivo', por, fecha: ahora })
  const max = maximo(chat)
  return { total: l.length, max, llegoAlMaximo: l.length >= max }
}

/** Quita la última advertencia (o todas con todas=true). Devuelve cuántas le quedan. */
export function perdonar(chat, numero, todas = false) {
  const l = chat.advertencias?.[numero]
  if (!l?.length) return null
  if (todas) l.length = 0; else l.pop()
  if (!l.length) delete chat.advertencias[numero]
  return l.length
}

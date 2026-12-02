// Código Oficial de YuiBot-MD.by AmilcarGit
// Comandos que la IA puede ejecutar cuando el usuario se lo pide con palabras (solo los inofensivos: nada de dueño, admin, dinero ni sub-bots).
import { habilidades, listar } from './cargador.js'

const PERMITIDAS = new Set([
  'clima', 'hora', 'calc', 'cambio', 'traducir', 'wiki', 'qr', 'acortar', 'tts', 'letra', 'noticias', 'ssweb', 'anime', 'reaccion',
  'dado', 'moneda', 'ppt', 'adivina', 'ruleta', 'play', 'yts', 'ytmp3', 'ytmp4', 'tiktok', 'instagram', 'facebook', 'twitter', 'threads', 'pin', 'pinvid', 'spotify', 'soundcloud',
  'sticker', 'brat', 'attp', 'toimg', 'saudio', 'audio', 'perfil', 'daily', 'top', 'menu', 'ping'
])

export const esAccion = nombre => PERMITIDAS.has(nombre)

/** [{ nombre, ayuda }] de los comandos que la IA puede lanzar. */
export const accionesDisponibles = () => listar()
  .filter(h => esAccion(h.nombre) && !h.soloDueno && !h.soloAdmin)
  .map(h => ({ nombre: h.nombre, ayuda: String(h.ayuda || '').split(/:\s/)[0] }))

export const habilidadDe = nombre => (esAccion(nombre) ? habilidades.get(nombre) : undefined)

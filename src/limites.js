// Límites para que el bot no se use para molestar: solo llama a quien se lo pide, de una en una y con pausa.
export const MAX_LLAMADAS_A_LA_VEZ = 3
export const PAUSA_ENTRE_LLAMADAS_MS = 60 * 1000
export const MAX_POR_HORA = 5
export const MAX_DURACION_MS = 10 * 60 * 1000
const HORA = 60 * 60 * 1000

/** Lleva las llamadas activas y el historial por persona. `ahora` se inyecta para poder probarlo. */
export function crearLimites() {
  const activas = new Map() // jid -> callId
  const historial = new Map() // jid -> [marcas de tiempo]

  return {
    /** Devuelve null si puede llamar, o el motivo en español si no. */
    puedeLlamar(jid, ahora = Date.now()) {
      if (activas.has(jid)) return 'Ya tienes una llamada conmigo. Cuélgala o espera a que termine.'
      if (activas.size >= MAX_LLAMADAS_A_LA_VEZ) return 'Estoy ocupada con otras llamadas. Prueba en un momento.'
      const marcas = (historial.get(jid) || []).filter(t => ahora - t < HORA)
      if (marcas.length && ahora - marcas[marcas.length - 1] < PAUSA_ENTRE_LLAMADAS_MS) return 'Espera un minuto antes de pedir otra llamada.'
      if (marcas.length >= MAX_POR_HORA) return `Máximo ${MAX_POR_HORA} llamadas por hora. Intenta más tarde.`
      return null
    },
    empezar(jid, callId, ahora = Date.now()) {
      activas.set(jid, callId)
      historial.set(jid, [...(historial.get(jid) || []).filter(t => ahora - t < HORA), ahora])
    },
    terminar(jid) { activas.delete(jid) },
    callIdDe: jid => activas.get(jid),
    activas: () => activas.size
  }
}

/** Duración máxima de la llamada: lo que dura la canción, con tope. */
export const duracionLlamada = segundos => Math.min(Math.max(Number(segundos) || 0, 30), MAX_DURACION_MS / 1000) * 1000

/** Solo los números permitidos pueden usar el bot (lista vacía = todos). */
export const permitido = (jid, lista) => !lista.length || lista.includes(String(jid).split('@')[0].split(':')[0])

/** Interpreta un mensaje: { cmd, texto } o null si no es un comando. */
export function leerComando(texto, prefijos = ['.', '!', '#']) {
  const t = String(texto || '').trim()
  const p = prefijos.find(x => t.startsWith(x))
  if (!p) return null
  const [cmd, ...resto] = t.slice(p.length).split(/\s+/)
  return cmd ? { cmd: cmd.toLowerCase(), texto: resto.join(' ').trim() } : null
}

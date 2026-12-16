// Código Oficial de YuiBot-MD.by AmilcarGit
// Protección contra el límite de WhatsApp (429 / rate-overlimit): si responde que vamos muy rápido, el bot deja de enviar un rato
// en vez de insistir y empeorar el bloqueo.

export const PAUSA_MS = 90 * 1000
export const esLimite = e => {
  const codigo = e?.output?.statusCode || e?.data || e?.status
  return codigo === 429 || /rate-overlimit/i.test(String(e?.message || e?.output?.payload?.error || ''))
}

const protegidos = new WeakSet()

/** Envuelve sock.sendMessage una sola vez. `pausa` solo se cambia en las pruebas. */
export function protegerEnvio(sock, etiqueta = 'bot', pausa = PAUSA_MS) {
  if (!sock || typeof sock.sendMessage !== 'function' || protegidos.has(sock)) return sock
  protegidos.add(sock)
  const original = sock.sendMessage.bind(sock)
  let hasta = 0
  sock.sendMessage = async (...args) => {
    if (Date.now() < hasta) { console.error(`[${etiqueta}] envío omitido: en pausa por el límite de WhatsApp`); return null }
    try { return await original(...args) } catch (error) {
      if (!esLimite(error)) throw error
      hasta = Date.now() + pausa
      console.error(`[${etiqueta}] WhatsApp pidió ir más despacio: sin enviar ${Math.round(pausa / 1000)} s`)
      return null
    }
  }
  return sock
}

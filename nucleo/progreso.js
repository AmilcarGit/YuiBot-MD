// Código Oficial de YuiBot-MD.by AmilcarGit
// Mensaje de espera con barra de carga que se va llenando (editando el mismo mensaje) mientras el bot trabaja.
export const PASOS = 7
export const barra = (n, total = PASOS) => '▬'.repeat(Math.max(0, Math.min(total, n))) + '▭'.repeat(Math.max(0, total - n))
export const textoProgreso = (texto, n, total = PASOS) => `⌛ ${texto}\n${barra(n, total)}`

/**
 * Envía «texto + barra» y la avanza cada `cada` ms (sin llegar nunca al final: eso lo marca `fin`).
 * Devuelve { fin } que borra el mensaje. Si WhatsApp rechaza editar o borrar, no pasa nada.
 */
export async function iniciarProgreso(ctx, texto, { cada = 4000, total = PASOS } = {}) {
  const sock = ctx.sock
  let clave = null
  let paso = 1
  let reloj = null
  try {
    const enviado = await ctx.enviar({ text: textoProgreso(texto, paso, total) }, { quoted: ctx.m })
    clave = enviado?.key || null
  } catch { return { fin: async () => {} } }
  if (clave) {
    reloj = setInterval(() => {
      if (paso >= total - 1) return clearInterval(reloj)
      paso++
      sock.sendMessage(ctx.jid, { text: textoProgreso(texto, paso, total), edit: clave }).catch(() => {})
    }, cada)
    reloj.unref?.()
  }
  return {
    async fin() {
      clearInterval(reloj)
      if (clave) await sock.sendMessage(ctx.jid, { delete: clave }).catch(() => {})
    }
  }
}

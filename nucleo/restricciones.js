// Código Oficial de YuiBot-MD.by AmilcarGit
// Baneos y silencios: personas que no pueden usar el bot, chats donde no responde y miembros silenciados en un grupo.

export const AVISO_CADA_MS = 60 * 60 * 1000 // a una persona baneada se le avisa como mucho una vez por hora

export function banear(u, motivo, por) {
  u.baneo = { motivo: String(motivo || '').trim().slice(0, 200) || 'Sin motivo', por: String(por || ''), fecha: Date.now() }
  return u.baneo
}
export function perdonarBaneo(u) { const estaba = !!u.baneo; delete u.baneo; return estaba }

export function silenciar(c, numero) { (c.silenciados ??= {})[numero] = Date.now() }
export function dejarHablar(c, numero) { const estaba = !!c.silenciados?.[numero]; if (estaba) delete c.silenciados[numero]; return estaba }

/**
 * Qué hacer con un mensaje: 'seguir', 'ignorar', 'borrar' (silenciado en un grupo) o 'avisar' (baneado que escribió un comando).
 * El dueño del bot siempre pasa, para poder quitar los baneos.
 */
export function decidirAcceso({ esDueno, esAdmin, grupo, usuario, chat, numero, esComando, antiprivado = false, ahora = Date.now() }) {
  if (esDueno) return { accion: 'seguir' }
  if (antiprivado && !grupo) return { accion: 'ignorar' } // modo "solo grupos": los privados de otras personas no se atienden
  if (chat?.baneado) return { accion: 'ignorar' }
  if (usuario?.baneo) {
    if (!esComando) return { accion: 'ignorar' }
    if (ahora - (usuario.baneo.avisado || 0) < AVISO_CADA_MS) return { accion: 'ignorar' }
    usuario.baneo.avisado = ahora
    return { accion: 'avisar', motivo: usuario.baneo.motivo }
  }
  if (grupo && !esAdmin && chat?.silenciados?.[numero]) return { accion: 'borrar' }
  return { accion: 'seguir' }
}

/** Número de la persona a la que se refiere el comando: un número escrito, o la mención / el mensaje citado. */
export async function numeroObjetivo({ sock, ctx, m, objetivos, participanteDe, claveDe, soloNumero }) {
  const escrito = ctx.args.find(a => /^\+?\d{8,15}$/.test(a))
  if (escrito) return soloNumero(escrito)
  const jid = objetivos(m)[0]
  if (!jid) return ''
  if (ctx.grupo) {
    const p = participanteDe(await sock.groupMetadata(ctx.jid), jid)
    return p ? claveDe(p) : ''
  }
  return soloNumero(jid)
}

// Código Oficial de YuiBot-MD.by AmilcarGit
import ajustes from '../../ajustes.js'
import { mal, ok } from '../../estilo/index.js'
import { dejarHablar, silenciar } from '../../nucleo/restricciones.js'
import { botEsAdmin, claveDe, intocable, objetivos, participanteDe } from './_comun.js'

async function elegido(sock, m, ctx) {
  const jid = objetivos(m)[0]
  if (!jid) { await ctx.responder(mal(`Menciona con @ o responde al mensaje de la persona: ${ctx.prefijo}${ctx.comando} @persona`)); return null }
  const grupo = await sock.groupMetadata(ctx.jid)
  const p = participanteDe(grupo, jid)
  if (!p) { await ctx.responder(mal('Esa persona no está en el grupo.')); return null }
  return { grupo, p }
}

export default {
  nombre: 'mute',
  alias: ['silenciar'],
  categoria: 'grupo',
  soloGrupo: true,
  soloAdmin: true,
  ayuda: 'Silencia a alguien: el bot borra sus mensajes. .mute @persona',
  async ejecutar(sock, m, ctx) {
    const r = await elegido(sock, m, ctx)
    if (!r) return
    if (intocable(r.p, ajustes.dueno)) return ctx.responder(mal('No puedo silenciar a admins ni al dueño.'))
    silenciar(ctx.chat, claveDe(r.p))
    const aviso = botEsAdmin(sock, r.grupo) ? '' : '\n⚠️ Necesito ser admin del grupo para borrar sus mensajes.'
    await ctx.enviar({ text: ok(`🔇 @${r.p.id.split('@')[0]} fue silenciado/a. Usa ${ctx.prefijo}unmute para devolverle la voz.${aviso}`), mentions: [r.p.id] }, { quoted: m })
  }
}

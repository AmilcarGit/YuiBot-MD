// Código Oficial de YuiBot-MD.by AmilcarGit
import { mal, ok } from '../../estilo/index.js'
import { dejarHablar } from '../../nucleo/restricciones.js'
import { claveDe, objetivos, participanteDe } from './_comun.js'

export default {
  nombre: 'unmute',
  alias: ['desilenciar'],
  categoria: 'grupo',
  soloGrupo: true,
  soloAdmin: true,
  ayuda: 'Quita el silencio a alguien: .unmute @persona',
  async ejecutar(sock, m, ctx) {
    const jid = objetivos(m)[0]
    if (!jid) return ctx.responder(mal(`Menciona con @ o responde al mensaje de la persona: ${ctx.prefijo}unmute @persona`))
    const p = participanteDe(await sock.groupMetadata(ctx.jid), jid)
    if (!p) return ctx.responder(mal('Esa persona no está en el grupo.'))
    await ctx.enviar({ text: dejarHablar(ctx.chat, claveDe(p)) ? ok(`🔊 @${p.id.split('@')[0]} puede hablar otra vez.`) : mal('Esa persona no estaba silenciada.'), mentions: [p.id] }, { quoted: m })
  }
}

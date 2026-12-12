// Código Oficial de YuiBot-MD.by AmilcarGit
import { mal, ok } from '../../estilo/index.js'
import { perdonar } from '../../nucleo/advertencias.js'
import { claveDe, objetivos, participanteDe } from './_comun.js'

export default {
  nombre: 'unwarn',
  alias: ['quitarwarn', 'perdonar'],
  categoria: 'grupo',
  soloGrupo: true,
  soloAdmin: true,
  ayuda: 'Quita una advertencia: .unwarn @persona (con "todas" borra todas)',
  async ejecutar(sock, m, ctx) {
    const metas = objetivos(m)
    if (!metas.length) return ctx.responder(mal(`Menciona con @ o responde al mensaje de la persona: ${ctx.prefijo}unwarn @persona`))
    const p = participanteDe(await sock.groupMetadata(ctx.jid), metas[0])
    if (!p) return ctx.responder(mal('Esa persona no está en el grupo.'))
    const quedan = perdonar(ctx.chat, claveDe(p), ctx.args.some(a => /^todas?$/i.test(a)))
    if (quedan === null) return ctx.responder(mal('Esa persona no tiene advertencias.'))
    await ctx.enviar({ text: ok(`Listo, a @${p.id.split('@')[0]} le quedan ${quedan} advertencia${quedan === 1 ? '' : 's'}.`), mentions: [p.id] }, { quoted: m })
  }
}

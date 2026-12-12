// Código Oficial de YuiBot-MD.by AmilcarGit
import ajustes from '../../ajustes.js'
import { caja, mal, ok } from '../../estilo/index.js'
import { advertir, perdonar } from '../../nucleo/advertencias.js'
import { botEsAdmin, claveDe, intocable, objetivos, participanteDe } from './_comun.js'

const sinMenciones = args => args.filter(a => !/^@?\d{5,}$/.test(a)).join(' ')

export default {
  nombre: 'warn',
  alias: ['advertir', 'advertencia'],
  categoria: 'grupo',
  soloGrupo: true,
  soloAdmin: true,
  ayuda: 'Advierte a alguien: .warn @persona motivo (al llegar al máximo, sale)',
  async ejecutar(sock, m, ctx) {
    const metas = objetivos(m)
    if (!metas.length) return ctx.responder(mal(`Menciona con @ o responde al mensaje de la persona: ${ctx.prefijo}warn @persona motivo`))
    const grupo = await sock.groupMetadata(ctx.jid)
    const p = participanteDe(grupo, metas[0])
    if (!p) return ctx.responder(mal('Esa persona no está en el grupo.'))
    if (intocable(p, ajustes.dueno)) return ctx.responder(mal('No puedo advertir a admins ni al dueño.'))
    const r = advertir(ctx.chat, claveDe(p), sinMenciones(ctx.args), ctx.numero)
    const nombre = `@${p.id.split('@')[0]}`
    if (!r.llegoAlMaximo) {
      return ctx.enviar({ text: caja('Advertencia', [`⚠️ ${nombre}: ${r.total}/${r.max}`, `📝 ${ctx.chat.advertencias[claveDe(p)].at(-1).motivo}`], { emoji: '⚠️' }), mentions: [p.id] }, { quoted: m })
    }
    if (!botEsAdmin(sock, grupo)) return ctx.enviar({ text: mal(`${nombre} llegó a ${r.max}/${r.max}, pero necesito ser admin para expulsarlo.`), mentions: [p.id] }, { quoted: m })
    await sock.groupParticipantsUpdate(ctx.jid, [p.id], 'remove')
    perdonar(ctx.chat, claveDe(p), true)
    await ctx.enviar({ text: ok(`👋 ${nombre} llegó a ${r.max} advertencias y salió del grupo.`), mentions: [p.id] }, { quoted: m })
  }
}

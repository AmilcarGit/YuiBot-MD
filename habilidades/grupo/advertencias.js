// Código Oficial de YuiBot-MD.by AmilcarGit
import { caja, mal } from '../../estilo/index.js'
import { lista, maximo } from '../../nucleo/advertencias.js'
import { claveDe, objetivos, participanteDe } from './_comun.js'

export default {
  nombre: 'advertencias',
  alias: ['warns', 'listawarn'],
  categoria: 'grupo',
  soloGrupo: true,
  ayuda: 'Ve las advertencias del grupo, o de alguien: .advertencias @persona',
  async ejecutar(sock, m, ctx) {
    const max = maximo(ctx.chat)
    const metas = objetivos(m)
    if (metas.length) {
      const p = participanteDe(await sock.groupMetadata(ctx.jid), metas[0])
      if (!p) return ctx.responder(mal('Esa persona no está en el grupo.'))
      const l = lista(ctx.chat, claveDe(p))
      const filas = l.length ? l.map((a, i) => `${i + 1}. ${a.motivo}`) : ['Sin advertencias ✨']
      return ctx.enviar({ text: caja(`Advertencias ${l.length}/${max}`, [`👤 @${p.id.split('@')[0]}`, ...filas], { emoji: '⚠️' }), mentions: [p.id] }, { quoted: m })
    }
    const todas = Object.entries(ctx.chat.advertencias || {}).filter(([, l]) => l.length).sort((a, b) => b[1].length - a[1].length).slice(0, 30)
    if (!todas.length) return ctx.responder(caja('Advertencias', [`Nadie tiene advertencias. Máximo del grupo: ${max}`], { emoji: '⚠️' }))
    await ctx.enviar({
      text: caja('Advertencias', [`Máximo del grupo: ${max}`, ...todas.map(([n, l]) => `⚠️ @${n}: ${l.length}/${max}`)], { emoji: '⚠️' }),
      mentions: todas.map(([n]) => `${n}@s.whatsapp.net`)
    }, { quoted: m })
  }
}

// Código Oficial de YuiBot-MD.by AmilcarGit
import { mal } from '../../estilo/index.js'
import { buscarMedio, descargar, soltarTurno, tomarTurno } from './_comun.js'

export default {
  nombre: 'vermas',
  alias: ['rvo', 'revelar', 'veruna'],
  categoria: 'stickers',
  ayuda: 'Reenvía normal una foto, video o audio de "ver una vez": responde con .vermas',
  async ejecutar(sock, m, ctx) {
    const medio = buscarMedio(m, ctx.jid)
    if (!medio || !['imageMessage', 'videoMessage', 'audioMessage'].includes(medio.tipo)) return ctx.responder(mal(`Responde a una foto, video o audio de "ver una vez" con ${ctx.prefijo}vermas.`))
    if (!tomarTurno(ctx.numero)) return ctx.responder(mal('Una a la vez, ¿sí?'))
    try {
      const archivo = await descargar(sock, medio)
      const pie = medio.nodo.caption ? `👁️ ${medio.nodo.caption}` : '👁️ Aquí está'
      if (medio.tipo === 'imageMessage') await ctx.enviar({ image: archivo, caption: pie }, { quoted: m })
      else if (medio.tipo === 'videoMessage') await ctx.enviar({ video: archivo, caption: pie }, { quoted: m })
      else await ctx.enviar({ audio: archivo, mimetype: medio.nodo.mimetype || 'audio/ogg; codecs=opus', ptt: !!medio.nodo.ptt }, { quoted: m })
    } catch (error) {
      console.error(`vermas: ${error.message}`)
      await ctx.responder(mal(`No pude abrirlo (•́︵•̀)\n🔎 ${String(error.message).split('\n')[0].slice(0, 120)}\nSi ya se abrió o expiró, WhatsApp no deja bajarlo.`))
    } finally { soltarTurno(ctx.numero) }
  }
}

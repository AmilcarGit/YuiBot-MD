// Código Oficial de YuiBot-MD.by AmilcarGit
import { evogb } from '../../nucleo/evogb.js'
import { dice, mal } from '../../estilo/index.js'

export default {
  nombre: 'waifu',
  alias: ['chica'],
  categoria: 'juegos',
  ayuda: 'Una imagen anime al azar',
  async ejecutar(sock, m, ctx) {
    try {
      const r = await evogb('/anime/waifu')
      if (!r.buffer) throw new Error('respuesta sin imagen')
      await ctx.enviar({ image: r.buffer, caption: '🌸 Tu waifu～' }, { quoted: m })
    } catch (error) {
      console.error(`waifu: ${error.message}`)
      await ctx.responder(mal(dice('fallo')))
    }
  }
}

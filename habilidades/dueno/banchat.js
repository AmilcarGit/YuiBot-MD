// Código Oficial de YuiBot-MD.by AmilcarGit
import { ok } from '../../estilo/index.js'

export default {
  nombre: 'banchat',
  alias: ['bloquearchat'],
  categoria: 'dueno',
  soloDueno: true,
  ayuda: 'El bot deja de responder en este chat: .banchat · para volver: .banchat off',
  async ejecutar(sock, m, ctx) {
    const volver = /^(off|no|quitar|desbanear)$/i.test(ctx.args[0] || '')
    if (volver) { delete ctx.chat.baneado; return ctx.responder(ok('✅ Vuelvo a responder en este chat.')) }
    ctx.chat.baneado = true
    await ctx.responder(ok(`🔇 Dejo de responder aquí (solo el dueño puede usarme).\nPara volver: ${ctx.prefijo}banchat off`))
  }
}

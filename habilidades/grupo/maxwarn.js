// Código Oficial de YuiBot-MD.by AmilcarGit
import { mal, ok } from '../../estilo/index.js'
import { MAX_PERMITIDO, fijarMaximo, maximo } from '../../nucleo/advertencias.js'

export default {
  nombre: 'maxwarn',
  alias: ['maxadvertencias', 'limitewarn'],
  categoria: 'grupo',
  soloGrupo: true,
  soloAdmin: true,
  ayuda: 'Fija cuántas advertencias echan a alguien del grupo (1 a 10)',
  async ejecutar(sock, m, ctx) {
    if (!ctx.args[0]) return ctx.responder(ok(`El máximo actual es ${maximo(ctx.chat)}. Cámbialo con ${ctx.prefijo}maxwarn 1-${MAX_PERMITIDO}`))
    try { await ctx.responder(ok(`Listo: con ${fijarMaximo(ctx.chat, ctx.args[0])} advertencias, la persona sale del grupo.`)) } catch (error) { await ctx.responder(mal(error.message)) }
  }
}

// Código Oficial de YuiBot-MD.by AmilcarGit
import { mal, ok } from '../../estilo/index.js'
import { botEsAdmin } from './_comun.js'

export default {
  nombre: 'setdesc',
  alias: ['descgrupo'],
  categoria: 'grupo',
  soloGrupo: true,
  soloAdmin: true,
  ayuda: 'Cambia la descripción del grupo: .setdesc texto',
  async ejecutar(sock, m, ctx) {
    const texto = ctx.args.join(' ').trim()
    if (!texto) return ctx.responder(mal(`Escribe la descripción: ${ctx.prefijo}setdesc Reglas del grupo…`))
    if (texto.length > 2000) return ctx.responder(mal('La descripción puede tener hasta 2000 letras.'))
    const meta = await sock.groupMetadata(ctx.jid)
    if (!botEsAdmin(sock, meta)) return ctx.responder(mal('Necesito ser admin del grupo para hacer eso.'))
    await sock.groupUpdateDescription(ctx.jid, texto)
    await ctx.responder(ok('📝 Descripción actualizada.'))
  }
}

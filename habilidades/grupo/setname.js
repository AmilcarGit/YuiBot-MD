// Código Oficial de YuiBot-MD.by AmilcarGit
import { mal, ok } from '../../estilo/index.js'
import { botEsAdmin } from './_comun.js'

export default {
  nombre: 'setname',
  alias: ['nombregrupo'],
  categoria: 'grupo',
  soloGrupo: true,
  soloAdmin: true,
  ayuda: 'Cambia el nombre del grupo: .setname nombre nuevo',
  async ejecutar(sock, m, ctx) {
    const nombre = ctx.args.join(' ').trim()
    if (!nombre) return ctx.responder(mal(`Escribe el nombre: ${ctx.prefijo}setname Mi grupo`))
    if (nombre.length > 100) return ctx.responder(mal('El nombre puede tener hasta 100 letras.'))
    const meta = await sock.groupMetadata(ctx.jid)
    if (!botEsAdmin(sock, meta)) return ctx.responder(mal('Necesito ser admin del grupo para hacer eso.'))
    await sock.groupUpdateSubject(ctx.jid, nombre)
    await ctx.responder(ok(`✏️ Nombre cambiado a *${nombre}*`))
  }
}

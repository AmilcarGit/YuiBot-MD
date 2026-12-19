// Código Oficial de YuiBot-MD.by AmilcarGit
import { mal } from '../../estilo/index.js'
import { botEsAdmin } from './_comun.js'

export default {
  nombre: 'link',
  alias: ['enlace', 'linkgrupo'],
  categoria: 'grupo',
  soloGrupo: true,
  soloAdmin: true,
  ayuda: 'Muestra el enlace de invitación del grupo',
  async ejecutar(sock, m, ctx) {
    const meta = await sock.groupMetadata(ctx.jid)
    if (!botEsAdmin(sock, meta)) return ctx.responder(mal('Necesito ser admin del grupo para dar el enlace.'))
    const codigo = await sock.groupInviteCode(ctx.jid)
    await ctx.responder(`🔗 *${meta.subject}*\nhttps://chat.whatsapp.com/${codigo}`)
  }
}

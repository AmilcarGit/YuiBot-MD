// Código Oficial de YuiBot-MD.by AmilcarGit
import { mal } from '../../estilo/index.js'
import { botEsAdmin } from './_comun.js'

export default {
  nombre: 'resetlink',
  alias: ['revocar', 'nuevolink'],
  categoria: 'grupo',
  soloGrupo: true,
  soloAdmin: true,
  ayuda: 'Anula el enlace del grupo y crea uno nuevo',
  async ejecutar(sock, m, ctx) {
    const meta = await sock.groupMetadata(ctx.jid)
    if (!botEsAdmin(sock, meta)) return ctx.responder(mal('Necesito ser admin del grupo para hacer eso.'))
    const codigo = await sock.groupRevokeInvite(ctx.jid)
    await ctx.responder(`♻️ El enlace anterior ya no sirve. Nuevo enlace:\nhttps://chat.whatsapp.com/${codigo}`)
  }
}

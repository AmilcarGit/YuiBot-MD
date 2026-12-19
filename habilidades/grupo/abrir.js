// Código Oficial de YuiBot-MD.by AmilcarGit
import { mal, ok } from '../../estilo/index.js'
import { botEsAdmin } from './_comun.js'
import { cancelarCierre } from './cerrar.js'

export default {
  nombre: 'abrir',
  alias: ['abrirgrupo'],
  categoria: 'grupo',
  soloGrupo: true,
  soloAdmin: true,
  ayuda: 'Deja que todos escriban en el grupo',
  async ejecutar(sock, m, ctx) {
    const meta = await sock.groupMetadata(ctx.jid)
    if (!botEsAdmin(sock, meta)) return ctx.responder(mal('Necesito ser admin del grupo para hacer eso.'))
    cancelarCierre(ctx.jid)
    await sock.groupSettingUpdate(ctx.jid, 'not_announcement')
    await ctx.responder(ok('🔓 Grupo abierto: todos pueden escribir.'))
  }
}

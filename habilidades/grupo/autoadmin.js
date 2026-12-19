// Código Oficial de YuiBot-MD.by AmilcarGit
import { mal, ok } from '../../estilo/index.js'
import { soloNumero } from '../../nucleo/utiles.js'
import { botEsAdmin } from './_comun.js'

export default {
  nombre: 'autoadmin',
  alias: ['darmeadmin'],
  categoria: 'dueno',
  soloDueno: true,
  soloGrupo: true,
  ayuda: 'El dueño se hace admin del grupo (el bot debe ser admin)',
  async ejecutar(sock, m, ctx) {
    const meta = await sock.groupMetadata(ctx.jid)
    if (!botEsAdmin(sock, meta)) return ctx.responder(mal('Necesito ser admin del grupo para hacer eso.'))
    const yo = meta.participants.find(p => [p.id, p.lid, p.phoneNumber].some(x => x && soloNumero(x) === ctx.numero))
    if (!yo) return ctx.responder(mal('No te encuentro en la lista del grupo.'))
    if (yo.admin) return ctx.responder(ok('👑 Ya eres admin de este grupo.'))
    await sock.groupParticipantsUpdate(ctx.jid, [yo.id], 'promote')
    await ctx.responder(ok('👑 Listo: ahora eres admin.'))
  }
}

// Código Oficial de YuiBot-MD.by AmilcarGit
import { caja } from '../../estilo/index.js'

/** Reparte los participantes en creador y admins; el resto no entra. */
export function separarAdmins(participantes) {
  return {
    creadores: participantes.filter(p => p.admin === 'superadmin'),
    admins: participantes.filter(p => p.admin === 'admin')
  }
}

export default {
  nombre: 'admins',
  alias: ['administradores', 'staff'],
  categoria: 'grupo',
  soloGrupo: true,
  ayuda: 'Lista quién administra el grupo',
  async ejecutar(sock, m, ctx) {
    const meta = await sock.groupMetadata(ctx.jid)
    const { creadores, admins } = separarAdmins(meta.participants)
    const todos = [...creadores, ...admins]
    const etiqueta = p => `@${p.id.split('@')[0]}`
    await ctx.enviar({
      text: caja(`Admins · ${todos.length}`, [
        `👥 ${meta.subject} · ${meta.participants.length} miembros`,
        ...creadores.map(p => `👑 ${etiqueta(p)}`),
        ...admins.map(p => `⚔️ ${etiqueta(p)}`),
        !todos.length && 'Este grupo no tiene admins.'
      ]),
      mentions: todos.map(p => p.id)
    }, { quoted: m })
  }
}

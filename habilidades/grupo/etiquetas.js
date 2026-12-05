// Código Oficial de YuiBot-MD.by AmilcarGit
import { caja, mal } from '../../estilo/index.js'

export default {
  nombre: 'etiquetas',
  alias: ['tags', 'roles', 'labels'],
  categoria: 'grupo',
  soloGrupo: true,
  ayuda: 'Lista las etiquetas de miembro que WhatsApp ha avisado en este grupo',
  async ejecutar(sock, m, ctx) {
    const lista = Object.entries(ctx.chat.etiquetas || {}).sort((a, b) => b[1].fecha - a[1].fecha)
    if (!lista.length) return ctx.responder(mal('Aún no he visto etiquetas en este grupo. Las voy guardando cuando alguien cambia la suya.'))
    await ctx.enviar({
      text: caja(`Etiquetas (${lista.length})`, lista.slice(0, 40).map(([numero, { etiqueta }]) => `🏷️ @${numero} → ${etiqueta}`), { emoji: '🏷️' }),
      mentions: lista.slice(0, 40).map(([numero]) => `${numero}@s.whatsapp.net`)
    }, { quoted: m })
  }
}

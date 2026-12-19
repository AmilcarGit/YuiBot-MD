// Código Oficial de YuiBot-MD.by AmilcarGit
import { mal, ok } from '../../estilo/index.js'
import { botEsAdmin } from './_comun.js'

const UNIDADES = { s: 1000, m: 60000, h: 3600000 }
const MAX_MS = 24 * 3600000
const pendientes = new Map()

/** "30s", "10m", "2h" (o "10 minutos") → milisegundos; null si no se entiende. */
export function duracion(texto) {
  const m = /^(\d+)\s*(s|seg\w*|m|min\w*|h|hora\w*)$/i.exec(String(texto || '').trim())
  if (!m) return null
  const ms = Number(m[1]) * UNIDADES[m[2][0].toLowerCase()]
  return ms > 0 && ms <= MAX_MS ? ms : null
}

export function cancelarCierre(jid) {
  clearTimeout(pendientes.get(jid))
  pendientes.delete(jid)
}

export default {
  nombre: 'cerrar',
  alias: ['cerrargrupo', 'silencio'],
  categoria: 'grupo',
  soloGrupo: true,
  soloAdmin: true,
  ayuda: 'Solo admins escriben: .cerrar · .cerrar 10m (se abre solo, máx. 24h)',
  async ejecutar(sock, m, ctx) {
    const texto = ctx.args.join(' ')
    const ms = texto ? duracion(texto) : 0
    if (ms === null) return ctx.responder(mal(`Tiempo no válido. Ejemplos: ${ctx.prefijo}cerrar · ${ctx.prefijo}cerrar 30s · ${ctx.prefijo}cerrar 10m · ${ctx.prefijo}cerrar 2h`))
    const meta = await sock.groupMetadata(ctx.jid)
    if (!botEsAdmin(sock, meta)) return ctx.responder(mal('Necesito ser admin del grupo para hacer eso.'))
    cancelarCierre(ctx.jid)
    await sock.groupSettingUpdate(ctx.jid, 'announcement')
    if (!ms) return ctx.responder(ok(`🔒 Grupo cerrado: solo admins escriben. Para abrirlo: ${ctx.prefijo}abrir`))
    // Si el bot se reinicia antes, el grupo se queda cerrado: .abrir lo reabre.
    const reloj = setTimeout(async () => {
      pendientes.delete(ctx.jid)
      try {
        await sock.groupSettingUpdate(ctx.jid, 'not_announcement')
        await ctx.enviar({ text: ok('🔓 Pasó el tiempo: el grupo se abrió de nuevo.') })
      } catch { /* sin permisos o ya no está en el grupo */ }
    }, ms)
    reloj.unref?.()
    pendientes.set(ctx.jid, reloj)
    await ctx.responder(ok(`🔒 Grupo cerrado por ${texto}. Se abre solo.`))
  }
}

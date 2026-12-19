// Código Oficial de YuiBot-MD.by AmilcarGit
import { caja, mal } from '../../estilo/index.js'

/** Código de invitación de un enlace de canal (whatsapp.com/channel/XXXX) o el código suelto; '' si no es uno. */
export function codigoDeCanal(texto) {
  const t = String(texto || '').trim()
  const m = /whatsapp\.com\/channel\/([A-Za-z0-9_-]{10,})/i.exec(t) || /^([A-Za-z0-9_-]{16,})$/.exec(t)
  return m ? m[1] : ''
}

export default {
  nombre: 'getcanal',
  alias: ['infocanal', 'idcanal'],
  categoria: 'dueno',
  soloDueno: true,
  ayuda: 'Datos de un canal de WhatsApp: .getcanal enlace',
  async ejecutar(sock, m, ctx) {
    const codigo = codigoDeCanal(ctx.args.join(' '))
    if (!codigo) return ctx.responder(mal(`Pasa el enlace del canal: ${ctx.prefijo}getcanal https://whatsapp.com/channel/…`))
    if (typeof sock.newsletterMetadata !== 'function') return ctx.responder(mal('Esta versión de la librería no puede leer canales.'))
    try {
      const c = await sock.newsletterMetadata('invite', codigo)
      if (!c) return ctx.responder(mal('No encontré ese canal.'))
      const nombre = c.name || c.thread_metadata?.name?.text
      const suscriptores = c.subscribers ?? c.thread_metadata?.subscribers_count
      await ctx.responder(caja('Canal', [`📛 ${nombre || '—'}`, `🆔 ${c.id}`, suscriptores != null && `👥 ${Number(suscriptores).toLocaleString('es-PE')} suscriptores`]))
    } catch (error) {
      await ctx.responder(mal(`No pude leer el canal: ${error.message}`))
    }
  }
}

// Código Oficial de YuiBot-MD.by AmilcarGit
import { mal } from '../../estilo/index.js'
import { leerFecha } from '../../nucleo/fechas.js'
import { ZONA } from '../../estilo/temas.js'

export default {
  nombre: 'evento',
  alias: ['event', 'quedada'],
  categoria: 'grupo',
  ayuda: 'Crea un evento del grupo: .evento Reunión | viernes 8pm | lugar (opcional)',
  async ejecutar(sock, m, ctx) {
    if (!ctx.jid.endsWith('@g.us')) return ctx.responder(mal('Los eventos se crean en grupos.'))
    const [nombre, cuando, lugar] = ctx.args.join(' ').split('|').map(x => x.trim())
    const f = cuando ? leerFecha(cuando) : null
    if (!nombre || !f) return ctx.responder(mal(`Dime el nombre y cuándo: ${ctx.prefijo}evento Reunión | viernes 8pm\nEntiendo: hoy, mañana, lunes…, 25/12 y horas como 8pm o 20:30.`))
    try {
      await ctx.enviar({ event: { name: nombre.slice(0, 100), startDate: f.fecha, ...(lugar ? { description: `📍 ${lugar.slice(0, 200)}` } : {}), extraGuestsAllowed: false } }, { quoted: m })
    } catch (error) {
      console.error(`evento: ${error.message}`)
      const cuandoTexto = new Intl.DateTimeFormat('es-PE', { dateStyle: 'full', timeStyle: 'short', timeZone: ZONA }).format(f.fecha)
      await ctx.responder([`📅 *${nombre}*`, `🕒 ${cuandoTexto}`, lugar && `📍 ${lugar}`].filter(Boolean).join('\n'))
    }
  }
}

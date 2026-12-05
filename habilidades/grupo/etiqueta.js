// Código Oficial de YuiBot-MD.by AmilcarGit
import { caja, mal, ok } from '../../estilo/index.js'
import { limpiarEtiqueta, MAX_ETIQUETA, ponerEtiqueta, puedePonerEtiqueta } from '../../nucleo/etiquetas.js'

export default {
  nombre: 'etiqueta',
  alias: ['tag', 'rol', 'label'],
  categoria: 'grupo',
  soloGrupo: true,
  soloAdmin: true,
  ayuda: 'Pone la etiqueta del bot en este grupo: .etiqueta Asistente (borrar para quitarla)',
  async ejecutar(sock, m, ctx) {
    const entrada = ctx.args.join(' ').trim()
    if (!entrada) {
      return ctx.responder(caja('Etiqueta del bot', [
        `🏷️ ${ctx.prefijo}etiqueta Asistente`,
        `🧹 ${ctx.prefijo}etiqueta borrar`,
        `📏 Hasta ${MAX_ETIQUETA} letras, con emojis si quieres.`,
        '💡 Es la etiqueta de WhatsApp junto al nombre del bot en este grupo.'
      ], { emoji: '🏷️' }))
    }
    if (!puedePonerEtiqueta(sock)) return ctx.responder(mal('Esta versión de la librería de WhatsApp todavía no permite etiquetas de miembro.'))
    const borrar = /^(borrar|quitar|eliminar|limpiar|off)$/i.test(entrada)
    const texto = borrar ? '' : limpiarEtiqueta(entrada)
    if (!borrar && !texto) return ctx.responder(mal('Esa etiqueta quedó vacía; escribe algo con letras.'))
    try {
      await ponerEtiqueta(sock, ctx.jid, texto)
      await ctx.responder(ok(borrar ? 'Etiqueta eliminada.' : `Etiqueta puesta: ${texto}${limpiarEtiqueta(entrada) !== entrada ? ` (la recorté a ${MAX_ETIQUETA} letras)` : ''}`))
    } catch (error) {
      console.error(`etiqueta: ${error.message}`)
      await ctx.responder(mal(`No pude poner la etiqueta (•́︵•̀)\n🔎 ${String(error.message).split('\n')[0].slice(0, 120)}`))
    }
  }
}

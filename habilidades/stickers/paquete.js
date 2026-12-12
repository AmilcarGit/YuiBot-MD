// Código Oficial de YuiBot-MD.by AmilcarGit
import { caja, mal, ok } from '../../estilo/index.js'

const limpiar = (t, max) => String(t || '').replace(/\s+/g, ' ').trim().slice(0, max)

export default {
  nombre: 'paquete',
  alias: ['packname', 'autorsticker', 'miautor'],
  categoria: 'stickers',
  ayuda: 'Tu nombre de paquete y autor en tus stickers: .paquete Nombre | Autor',
  async ejecutar(sock, m, ctx) {
    const texto = ctx.args.join(' ').trim()
    const actual = ctx.usuario.paquete
    if (!texto) {
      return ctx.responder(caja('Paquete de stickers', [
        actual?.pack || actual?.autor ? `📦 Paquete: ${actual.pack || 'automático'}\n✍️ Autor: ${actual.autor || 'automático'}` : 'Aún usas el paquete automático de Yui.',
        '',
        `Cámbialo: ${ctx.prefijo}paquete Mi paquete | Mi nombre`,
        `Quitarlo: ${ctx.prefijo}paquete borrar`
      ], { emoji: '📦' }))
    }
    if (/^(borrar|quitar|reset|auto)$/i.test(texto)) { delete ctx.usuario.paquete; return ctx.responder(ok('Listo, vuelves al paquete automático.')) }
    const [pack, autor] = texto.split('|').map(x => limpiar(x, 60))
    if (!pack && !autor) return ctx.responder(mal(`Escribe el nombre: ${ctx.prefijo}paquete Mi paquete | Mi nombre`))
    ctx.usuario.paquete = { pack: limpiar(pack, 60), autor: limpiar(autor, 40) }
    await ctx.responder(ok(`Guardado. Tus próximos stickers dirán:\n📦 ${ctx.usuario.paquete.pack || 'automático'}\n✍️ ${ctx.usuario.paquete.autor || 'automático'}`))
  }
}

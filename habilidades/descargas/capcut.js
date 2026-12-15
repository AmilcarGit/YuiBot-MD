// Código Oficial de YuiBot-MD.by AmilcarGit
import { mal } from '../../estilo/index.js'
import { capcutZorvyn, esEnlaceCapcut, motivo, soltar, tomar } from '../../nucleo/descargas.js'

export default {
  nombre: 'capcut',
  alias: ['cc', 'plantilla'],
  categoria: 'descargas',
  ayuda: 'Descarga de plantillas de CapCut: .capcut https://www.capcut.com/...',
  async ejecutar(sock, m, ctx) {
    const enlace = String(ctx.args[0] || '').trim()
    if (!esEnlaceCapcut(enlace)) return ctx.responder(mal(`Pega el enlace de una plantilla de CapCut: ${ctx.prefijo}capcut https://www.capcut.com/template-detail/...`))
    if (!tomar(ctx.numero)) return ctx.responder(mal('Todavía estoy con tu pedido anterior, espera un poquito (>﹏<)'))
    try {
      await ctx.responder('🎞️ Buscando tu plantilla de CapCut…')
      const r = await capcutZorvyn(enlace)
      const pie = ['🎞️ CapCut', r.autor && `👤 ${r.autor}`, r.titulo, [r.calidad, r.segundos && `${r.segundos}s`].filter(Boolean).join(' · ')].filter(Boolean).join('\n')
      try { await ctx.enviar({ video: { url: r.url }, mimetype: 'video/mp4', caption: pie }, { quoted: m }) }
      catch { await ctx.enviar({ document: { url: r.url }, mimetype: 'video/mp4', fileName: `${(r.titulo || 'capcut').slice(0, 50)}.mp4`, caption: pie }, { quoted: m }) }
    } catch (error) {
      console.error(`capcut: ${error.message}`)
      await ctx.responder(mal(`No pude bajar esa plantilla (•́︵•̀)\n🔎 ${motivo(error)}\nRevisa que el enlace sea de una plantilla pública.`))
    } finally { soltar(ctx.numero) }
  }
}

// Código Oficial de YuiBot-MD.by AmilcarGit
import { buscarYoutube, cnvYoutube, ytvideoYui, zorvynArchivo, esEnlaceYoutube, ytmp4, ytmp4Local, limpiarLocal, soltar, tomar } from '../../nucleo/descargas.js'
import { iniciarProgreso } from '../../nucleo/progreso.js'
import fs from 'fs'
import { motivo } from '../../nucleo/descargas.js'
import { dice, mal } from '../../estilo/index.js'
import { conBotones } from '../../nucleo/botones.js'

export default {
  nombre: 'ytmp4',
  alias: ['video', 'mp4'],
  categoria: 'descargas',
  ayuda: 'Descarga un video de YouTube (hasta 500 MB): enlace o nombre',
  async ejecutar(sock, m, ctx) {
    let enlace = ctx.args[0]
    const consulta = esEnlaceYoutube(enlace) ? '' : ctx.args.join(' ').trim()
    if (!esEnlaceYoutube(enlace) && !consulta) return ctx.responder(mal(dice('descargaUso', { uso: `${ctx.prefijo}ytmp4 enlace de YouTube o nombre del video` })))
    if (!tomar(ctx.numero)) return ctx.responder(mal(dice('descargaOcupada')))
    let espera
    try {
      espera = await iniciarProgreso(ctx, dice('descargaEspera'))
      // 1) yt-dlp en esta máquina (si está instalado); 2) las APIs.
      let local = null
      try { if (!consulta) local = await ytmp4Local(enlace) } catch (error) { console.error(`ytmp4 local: ${error.message}`) }
      if (local) {
        try {
          const pie = local.titulo ? `🎬 ${local.titulo}` : '🎬'
          const archivo = fs.readFileSync(local.archivo)
          try { await ctx.enviar({ video: archivo, mimetype: 'video/mp4', caption: pie }, { quoted: m }) }
          catch { await ctx.enviar({ document: archivo, mimetype: 'video/mp4', fileName: `${(local.titulo || 'video').slice(0, 60)}.mp4` }, { quoted: m }) }
        } finally { limpiarLocal(local) }
        return
      }
      if (!ctx.web) {
        try {
          // Hasta 500 MB: se baja a disco y, si pasa de 60 MB, se manda como documento (WhatsApp lo permite).
          const z = await zorvynArchivo({ enlace: consulta ? undefined : enlace, consulta })
          try {
            const pie = z.titulo ? `🎬 ${z.titulo}` : '🎬'
            if (z.bytes <= 60 * 1024 * 1024) {
              try { await ctx.enviar({ video: { url: z.archivo }, mimetype: 'video/mp4', caption: pie }, { quoted: m }); return } catch (error) { console.error(`zorvyn video como video: ${error.message}`) }
            }
            await ctx.enviar({ document: { url: z.archivo }, mimetype: 'video/mp4', fileName: `${(z.titulo || 'video').slice(0, 60)}.mp4`, caption: pie }, { quoted: m })
            return
          } finally { fs.rmSync(z.archivo, { force: true }) }
        } catch (error) { console.error(`zorvyn video: ${error.message}`) }
      }
      if (consulta) {
        // /api/video falló: se busca el video y se sigue por enlace (otras rutas).
        const [primero] = await buscarYoutube(consulta, 1).catch(() => [])
        if (!primero?.url) throw new Error('No encontré ese video; prueba con el enlace.')
        enlace = primero.url
        if (!ctx.web) {
          try {
            const z = await zorvynArchivo({ enlace })
            try {
              const pie = z.titulo ? `🎬 ${z.titulo}` : '🎬'
              if (z.bytes <= 60 * 1024 * 1024) { try { await ctx.enviar({ video: { url: z.archivo }, mimetype: 'video/mp4', caption: pie }, { quoted: m }); return } catch {} }
              await ctx.enviar({ document: { url: z.archivo }, mimetype: 'video/mp4', fileName: `${(z.titulo || 'video').slice(0, 60)}.mp4`, caption: pie }, { quoted: m })
              return
            } finally { fs.rmSync(z.archivo, { force: true }) }
          } catch (error) { console.error(`zorvyn video (enlace): ${error.message}`) }
        }
      }
      let v
      try { v = await ytmp4(enlace) } catch (errorApis) {
        console.error(`ytmp4 apis: ${errorApis.message}`)
        // Respaldo 1: YuiApi entrega el archivo. En la web va dentro de la respuesta (cabe poco: ~3 MB); en WhatsApp hasta 60 MB.
        const limite = ctx.web ? 3 * 1024 * 1024 : 60 * 1024 * 1024
        let archivo = null
        try { archivo = await ytvideoYui(enlace, { maxBytes: limite }) } catch (errorYui) {
          console.error(`ytmp4 yuiapi: ${errorYui.message}`)
          if (ctx.web) throw new Error(/pesa demasiado/.test(errorYui.message) ? 'Ese video pesa demasiado para verlo aquí; pídelo desde WhatsApp.' : errorApis.message)
        }
        let titulo = ''
        // Respaldo 2 (solo WhatsApp): CNV.
        if (!archivo) { const c = await cnvYoutube(enlace, 'mp4', { maxBytes: limite }); archivo = c.buffer; titulo = c.titulo || '' }
        const pie = titulo ? `🎬 ${titulo}` : '🎬'
        try { await ctx.enviar({ video: archivo, mimetype: 'video/mp4', caption: pie }, { quoted: m }) }
        catch { await ctx.enviar({ document: archivo, mimetype: 'video/mp4', fileName: `${(titulo || 'video').slice(0, 60)}.mp4` }, { quoted: m }) }
        return
      }
      const pie = v.titulo ? `🎬 ${v.titulo}` : '🎬'
      try {
        await ctx.enviar({ video: { url: v.url }, mimetype: 'video/mp4', caption: pie }, { quoted: m })
      } catch {
        // Si pesa demasiado para verse como video, se manda como archivo.
        await ctx.enviar({ document: { url: v.url }, mimetype: 'video/mp4', fileName: `${(v.titulo || 'video').slice(0, 60)}.mp4` }, { quoted: m })
      }
    } catch (error) {
      console.error(`ytmp4: ${error.message}`)
      // Si el video no sale, se ofrece el audio, que casi siempre funciona.
      await conBotones(ctx, mal(`${dice('descargaFallo')}\n\n🔎 ${motivo(error)}`), [{ texto: '🎵 Mejor el audio', cmd: `ytmp3 ${enlace}` }])
    } finally { await espera?.fin(); soltar(ctx.numero) }
  }
}

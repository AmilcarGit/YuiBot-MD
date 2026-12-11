// Código Oficial de YuiBot-MD.by AmilcarGit
// Envío de audio; si pesa demasiado para reproducirse, va como archivo.
import ajustes from '../../ajustes.js'
import { cnvYoutube, ytaudioLocal, ytaudioYui, ytmp3 } from '../../nucleo/descargas.js'
const mimeDe = url => {
  try { const m = new URL(url).searchParams.get('mime'); if (/^audio\/(mp4|mpeg)$/.test(m || '')) return m } catch {}
  return 'audio/mpeg'
}

export async function enviarAudio(ctx, url, titulo) {
  try {
    await ctx.enviar({ audio: { url }, mimetype: mimeDe(url) }, { quoted: ctx.m })
  } catch {
    await ctx.enviar({ document: { url }, mimetype: 'audio/mpeg', fileName: `${String(titulo).slice(0, 60)}.mp3` }, { quoted: ctx.m })
  }
}

/** Audio como archivo de YuiApi (Buffer); si falla, sigue el camino por enlace. */
export async function enviarAudioBuffer(ctx, buffer, titulo) {
  try {
    await ctx.enviar({ audio: buffer, mimetype: 'audio/mpeg' }, { quoted: ctx.m })
  } catch {
    await ctx.enviar({ document: buffer, mimetype: 'audio/mpeg', fileName: `${String(titulo).slice(0, 60)}.mp3` }, { quoted: ctx.m })
  }
}

/** Obtiene y envía el audio: YuiApi (archivo), yt-dlp local, CNV (archivo) y, si no se puede, por enlace (Nexora / YOSOYO). */
export async function entregarAudio(ctx, enlace, titulo) {
  let buffer = null
  try { buffer = await ytaudioYui(enlace) } catch (error) { console.error(`ytaudio: ${error.message}`) }
  if (buffer) return enviarAudioBuffer(ctx, buffer, titulo)
  try {
    const local = await ytaudioLocal(enlace, { maxBytes: ajustes.maxAudioBytes })
    if (local) return await enviarAudioBuffer(ctx, local.buffer, titulo || local.titulo)
  } catch (error) { console.error(`ytaudio local: ${error.message}`) }
  try {
    const c = await cnvYoutube(enlace, 'mp3', { maxBytes: ajustes.maxAudioBytes })
    return await ctx.enviar({ audio: c.buffer, mimetype: c.mimetype }, { quoted: ctx.m })
  } catch (error) { console.error(`cnv audio: ${error.message}`) }
  return enviarAudio(ctx, await ytmp3(enlace), titulo)
}

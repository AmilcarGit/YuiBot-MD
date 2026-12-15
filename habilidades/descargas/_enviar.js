// Código Oficial de YuiBot-MD.by AmilcarGit
// Envío de audio; si pesa demasiado para reproducirse, va como archivo.
import ajustes from '../../ajustes.js'
import { cnvYoutube, ytaudioLocal, ytaudioYui, ytmp3, zorvynYoutube } from '../../nucleo/descargas.js'
const mimeDe = url => {
  try { const m = new URL(url).searchParams.get('mime'); if (/^audio\/(mp4|mpeg)$/.test(m || '')) return m } catch {}
  return 'audio/mpeg'
}

/** Baja el archivo aquí (con cabeceras de navegador) para no depender de que WhatsApp lo pida desde otra IP. */
export async function bajarArchivo(url, maxBytes = ajustes.maxAudioBytes || 16 * 1024 * 1024) {
  const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/124 Mobile Safari/537.36', Accept: '*/*', Referer: 'https://www.youtube.com/' }, redirect: 'follow', signal: AbortSignal.timeout(45000) })
  if (!r.ok) throw new Error(`descarga ${r.status}`)
  if (Number(r.headers.get('content-length') || 0) > maxBytes) throw new Error('el audio pesa demasiado')
  const buffer = Buffer.from(await r.arrayBuffer())
  if (!buffer.length || buffer.length > maxBytes) throw new Error('audio vacío o demasiado pesado')
  return buffer
}

export async function enviarAudio(ctx, url, titulo) {
  let buffer = null
  try { buffer = await bajarArchivo(url) } catch (error) { console.error(`bajar audio: ${error.message}`) }
  const origen = buffer || { url }
  try {
    await ctx.enviar({ audio: origen, mimetype: mimeDe(url) }, { quoted: ctx.m })
  } catch {
    await ctx.enviar({ document: origen, mimetype: 'audio/mpeg', fileName: `${String(titulo).slice(0, 60)}.mp3` }, { quoted: ctx.m })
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
    const z = await zorvynYoutube(enlace, 'audio', { maxBytes: ajustes.maxAudioBytes })
    return await enviarAudioBuffer(ctx, z.buffer, titulo || z.titulo)
  } catch (error) { console.error(`zorvyn audio: ${error.message}`) }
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

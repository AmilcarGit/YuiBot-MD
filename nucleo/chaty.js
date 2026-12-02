// Código Oficial de YuiBot-MD.by AmilcarGit
// Modo Chaty: Chaty solo tiene texto, fotos y stickers (con un tope de ~135 KB por imagen). Este adaptador envuelve sock.sendMessage
// para que el resto del bot (que piensa en WhatsApp) no se rompa: quita botones, comprime fotos y stickers, y avisa lo que Chaty no admite.
import { execFile } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { infoAnimacion } from './webpAnim.js'

export const MAX_IMAGEN = 128 * 1024 // la librería rechaza ~135 KB: se deja margen
export const MAX_TEXTO = 1500 // Chaty rechaza los mensajes muy largos ("Mensaje vacío o muy largo"): se parten en varios
const CAMPOS_BOTONES = ['buttons', 'footer', 'templateButtons', 'sections', 'buttonText', 'listType', 'buttonsFormat', 'interactiveButtons', 'viewOnce']
const NO_SOPORTADO = {
  video: ['🎬', 'video'], audio: ['🎧', 'audio'], document: ['📎', 'archivos'], ptv: ['🎬', 'video']
}

const ffmpeg = args => new Promise((resolver, rechazar) => execFile('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', ...args], { timeout: 60000 }, error => (error ? rechazar(error) : resolver())))

async function conTemporal(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'yui-chaty-'))
  try { return await fn(dir) } finally { fs.rmSync(dir, { recursive: true, force: true }) }
}

const tipoDe = b => (b[0] === 0x89 && b[1] === 0x50 ? 'png' : b[0] === 0xFF && b[1] === 0xD8 ? 'jpeg' : b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP' ? 'webp' : null)

/** Foto → JPG/PNG/WebP de hasta `max` bytes (reduce tamaño y calidad hasta que quepa). */
export async function aFotoLiviana(buffer, max = MAX_IMAGEN) {
  const tipo = tipoDe(buffer)
  if (tipo && buffer.length <= max) return buffer
  return conTemporal(async dir => {
    const origen = path.join(dir, 'entrada'); fs.writeFileSync(origen, buffer)
    for (const lado of [960, 720, 560, 420, 300, 200]) {
      for (const q of [6, 12, 20, 28]) {
        const salida = path.join(dir, `s${lado}_${q}.jpg`)
        await ffmpeg(['-i', origen, '-frames:v', '1', '-vf', `scale='min(${lado},iw)':'min(${lado},ih)':force_original_aspect_ratio=decrease`, '-q:v', String(q), salida])
        const resultado = fs.readFileSync(salida)
        if (resultado.length <= max) return resultado
      }
    }
    throw new Error('No pude reducir la foto lo suficiente para Chaty.')
  })
}

/** Sticker → WebP de hasta `max` bytes. Los animados no se pueden recomprimir sin decodificarlos: si no caben, se avisa. */
export async function aStickerLiviano(buffer, max = MAX_IMAGEN) {
  if (tipoDe(buffer) === 'webp' && buffer.length <= max) return buffer
  if (tipoDe(buffer) === 'webp' && infoAnimacion(buffer).animado) throw new Error('Ese sticker animado pesa demasiado para Chaty (máx. 128 KB).')
  return conTemporal(async dir => {
    const origen = path.join(dir, 'entrada'); fs.writeFileSync(origen, buffer)
    for (const lado of [512, 384, 256]) {
      for (const q of [70, 50, 32, 18]) {
        const salida = path.join(dir, `s${lado}_${q}.webp`)
        await ffmpeg(['-i', origen, '-frames:v', '1', '-vf', `scale=${lado}:${lado}:force_original_aspect_ratio=decrease,format=rgba`, '-c:v', 'libwebp', '-q:v', String(q), '-compression_level', '6', salida])
        const resultado = fs.readFileSync(salida)
        if (resultado.length <= max) return resultado
      }
    }
    throw new Error('No pude reducir el sticker lo suficiente para Chaty.')
  })
}

async function bytesDe(fuente) {
  if (Buffer.isBuffer(fuente)) return fuente
  const url = fuente?.url
  if (typeof url === 'string' && /^data:/.test(url)) return Buffer.from(url.split(',')[1] || '', 'base64')
  if (typeof url === 'string' && /^https?:\/\//i.test(url)) {
    const r = await fetch(url, { signal: AbortSignal.timeout(20000) })
    if (!r.ok) throw new Error(`No pude bajar la imagen (${r.status}).`)
    return Buffer.from(await r.arrayBuffer())
  }
  if (typeof url === 'string' && fs.existsSync(url)) return fs.readFileSync(url)
  throw new Error('Imagen no válida para Chaty.')
}

/**
 * Convierte lo que el bot quiere enviar en algo que Chaty acepta: { contenido } listo para sock.sendMessage.
 * Texto y reacciones/ediciones/borrados pasan igual; fotos y stickers se comprimen; video, audio y archivos se cambian por un aviso.
 */
export async function adaptarContenido(contenido) {
  if (!contenido || contenido.react || contenido.delete || contenido.edit) return contenido
  const limpio = { ...contenido }
  for (const campo of CAMPOS_BOTONES) delete limpio[campo]
  for (const tipo of Object.keys(NO_SOPORTADO)) {
    if (limpio[tipo] == null) continue
    const [emoji, nombre] = NO_SOPORTADO[tipo]
    const pie = String(limpio.caption || '').trim()
    return { text: `${pie ? `${pie}\n\n` : ''}${emoji} Chaty todavía no admite ${nombre}: por ahora solo texto, fotos y stickers.` }
  }
  if (limpio.image != null) {
    const foto = await aFotoLiviana(await bytesDe(limpio.image))
    return { ...limpio, image: foto, mimetype: undefined }
  }
  if (limpio.sticker != null) {
    const sticker = await aStickerLiviano(await bytesDe(limpio.sticker))
    return { ...limpio, sticker, mimetype: 'image/webp' }
  }
  if (limpio.text == null && limpio.caption != null) return { text: String(limpio.caption) }
  return limpio
}

/** Parte un texto largo en trozos de hasta `max` caracteres, cortando por saltos de línea (o por espacios si una línea es enorme). */
export function partirTexto(texto, max = MAX_TEXTO) {
  const t = String(texto ?? '')
  if (t.length <= max) return [t]
  const partes = []
  let actual = ''
  const meter = linea => {
    while (linea.length > max) {
      const corte = Math.max(linea.lastIndexOf(' ', max), Math.floor(max / 2))
      if (actual) { partes.push(actual); actual = '' }
      partes.push(linea.slice(0, corte)); linea = linea.slice(corte).replace(/^ /, '')
    }
    if (actual && actual.length + linea.length + 1 > max) { partes.push(actual); actual = '' }
    actual = actual ? `${actual}\n${linea}` : linea
  }
  for (const linea of t.split('\n')) meter(linea)
  if (actual) partes.push(actual)
  return partes.filter(x => x.trim())
}

/** Envuelve sendMessage del socket de Chaty. Si un archivo no se puede adaptar, se responde con un aviso en texto en vez de fallar. */
export function adaptarSocketChaty(sock) {
  if (sock.__chatyAdaptado) return sock
  sock.__chatyAdaptado = true
  const original = sock.sendMessage.bind(sock)
  sock.sendMessage = async (jid, contenido, opciones) => {
    try {
      const listo = await adaptarContenido(contenido)
      if (typeof listo?.text === 'string' && listo.text.length > MAX_TEXTO && !listo.react && !listo.edit && !listo.delete) {
        let ultimo
        for (const [i, parte] of partirTexto(listo.text).entries()) ultimo = await original(jid, { ...listo, text: parte }, i === 0 ? opciones : { ...opciones, quoted: undefined })
        return ultimo
      }
      return await original(jid, listo, opciones)
    } catch (error) {
      if (!/Chaty|foto|sticker|imagen/i.test(error.message) || contenido?.text != null) throw error
      console.error(`chaty: ${error.message}`)
      return original(jid, { text: `⚠️ ${error.message}` }, opciones)
    }
  }
  return sock
}

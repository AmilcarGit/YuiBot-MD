// Código Oficial de YuiBot-MD.by AmilcarGit
// Sticker de texto: una palabra o frase grande y con estilo, dibujada aquí (sin servicios externos).
import ajustes from '../../ajustes.js'
import { caja, mal } from '../../estilo/index.js'
import { COLORES_TEXTO, ESTILOS_TEXTO, conMetadatos, firmaSticker, hayFfmpeg, limpiarTextoSticker, solicitanteDe, paqueteDe, textoASticker } from '../../nucleo/stickers.js'

export const MAX_TEXTO = 60
const sinTildes = t => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const AZAR = lista => lista[Math.floor(Math.random() * lista.length)]

/** Texto del mensaje al que se responde (si lo hay). */
export function textoCitado(m) {
  const c = m.message?.ephemeralMessage?.message || m.message
  const info = Object.values(c || {}).map(v => v?.contextInfo).find(Boolean)
  const q = info?.quotedMessage
  return q?.conversation || q?.extendedTextMessage?.text || q?.imageMessage?.caption || q?.videoMessage?.caption || ''
}

/** Estilo y color van al principio, en cualquier orden: "neon rosa hola". Lo demás es el texto. */
export function leerOpciones(args) {
  const resto = [...args]; let estilo = ''; let color = ''
  while (resto.length) {
    const t = sinTildes(resto[0])
    if (!estilo && ESTILOS_TEXTO.includes(t)) estilo = t
    else if (!color && COLORES_TEXTO[t]) color = t
    else break
    resto.shift()
  }
  return { estilo, color, texto: resto.join(' ').trim() }
}

export const guia = p => caja('Sticker de texto', [
  `✍️ ${p}stexto hola`,
  `🎨 Estilos: ${ESTILOS_TEXTO.join(' · ')}`,
  `🌈 Colores: ${Object.keys(COLORES_TEXTO).join(' · ')}`,
  `💡 ${p}stexto neon rosa te quiero`,
  '📝 También puedes responder a un mensaje con .stexto',
  '🎲 Sin estilo ni color, elijo yo.'
], { emoji: '✍️' })

export default {
  nombre: 'stexto',
  alias: ['textosticker', 'stickertexto', 'letras', 'palabra'],
  categoria: 'stickers',
  ayuda: 'Convierte una palabra o frase en sticker con estilo: .stexto neon rosa hola',
  async ejecutar(sock, m, ctx) {
    const op = leerOpciones(ctx.args)
    const texto = limpiarTextoSticker(op.texto || textoCitado(m))
    if (!texto) return ctx.responder(op.texto ? mal('Ese texto no tiene letras que pueda dibujar (los emojis no se pueden).') : guia(ctx.prefijo))
    if (texto.length > MAX_TEXTO) return ctx.responder(mal(`Texto muy largo (máximo ${MAX_TEXTO} letras, tiene ${texto.length}).`))
    if (!(await hayFfmpeg())) return ctx.responder(mal('Falta ffmpeg en el servidor del bot para crear stickers.'))
    const estilo = op.estilo || AZAR(ESTILOS_TEXTO)
    const color = COLORES_TEXTO[op.color] || COLORES_TEXTO[AZAR(Object.keys(COLORES_TEXTO).filter(c => c !== 'negro'))]
    try {
      const webp = await textoASticker(texto, { estilo, color })
      const f = firmaSticker({ bot: ajustes.nombre, solicitante: solicitanteDe(ctx, m), tipo: 'sticker', ...paqueteDe(ctx) })
      await ctx.enviar({ sticker: conMetadatos(webp, f.pack, f.autor, f.emojis) }, { quoted: m })
    } catch (error) {
      console.error(`stexto: ${error.message}`, String(error.stderr || '').slice(0, 800))
      await ctx.responder(mal(`No pude crear ese sticker (•́︵•̀)\n🔎 ${String(error.message).split('\n')[0].slice(0, 120)}`))
    }
  }
}

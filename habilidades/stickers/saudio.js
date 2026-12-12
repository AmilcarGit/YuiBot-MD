// Código Oficial de YuiBot-MD.by AmilcarGit
import ajustes from '../../ajustes.js'
import { caja, firma, mal, ok, temaActivo } from '../../estilo/index.js'
import { aOpus, aWebp, conMetadatos, firmaSticker, duracion, hayFfmpeg, ondaDeAudio, solicitanteDe, paqueteDe, SEG_SONIDO, SEG_HD } from '../../nucleo/stickers.js'
import { enviarAComunidad } from '../../nucleo/comunidad.js'
import { buscarMedio, descargar, enviarStickerSonido, lugarDe, soltarTurno, tomarTurno } from './_comun.js'

/** Guía de uso con el estilo de la temporada (marco, adornos y firma del tema activo). */
export function guiaSaudio(p = '.') {
  const t = temaActivo().emojis
  return caja('Sticker con sonido', [
    `🎬 Responde a un video o audio con ${p}saudio`,
    `⏱️ Hasta ${SEG_SONIDO} s (hd: ${SEG_HD} s) · cuadrado · volumen máximo`,
    `${t.item} Extras: hd · completo · rapido · lento · rebote`,
    `${t.item} "tu texto" · 5-12 (tramo) · MiPack`,
    `💡 ${p}saudio hd "hola" 3-10`
  ], { emoji: '🎶' })
}

/**
 * Opciones de .saudio (en cualquier orden): completo · hd · rapido · lento · rebote · 5-12 (tramo en segundos) · "texto".
 * Lo que sobra es el nombre del pack.
 */
export function leerOpciones(args) {
  let linea = args.join(' ')
  let texto = ''
  const entre = linea.match(/["“”]([^"“”]{1,200})["“”]/)
  if (entre) { texto = entre[1].trim().slice(0, 80); linea = linea.replace(entre[0], ' ') }
  const op = { completo: false, hd: false, velocidad: 1, rebote: false, texto }
  const resto = linea.split(/\s+/).filter(Boolean)
  while (resto.length) {
    const t = resto[0]
    const tramo = t.match(/^(\d+(?:[.,]\d+)?)s?-(\d+(?:[.,]\d+)?)s?$/i)
    if (/^(completo|entero|full)$/i.test(t)) op.completo = true
    else if (/^(hd|alta|calidad)$/i.test(t)) op.hd = true
    else if (/^(rapido|rápido|veloz)$/i.test(t)) op.velocidad = 1.5
    else if (/^(lento|despacio)$/i.test(t)) op.velocidad = 0.5
    else if (/^(rebote|bumerang|boomerang|ping-?pong)$/i.test(t)) op.rebote = true
    else if (tramo) {
      op.desde = Number(tramo[1].replace(',', '.')); op.hasta = Number(tramo[2].replace(',', '.'))
      if (!(op.hasta > op.desde)) return { error: 'El tramo va de menor a mayor, por ejemplo 5-12 (del segundo 5 al 12).' }
    } else break
    resto.shift()
  }
  return { ...op, nombrePack: resto.join(' ').trim() }
}

export default {
  nombre: 'saudio',
  alias: ['stickeraudio', 'stickersonido', 'ssonido', 'sa'],
  categoria: 'stickers',
  ayuda: 'Sticker con sonido, cuadrado y recortado solo: responde a un video o a una nota de voz (con "completo" no recorta)',
  async ejecutar(sock, m, ctx) {
    if (!(await hayFfmpeg())) return ctx.responder(mal('Falta ffmpeg en el servidor del bot para crear stickers.'))
    const medio = buscarMedio(m, ctx.jid)
    const esAudio = medio?.tipo === 'audioMessage' || /^audio\//.test(medio?.nodo?.mimetype || '')
    const esVideo = medio?.tipo === 'videoMessage' || /^video\//.test(medio?.nodo?.mimetype || '')
    if (!esAudio && !esVideo) return ctx.responder(guiaSaudio(ctx.prefijo))
    const op = leerOpciones(ctx.args)
    if (op.error) return ctx.responder(mal(op.error))
    const { completo, hd, velocidad, rebote, texto, nombrePack } = op
    if (!tomarTurno(ctx.numero)) return ctx.responder(mal('Una a la vez, ¿sí? Termino el sticker anterior y sigo contigo.'))
    try {
      if (Number(medio.nodo.fileLength) > 15 * 1024 * 1024) return ctx.responder(mal('Ese archivo pesa demasiado (máximo 15 MB).'))
      await ctx.responder(`🎶 Preparando tu sticker con sonido…${ajustes.comunidadStickers && !ctx.web ? '\n📢 Los stickers con sonido se comparten en la comunidad de Yui.' : ''}`)
      const buffer = await descargar(sock, medio)
      const total = (await duracion(buffer)) || SEG_SONIDO
      const desde = op.desde || 0
      if (desde >= total - 0.5) return ctx.responder(mal(`Ese ${esVideo ? 'video' : 'audio'} dura ${Math.round(total)} s: el tramo que pediste no existe.`))
      const tramo = Math.min(total, op.hasta || total) - desde // segundos de origen que se usan
      const maximo = hd ? SEG_HD : SEG_SONIDO
      // Duración del sticker = tramo ajustado a la velocidad (y duplicado si rebota: ida y vuelta).
      const pedido = Math.min(maximo, (tramo / velocidad) * (rebote && esVideo ? 2 : 1))
      // Si el sticker no cabe en el peso que admite WhatsApp se acorta solo (nunca falla por peso); el audio se corta igual.
      const detalle = {}
      const calidad = hd ? 'hd' : 'normal'
      const opcionesVideo = { calidad, info: detalle, desde, velocidad, texto }
      const t0 = Date.now()
      const hacerAudio = largo => aOpus(buffer, largo, hd ? 64 : 48, { desde, velocidad, rebote: rebote && esVideo })
      // El audio se prepara a la vez que la imagen (no uno después del otro). Solo si la imagen tuvo que acortarse se rehace el audio.
      const [animacion, audioInicial] = await Promise.all([
        esVideo
          // Cuadrado desde el centro (llena todo el sticker); con "completo" se ve el video entero con bordes.
          ? aWebp(buffer, { animado: true, segundos: pedido, modo: completo ? 'completo' : 'recorte', rebote, ...opcionesVideo })
          : ondaDeAudio(buffer, pedido, opcionesVideo),
        hacerAudio(pedido)
      ])
      const largo = detalle.segundos || pedido
      const audio = largo < pedido - 0.05 ? await hacerAudio(largo) : audioInicial
      console.log(`saudio: ${Math.round(largo)} s en ${Math.round((Date.now() - t0) / 100) / 10} s (${Math.round(animacion.length / 1024)} KB)`)
      const f = firmaSticker({ bot: ajustes.nombre, solicitante: solicitanteDe(ctx, m), lugar: await lugarDe(sock, ctx), tipo: 'sonido', segundos: largo, pack: nombrePack || paqueteDe(ctx).pack, autor: paqueteDe(ctx).autor })
      const webp = conMetadatos(animacion, f.pack, f.autor, f.emojis)
      const como = await enviarStickerSonido(sock, ctx.jid, webp, audio, largo, { quoted: m })
      // Se publica en la comunidad en segundo plano: no retrasa ni rompe la respuesta al usuario.
      enviarAComunidad(sock, ctx.jid, webp, audio, largo)
      if (largo < pedido - 0.5) await ctx.responder(ok(`Para que cupiera en WhatsApp lo acorté a ${Math.round(largo)} s. Con un video más corto o sin tanto movimiento sale completo y más nítido.`))
      if (como === 'solo-sticker') await ctx.responder(ok('Chaty todavía no admite audio: mandé solo el sticker.'))
      if (como === 'separado') await ctx.responder(ok('Mandé el sticker y su audio por separado: esta versión de WhatsApp o del bot aún no recibe stickers con sonido.'))
    } catch (error) {
      console.error(`saudio: ${error.message}`)
      await ctx.responder(mal(`No pude crear el sticker con sonido (•́︵•̀)\n🔎 ${String(error.message).split('\n')[0].slice(0, 120)}`))
    } finally { soltarTurno(ctx.numero) }
  }
}

// Código Oficial de YuiBot-MD.by AmilcarGit
import ajustes from '../../ajustes.js'
import { mal, ok } from '../../estilo/index.js'
import { aOpus, aWebp, conMetadatos, firmaSticker, duracion, hayFfmpeg, ondaDeAudio, SEG_SONIDO, SEG_HD } from '../../nucleo/stickers.js'
import { enviarAComunidad } from '../../nucleo/comunidad.js'
import { buscarMedio, descargar, enviarStickerSonido, lugarDe, soltarTurno, tomarTurno } from './_comun.js'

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
    if (!esAudio && !esVideo) {
      return ctx.responder(mal(`Responde a un video o a un audio con ${ctx.prefijo}saudio.\n• Video: el sticker se mueve y suena con su audio.\n• Audio o nota de voz: el sticker es una onda que baila con el sonido.\nDuran hasta ${SEG_SONIDO} segundos y se recortan en cuadrado (usa ${ctx.prefijo}saudio completo para no recortar o ${ctx.prefijo}saudio hd para la máxima nitidez).`))
    }
    // Opciones al inicio, en cualquier orden: completo (sin recortar) y hd (máxima nitidez). El resto es el nombre del pack.
    let completo = false; let hd = false; let resto = [...ctx.args]
    while (resto.length) {
      if (/^(completo|entero|full)$/i.test(resto[0])) completo = true
      else if (/^(hd|alta|calidad)$/i.test(resto[0])) hd = true
      else break
      resto.shift()
    }
    const nombrePack = resto.join(' ').trim()
    if (!tomarTurno(ctx.numero)) return ctx.responder(mal('Una a la vez, ¿sí? Termino el sticker anterior y sigo contigo.'))
    try {
      if (Number(medio.nodo.fileLength) > 15 * 1024 * 1024) return ctx.responder(mal('Ese archivo pesa demasiado (máximo 15 MB).'))
      await ctx.responder(`🎶 Preparando tu sticker con sonido…${ajustes.comunidadStickers && !ctx.web ? '\n📢 Los stickers con sonido se comparten en la comunidad de Yui.' : ''}`)
      const buffer = await descargar(sock, medio)
      const pedido = Math.min(hd ? SEG_HD : SEG_SONIDO, (await duracion(buffer)) || SEG_SONIDO)
      // Si el sticker no cabe en el peso que admite WhatsApp se acorta solo (nunca falla por peso); el audio se corta igual.
      const detalle = {}
      const calidad = hd ? 'hd' : 'normal'
      const animacion = esVideo
        // Cuadrado desde el centro (llena todo el sticker); con "completo" se ve el video entero con bordes.
        ? await aWebp(buffer, { animado: true, segundos: pedido, modo: completo ? 'completo' : 'recorte', calidad, info: detalle })
        : await ondaDeAudio(buffer, pedido, { calidad, info: detalle })
      const largo = detalle.segundos || pedido
      const audio = await aOpus(buffer, largo, hd ? 64 : 48)
      const f = firmaSticker({ bot: ajustes.nombre, solicitante: ctx.usuario?.nombre, lugar: await lugarDe(sock, ctx), tipo: 'sonido', segundos: largo, pack: nombrePack })
      const webp = conMetadatos(animacion, f.pack, f.autor, f.emojis)
      const como = await enviarStickerSonido(sock, ctx.jid, webp, audio, largo, { quoted: m })
      // Se publica en la comunidad en segundo plano: no retrasa ni rompe la respuesta al usuario.
      enviarAComunidad(sock, ctx.jid, webp, audio, largo)
      if (largo < pedido - 0.5) await ctx.responder(ok(`Para que cupiera en WhatsApp lo acorté a ${Math.round(largo)} s. Con un video más corto o sin tanto movimiento sale completo y más nítido.`))
      if (como === 'separado') await ctx.responder(ok('Mandé el sticker y su audio por separado: esta versión de WhatsApp o del bot aún no recibe stickers con sonido.'))
    } catch (error) {
      console.error(`saudio: ${error.message}`)
      await ctx.responder(mal(`No pude crear el sticker con sonido (•́︵•̀)\n🔎 ${String(error.message).split('\n')[0].slice(0, 120)}`))
    } finally { soltarTurno(ctx.numero) }
  }
}

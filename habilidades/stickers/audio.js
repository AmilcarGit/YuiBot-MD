// Código Oficial de YuiBot-MD.by AmilcarGit
import { createHash } from 'node:crypto'
import ajustes from '../../ajustes.js'
import { caja, dice, mal, ok, temaActivo } from '../../estilo/index.js'
import { aOpus, aPng, conMetadatos, duracion, firmaSticker, hayFfmpeg, latidoDeSticker, solicitanteDe, paqueteDe } from '../../nucleo/stickers.js'
import { ESTILOS_MUSICA, NOMBRES_MUSICA, componerMusica, estiloDe } from '../../nucleo/musica.js'
import { infoAnimacion, repetirAnimacion, sinMezcla } from '../../nucleo/webpAnim.js'
import { enviarAComunidad } from '../../nucleo/comunidad.js'
import { esperar, pendienteDe, quitarEspera } from '../../nucleo/esperas.js'
import { esEnlaceYoutube } from '../../nucleo/descargas.js'
import ytmp3 from '../descargas/ytmp3.js'
import { buscarMedio, descargar, enviarStickerSonido, lugarDe, soltarTurno, tomarTurno } from './_comun.js'

const SEG_DEFECTO = 10
const SEG_MAXIMO = 30
const SEG_MINIMO = 2
const PESO_MAXIMO = 950 * 1024 // lo que admite WhatsApp para un sticker animado
const BPM_PROPIO = 100 // ritmo del baile cuando la música es de la persona (no se conoce su tempo)
const MAX_AUDIO_BYTES = 15 * 1024 * 1024

export function guiaAudio(p = '.') {
  const t = temaActivo().emojis
  return caja('Música para tu sticker', [
    `🎵 Responde a un sticker con ${p}audio y mándame tu audio`,
    `${t.item} O elige música de Yui: ${NOMBRES_MUSICA.join(' · ')}`,
    `${t.item} Extras: 15 (segundos) · 5-12 (tramo) · lento · rapido · MiPack`,
    `💡 ${p}audio  ·  ${p}audio kawaii 15  ·  ${p}audio lista`
  ], { emoji: '🎶' })
}

export function listaEstilos(p = '.') {
  return caja('Estilos de música', [
    ...NOMBRES_MUSICA.map(k => `${ESTILOS_MUSICA[k].emoji} ${p}audio ${k} — ${ESTILOS_MUSICA[k].nombre}`),
    `🎙️ Sin estilo: ${p}audio y me mandas tu propio audio`
  ], { emoji: '🎼' })
}

/**
 * Opciones de .audio en cualquier orden: estilo · 15 / 15s (segundos) · 5-12 (tramo de tu audio) · lento · rapido · cancelar.
 * Lo que sobra es el nombre del pack.
 */
export function leerOpcionesAudio(args) {
  const op = { estilo: null, segundos: null, tempo: 1, lista: false, cancelar: false, desde: null, hasta: null }
  const resto = []
  for (const t of args) {
    const e = estiloDe(t); const n = t.match(/^(\d{1,2})(?:s|seg)?$/i)
    const tramo = t.match(/^(\d+(?:[.,]\d+)?)s?-(\d+(?:[.,]\d+)?)s?$/i)
    if (/^(lista|estilos|ayuda)$/i.test(t)) op.lista = true
    else if (/^(cancelar|cancela|salir)$/i.test(t)) op.cancelar = true
    else if (e && !op.estilo) op.estilo = e
    else if (tramo && op.desde === null) { op.desde = Number(tramo[1].replace(',', '.')); op.hasta = Number(tramo[2].replace(',', '.')) }
    else if (n && !op.segundos) op.segundos = Math.max(3, Math.min(SEG_MAXIMO, Number(n[1])))
    else if (/^(rapido|rápido|veloz)$/i.test(t)) op.tempo = 1.25
    else if (/^(lento|despacio)$/i.test(t)) op.tempo = 0.8
    else resto.push(t)
  }
  return { ...op, nombrePack: resto.join(' ').trim() }
}

/**
 * Cuántas vueltas y qué duración tiene el sticker final. Fijo: dura lo pedido. Animado: se repiten sus cuadros sin pasar del peso de WhatsApp.
 * Con `cubrir` (audio propio) se redondea hacia arriba para que el audio no se corte.
 */
export function planDeDuracion({ animado, ms, bytes }, pedido, { cubrir = false } = {}) {
  if (!animado) return { vueltas: 1, segundos: Math.max(SEG_MINIMO, pedido || SEG_DEFECTO) }
  const vuelta = Math.max(ms, 100) / 1000
  const deseado = pedido || Math.max(vuelta, 8)
  const porPeso = Math.max(1, Math.floor(PESO_MAXIMO / Math.max(bytes, 1)))
  const veces = cubrir ? Math.ceil(deseado / vuelta - 0.05) : Math.round(deseado / vuelta)
  const vueltas = Math.max(1, Math.min(veces || 1, porPeso, Math.floor(SEG_MAXIMO / vuelta) || 1))
  return { vueltas, segundos: Math.round(vueltas * vuelta * 10) / 10, vuelta }
}

/** ¿Este mensaje trae un audio, nota de voz o video propio (no uno citado)? Es lo que continúa la espera. */
export function esAudioPropio(m) {
  const medio = buscarMedio(m, m.key?.remoteJid)
  if (!medio || medio.mensaje.key !== m.key) return false
  return medio.tipo === 'audioMessage' || medio.tipo === 'videoMessage' || /^(audio|video)\//.test(medio.nodo?.mimetype || '')
}

/** Arma el sticker con sonido, lo envía (y lo comparte en la comunidad) y avisa. */
async function entregar(sock, m, ctx, { animacion, audio, segundos, op, nota }) {
  const f = firmaSticker({ bot: ajustes.nombre, solicitante: solicitanteDe(ctx, m), lugar: await lugarDe(sock, ctx), tipo: 'sonido', segundos, pack: op.nombrePack || paqueteDe(ctx).pack, autor: paqueteDe(ctx).autor })
  const webp = conMetadatos(animacion, f.pack, f.autor, f.emojis)
  const como = await enviarStickerSonido(sock, ctx.jid, webp, audio, segundos, { quoted: m })
  enviarAComunidad(sock, ctx.jid, webp, audio, segundos)
  await ctx.responder(ok(nota))
  if (como === 'solo-sticker') await ctx.responder(ok('Chaty todavía no admite audio: mandé solo el sticker.'))
  if (como === 'separado') await ctx.responder(ok('Mandé el sticker y su audio por separado: esta versión de WhatsApp o del bot aún no recibe stickers con sonido.'))
  return webp.length
}

/** Sticker + música compuesta por Yui (el estilo se eligió en el comando). */
async function conMusicaDeYui(sock, m, ctx, origen, op) {
  const semilla = createHash('md5').update(origen).digest().readUInt32BE(0)
  const estilo = op.estilo || NOMBRES_MUSICA[semilla % NOMBRES_MUSICA.length]
  const info = { ...infoAnimacion(origen), bytes: origen.length }
  const plan = planDeDuracion(info, op.segundos)
  const musica = componerMusica({ estilo, segundos: plan.segundos, semilla, tempo: op.tempo })
  const detalle = {}
  const [audioInicial, animacion] = await Promise.all([
    aOpus(musica.wav, plan.segundos, 48, { volumen: true, fundido: 0.15, ajustar: true }),
    info.animado ? repetirAnimacion(origen, plan.vueltas) : aPng(origen).then(png => latidoDeSticker(png, plan.segundos, musica.bpm, { info: detalle })).then(sinMezcla)
  ])
  const largo = detalle.segundos || plan.segundos
  const audio = largo < plan.segundos - 0.05 ? await aOpus(musica.wav, largo, 48, { volumen: true, fundido: 0.15, ajustar: true }) : audioInicial
  const e = ESTILOS_MUSICA[estilo]
  const peso = await entregar(sock, m, ctx, { animacion, audio, segundos: largo, op, nota: `${e.emoji} Estilo ${e.nombre} · ${largo} s${op.estilo ? '' : `\n💡 Prueba otro: ${ctx.prefijo}audio lista`}` })
  console.log(`audio: ${estilo} ${largo} s (${info.animado ? `animado x${plan.vueltas}` : 'fijo'}, ${Math.round(peso / 1024)} KB)`)
}

/** Sticker + el audio que mandó la persona. El audio se ajusta justo a lo que dura el sticker, con entrada y salida suaves. */
async function conAudioPropio(sock, ctx, origen, op) {
  const m = ctx.m
  const medio = buscarMedio(m, ctx.jid)
  if (Number(medio.nodo.fileLength) > MAX_AUDIO_BYTES) return ctx.responder(mal('Ese archivo pesa demasiado (máximo 15 MB).'))
  await ctx.responder(`🎶 ¡Recibí tu audio! Preparando tu sticker…${ajustes.comunidadStickers && !ctx.web ? '\n📢 Los stickers con sonido se comparten en la comunidad de Yui.' : ''}`)
  const buffer = await descargar(sock, medio)
  const total = (await duracion(buffer)) || SEG_MAXIMO
  const desde = op.desde || 0
  if (desde >= total - 0.5) return ctx.responder(mal(`Tu audio dura ${Math.round(total)} s: el tramo que pediste no existe.`))
  const velocidad = op.tempo
  const fuente = (Math.min(total, op.hasta || total) - desde) / velocidad // lo que durará el audio ya con la velocidad
  const pedido = Math.max(SEG_MINIMO, Math.floor(Math.min(SEG_MAXIMO, op.segundos || SEG_MAXIMO, fuente) * 10) / 10)
  const info = { ...infoAnimacion(origen), bytes: origen.length }
  const plan = planDeDuracion(info, pedido, { cubrir: true })
  const detalle = {}
  const hacerAudio = largo => aOpus(buffer, largo, 48, { desde, velocidad, volumen: true, fundido: 0.2, ajustar: true })
  const [audioInicial, animacion] = await Promise.all([
    hacerAudio(plan.segundos),
    info.animado ? repetirAnimacion(origen, plan.vueltas) : aPng(origen).then(png => latidoDeSticker(png, plan.segundos, BPM_PROPIO, { info: detalle })).then(sinMezcla)
  ])
  const largo = detalle.segundos || plan.segundos
  const audio = largo < plan.segundos - 0.05 ? await hacerAudio(largo) : audioInicial
  const peso = await entregar(sock, m, ctx, { animacion, audio, segundos: largo, op, nota: `🎵 Listo · ${largo} s con tu audio${fuente > largo + 0.5 ? `\n✂️ Tu audio dura más: usé los primeros ${Math.round(largo)} s (usa 5-12 para elegir el tramo).` : ''}` })
  console.log(`audio propio: ${largo} s (${info.animado ? `animado x${plan.vueltas}` : 'fijo'}, ${Math.round(peso / 1024)} KB)`)
}

export default {
  nombre: 'audio',
  alias: ['musica', 'bgm', 'sonidosticker'],
  categoria: 'stickers',
  ayuda: 'Ponle audio a un sticker: responde a uno con .audio y manda tu audio',
  async ejecutar(sock, m, ctx) {
    // .audio con un enlace de YouTube sigue descargando el audio como antes.
    if (esEnlaceYoutube(ctx.args[0])) return ytmp3.ejecutar(sock, m, ctx)
    const op = leerOpcionesAudio(ctx.args)
    if (op.cancelar) { quitarEspera(m); return ctx.responder(ok('Listo, cancelé tu sticker con audio.')) }
    if (op.lista) return ctx.responder(listaEstilos(ctx.prefijo))
    const medio = buscarMedio(m, ctx.jid)
    const citado = medio?.tipo === 'stickerMessage'
    const pendiente = pendienteDe(sock, m)
    if (!citado && !pendiente?.sticker) return ctx.responder(guiaAudio(ctx.prefijo))
    if (!ctx.usuario.registrado) return ctx.responder(mal(dice('registro', { prefijo: ctx.prefijo })))
    if (!(await hayFfmpeg())) return ctx.responder(mal('Falta ffmpeg en el servidor del bot para crear el audio.'))
    if (!tomarTurno(ctx.numero)) return ctx.responder(mal('Una a la vez, ¿sí? Termino el sticker anterior y sigo contigo.'))
    try {
      const origen = citado ? await descargar(sock, medio) : pendiente.sticker
      if (!op.estilo) {
        // Sin estilo: se le pide su audio y el siguiente audio de esa persona (en ese chat) completa el sticker.
        esperar(sock, m, {
          sticker: origen,
          acepta: esAudioPropio,
          alRecibir: async c => {
            if (!tomarTurno(c.numero)) return c.responder(mal('Una a la vez, ¿sí? Termino el sticker anterior y sigo contigo.'))
            try { await conAudioPropio(sock, c, origen, op) } catch (error) {
              console.error(`audio propio: ${error.message}`)
              await c.responder(mal(`No pude ponerle tu audio al sticker (•́︵•̀)\n🔎 ${String(error.message).split('\n')[0].slice(0, 120)}`))
            } finally { soltarTurno(c.numero) }
          }
        })
        return ctx.responder(caja('Ahora tu audio', [
          '🎙️ Mándame el audio, la nota de voz o el video',
          `⏱️ Hasta ${SEG_MAXIMO} s · lo ajusto al sticker · te espero 3 min`,
          `💡 ¿Sin audio? ${ctx.prefijo}audio kawaii · cancelar: ${ctx.prefijo}audio cancelar`
        ], { emoji: '🎵' }))
      }
      quitarEspera(m)
      await ctx.responder(`🎶 Componiendo la música de tu sticker…${ajustes.comunidadStickers && !ctx.web ? '\n📢 Los stickers con sonido se comparten en la comunidad de Yui.' : ''}`)
      await conMusicaDeYui(sock, m, ctx, origen, op)
    } catch (error) {
      console.error(`audio: ${error.message}`)
      await ctx.responder(mal(`No pude ponerle música a ese sticker (•́︵•̀)\n🔎 ${String(error.message).split('\n')[0].slice(0, 120)}`))
    } finally { soltarTurno(ctx.numero) }
  }
}

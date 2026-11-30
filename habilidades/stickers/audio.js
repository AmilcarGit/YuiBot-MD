// Código Oficial de YuiBot-MD.by AmilcarGit
import { createHash } from 'node:crypto'
import ajustes from '../../ajustes.js'
import { caja, mal, ok, temaActivo } from '../../estilo/index.js'
import { aOpus, aPng, conMetadatos, firmaSticker, hayFfmpeg, latidoDeSticker, solicitanteDe } from '../../nucleo/stickers.js'
import { ESTILOS_MUSICA, NOMBRES_MUSICA, componerMusica, estiloDe } from '../../nucleo/musica.js'
import { infoAnimacion, repetirAnimacion, sinMezcla } from '../../nucleo/webpAnim.js'
import { enviarAComunidad } from '../../nucleo/comunidad.js'
import { esEnlaceYoutube } from '../../nucleo/descargas.js'
import ytmp3 from '../descargas/ytmp3.js'
import { buscarMedio, descargar, enviarStickerSonido, lugarDe, soltarTurno, tomarTurno } from './_comun.js'

const SEG_DEFECTO = 10
const SEG_MAXIMO = 30
const PESO_MAXIMO = 950 * 1024 // lo que admite WhatsApp para un sticker animado

export function guiaAudio(p = '.') {
  const t = temaActivo().emojis
  return caja('Música para tu sticker', [
    `🎵 Responde a un sticker con ${p}audio`,
    `${t.item} Estilos: ${NOMBRES_MUSICA.join(' · ')}`,
    `${t.item} Extras: 15 (segundos) · lento · rapido · MiPack`,
    `💡 ${p}audio kawaii 15  ·  ${p}audio lista`
  ], { emoji: '🎶' })
}

export function listaEstilos(p = '.') {
  return caja('Estilos de música', [
    ...NOMBRES_MUSICA.map(k => `${ESTILOS_MUSICA[k].emoji} ${p}audio ${k} — ${ESTILOS_MUSICA[k].nombre}`),
    '🎲 Sin estilo: elijo uno según tu sticker'
  ], { emoji: '🎼' })
}

/** Opciones de .audio en cualquier orden: estilo · 15 / 15s (segundos) · lento · rapido. Lo que sobra es el nombre del pack. */
export function leerOpcionesAudio(args) {
  const op = { estilo: null, segundos: null, tempo: 1, lista: false }
  const resto = []
  for (const t of args) {
    const e = estiloDe(t); const n = t.match(/^(\d{1,2})(?:s|seg)?$/i)
    if (/^(lista|estilos|ayuda)$/i.test(t)) op.lista = true
    else if (e && !op.estilo) op.estilo = e
    else if (n && !op.segundos) op.segundos = Math.max(3, Math.min(SEG_MAXIMO, Number(n[1])))
    else if (/^(rapido|rápido|veloz)$/i.test(t)) op.tempo = 1.25
    else if (/^(lento|despacio)$/i.test(t)) op.tempo = 0.8
    else resto.push(t)
  }
  return { ...op, nombrePack: resto.join(' ').trim() }
}

/** Cuántas vueltas y qué duración tiene el sticker final. Fijo: dura lo pedido. Animado: se repiten sus cuadros sin pasar del peso de WhatsApp. */
export function planDeDuracion({ animado, ms, bytes }, pedido) {
  if (!animado) return { vueltas: 1, segundos: pedido || SEG_DEFECTO }
  const vuelta = Math.max(ms, 100) / 1000
  const deseado = pedido || Math.max(vuelta, 8)
  const porPeso = Math.max(1, Math.floor(PESO_MAXIMO / Math.max(bytes, 1)))
  const vueltas = Math.max(1, Math.min(Math.round(deseado / vuelta) || 1, porPeso, Math.floor(SEG_MAXIMO / vuelta) || 1))
  return { vueltas, segundos: Math.round(vueltas * vuelta * 10) / 10, vuelta }
}

export default {
  nombre: 'audio',
  alias: ['musica', 'bgm', 'sonidosticker'],
  categoria: 'stickers',
  ayuda: 'Ponle música de fondo a un sticker: responde a uno con .audio (o .audio enlace de YouTube)',
  async ejecutar(sock, m, ctx) {
    // .audio con un enlace de YouTube sigue descargando el audio como antes.
    if (esEnlaceYoutube(ctx.args[0])) return ytmp3.ejecutar(sock, m, ctx)
    const op = leerOpcionesAudio(ctx.args)
    if (op.lista) return ctx.responder(listaEstilos(ctx.prefijo))
    const medio = buscarMedio(m, ctx.jid)
    if (medio?.tipo !== 'stickerMessage') return ctx.responder(guiaAudio(ctx.prefijo))
    if (!(await hayFfmpeg())) return ctx.responder(mal('Falta ffmpeg en el servidor del bot para crear el audio.'))
    if (!tomarTurno(ctx.numero)) return ctx.responder(mal('Una a la vez, ¿sí? Termino el sticker anterior y sigo contigo.'))
    try {
      await ctx.responder(`🎶 Componiendo la música de tu sticker…${ajustes.comunidadStickers && !ctx.web ? '\n📢 Los stickers con sonido se comparten en la comunidad de Yui.' : ''}`)
      const origen = await descargar(sock, medio)
      const semilla = createHash('md5').update(origen).digest().readUInt32BE(0)
      const estilo = op.estilo || NOMBRES_MUSICA[semilla % NOMBRES_MUSICA.length]
      const info = { ...infoAnimacion(origen), bytes: origen.length }
      const plan = planDeDuracion(info, op.segundos)
      const musica = componerMusica({ estilo, segundos: plan.segundos, semilla, tempo: op.tempo })
      const [audio, animacion] = await Promise.all([
        aOpus(musica.wav, plan.segundos, 48, { volumen: true }),
        info.animado ? repetirAnimacion(origen, plan.vueltas) : latidoDeSticker(await aPng(origen), plan.segundos, musica.bpm).then(sinMezcla)
      ])
      const e = ESTILOS_MUSICA[estilo]
      const f = firmaSticker({ bot: ajustes.nombre, solicitante: solicitanteDe(ctx, m), lugar: await lugarDe(sock, ctx), tipo: 'sonido', segundos: plan.segundos, pack: op.nombrePack })
      const webp = conMetadatos(animacion, f.pack, f.autor, f.emojis)
      console.log(`audio: ${estilo} ${plan.segundos} s (${info.animado ? `animado x${plan.vueltas}` : 'fijo'}, ${Math.round(webp.length / 1024)} KB)`)
      const como = await enviarStickerSonido(sock, ctx.jid, webp, audio, plan.segundos, { quoted: m })
      enviarAComunidad(sock, ctx.jid, webp, audio, plan.segundos)
      await ctx.responder(ok(`${e.emoji} Estilo ${e.nombre} · ${plan.segundos} s${op.estilo ? '' : `\n💡 Prueba otro: ${ctx.prefijo}audio lista`}`))
      if (como === 'separado') await ctx.responder(ok('Mandé el sticker y su audio por separado: esta versión de WhatsApp o del bot aún no recibe stickers con sonido.'))
    } catch (error) {
      console.error(`audio: ${error.message}`)
      await ctx.responder(mal(`No pude ponerle música a ese sticker (•́︵•̀)\n🔎 ${String(error.message).split('\n')[0].slice(0, 120)}`))
    } finally { soltarTurno(ctx.numero) }
  }
}

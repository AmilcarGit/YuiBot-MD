// Lógica de YuiLlamadas, separada de la conexión para poder probarla con un socket falso.
import fs from 'node:fs'
import { crearLimites, duracionLlamada, leerComando, permitido } from './limites.js'
import * as musicaReal from './musica.js'

const AYUDA = [
  '📞 *YuiLlamadas*',
  '',
  '.play <canción> — te llamo y la reproduzco en la llamada',
  '.colgar — termino la llamada',
  '',
  'Solo llamo a quien me lo pide, desde este chat.'
].join('\n')

export function crearBot({ sock, permitidos = [], musica = musicaReal, limites = crearLimites(), borrar = f => fs.rm(f, { force: true }, () => {}), ahora = () => Date.now() }) {
  const decir = (jid, texto) => sock.sendMessage(jid, { text: texto }).catch(() => {})

  /** A quién se llama: el número real de quien escribe (nunca un número que venga en el texto). */
  const destinoDe = m => m.key.senderPn || m.key.remoteJidAlt || m.key.remoteJid

  async function manejarMensaje(m) {
    const chat = m.key?.remoteJid
    if (!chat || m.key.fromMe || chat.endsWith('@g.us') || chat === 'status@broadcast' || chat.endsWith('@newsletter')) return
    const texto = m.message?.conversation || m.message?.extendedTextMessage?.text || ''
    const orden = leerComando(texto)
    if (!orden) return
    const destino = destinoDe(m)
    if (!permitido(destino, permitidos) && !permitido(chat, permitidos)) return decir(chat, '🔒 Este bot de llamadas es privado.')

    if (['ayuda', 'help', 'menu'].includes(orden.cmd)) return decir(chat, AYUDA)

    if (orden.cmd === 'colgar') {
      const id = limites.callIdDe(destino)
      if (!id) return decir(chat, 'No tienes ninguna llamada activa.')
      await sock.endCall(id).catch(() => {})
      return decir(chat, '📴 Llamada terminada.')
    }

    if (['play', 'musica', 'llamar'].includes(orden.cmd)) {
      if (!orden.texto) return decir(chat, 'Escribe la canción: .play osuna')
      const motivo = limites.puedeLlamar(destino, ahora())
      if (motivo) return decir(chat, `⏳ ${motivo}`)
      await decir(chat, '🔎 Buscando…')
      let archivo
      try {
        const v = await musica.buscar(orden.texto)
        if (!v) return decir(chat, 'No encontré esa canción.')
        ;({ archivo } = await musica.bajarAudio(v.url))
        // Se vuelve a mirar: durante la descarga pudo entrar otra llamada.
        const otra = limites.puedeLlamar(destino, ahora())
        if (otra) { borrar(archivo); return decir(chat, `⏳ ${otra}`) }
        await decir(chat, `📞 Te llamo con: ${v.titulo}`)
        const llamada = await sock.initiateCall(destino, { audioSource: process.env.LLAMADAS_AUDIO === 'silence' ? 'silence' : archivo, durationMs: duracionLlamada(v.segundos), repeatAudio: false, preRingingTimeoutMs: 25000 })
        limites.empezar(destino, llamada.callId, ahora())
        let cerrada = false
        const fin = () => { if (cerrada) return; cerrada = true; limites.terminar(destino); borrar(archivo) }
        for (const evento of ['ringing', 'accepted', 'connected', 'reconnecting', 'ended']) llamada.on(evento, d => console.log(`📞 llamada ${llamada.callId}: ${evento}${d ? ' ' + JSON.stringify(d).slice(0, 200) : ''}`))
        console.log(`📞 llamada ${llamada.callId} iniciada hacia ${destino}`)
        // Memoria durante la llamada: el contenedor tiene 1 GB y algo lo está matando (código 137).
        const medidor = setInterval(() => { const m = process.memoryUsage(); console.log(`🧠 rss=${Math.round(m.rss / 1048576)}MB heap=${Math.round(m.heapUsed / 1048576)}MB ext=${Math.round(m.external / 1048576)}MB buf=${Math.round(m.arrayBuffers / 1048576)}MB`) }, 500)
        medidor.unref?.()
        llamada.once?.('ended', () => clearInterval(medidor)); setTimeout(() => clearInterval(medidor), 60000).unref?.()
        llamada.on('ended', fin)
        llamada.on('error', error => { console.error(`llamada ${llamada.callId}: ${error?.message || error}`); fin() })
      } catch (error) {
        console.error(`play: ${error.message}`)
        if (archivo) borrar(archivo)
        await decir(chat, '🧦 No pude hacer la llamada. Prueba otra vez en un momento.')
      }
    }
  }

  /** Alguien llama al bot: no hay a quién ponerle música sin pedirla antes, así que se explica cómo. */
  async function alLlegarLlamada(sesion) {
    const jid = sesion.callerPn ? `${sesion.callerPn}@s.whatsapp.net` : sesion.peerJid
    await sesion.reject?.('busy').catch?.(() => {})
    await decir(jid, '📞 Para escuchar música por llamada, escríbeme aquí: .play <canción> y yo te llamo.')
  }

  return { manejarMensaje, alLlegarLlamada, limites }
}

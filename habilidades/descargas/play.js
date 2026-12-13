// Código Oficial de YuiBot-MD.by AmilcarGit
import { buscarYoutube, esEnlaceYoutube, soltar, tomar } from '../../nucleo/descargas.js'
import { iniciarProgreso } from '../../nucleo/progreso.js'
import { motivo } from '../../nucleo/descargas.js'
import { caja, dice, mal } from '../../estilo/index.js'
import { conBotones } from '../../nucleo/botones.js'
import { entregarAudio } from './_enviar.js'
import { elegirMejor } from '../../nucleo/eleccion.js'

export default {
  nombre: 'play',
  alias: ['musica', 'cancion'],
  categoria: 'descargas',
  ayuda: 'Busca una canción y te envía el audio',
  async ejecutar(sock, m, ctx) {
    const consulta = ctx.args.join(' ').trim()
    if (!consulta) return ctx.responder(mal(dice('descargaUso', { uso: `${ctx.prefijo}play nombre de la canción` })))
    if (!tomar(ctx.numero)) return ctx.responder(mal(dice('descargaOcupada')))
    let espera
    try {
      espera = await iniciarProgreso(ctx, dice('descargaEspera'))
      let video
      let otros = []
      if (esEnlaceYoutube(consulta)) video = { url: consulta, titulo: consulta }
      else {
        const lista = await buscarYoutube(consulta, 8)
        if (!lista.length) return ctx.responder(mal(dice('descargaNada')))
        ;({ mejor: video, otros } = elegirMejor(consulta, lista))
      }
      const botones = [{ texto: '🎬 Ver en video', cmd: `ytmp4 ${video.url}` }]
      if (otros.length) botones.push({
        texto: '🔁 ¿No es esa?',
        secciones: [{ titulo: 'Otras versiones', filas: otros.slice(0, 7).map(x => ({ titulo: x.titulo, descripcion: [x.canal, x.duracion].filter(Boolean).join(' · ') || 'YouTube', cmd: `play ${x.url}` })) }]
      })
      await conBotones(ctx, caja('Play', [`🎵 ${video.titulo}`, video.duracion && `⏱ ${video.duracion}`, video.canal && `👤 ${video.canal}`, otros.length && !ctx.botonesActivos && `¿No es esa? Prueba: ${ctx.prefijo}play ${otros[0].url}`]), botones)
      await entregarAudio(ctx, video.url, video.titulo)
    } catch (error) {
      console.error(`play: ${error.message}`)
      await ctx.responder(mal(`${dice('descargaFallo')}\n\n🔎 ${motivo(error)}`))
    } finally { await espera?.fin(); soltar(ctx.numero) }
  }
}

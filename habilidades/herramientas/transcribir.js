// Código Oficial de YuiBot-MD.by AmilcarGit
import { mal } from '../../estilo/index.js'
import { transcribir } from '../../nucleo/transcribir.js'
import { buscarMedio, descargar, soltarTurno, tomarTurno } from '../stickers/_comun.js'

const MAX_BYTES = 20 * 1024 * 1024
const MAX_SEGUNDOS = 600

export default {
  nombre: 'transcribir',
  alias: ['atexto', 'stt', 'vozatexto'],
  categoria: 'herramientas',
  ayuda: 'Convierte una nota de voz en texto: responde al audio con .transcribir',
  async ejecutar(sock, m, ctx) {
    const medio = buscarMedio(m, ctx.jid)
    if (!medio || !['audioMessage', 'videoMessage', 'documentMessage'].includes(medio.tipo)) return ctx.responder(mal(`Responde a una nota de voz o audio con ${ctx.prefijo}transcribir.`))
    if (Number(medio.nodo.fileLength) > MAX_BYTES) return ctx.responder(mal('Ese audio pesa demasiado (máximo 20 MB).'))
    if (Number(medio.nodo.seconds) > MAX_SEGUNDOS) return ctx.responder(mal('Ese audio dura demasiado (máximo 10 minutos).'))
    if (!tomarTurno(ctx.numero)) return ctx.responder(mal('Una a la vez, ¿sí?'))
    try {
      await ctx.responder('📝 Escuchando el audio…')
      const texto = await transcribir(await descargar(sock, medio))
      await ctx.responder(`📝 *Transcripción*\n\n${texto.slice(0, 3500)}`)
    } catch (error) {
      console.error(`transcribir: ${error.message}`)
      await ctx.responder(mal(`No pude transcribirlo (•́︵•̀)\n🔎 ${String(error.message).split('\n')[0].slice(0, 120)}`))
    } finally { soltarTurno(ctx.numero) }
  }
}

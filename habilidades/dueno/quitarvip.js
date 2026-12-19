// Código Oficial de YuiBot-MD.by AmilcarGit
import { mal, ok } from '../../estilo/index.js'
import { numeroObjetivo } from '../../nucleo/restricciones.js'
import { usuario } from '../../nucleo/memoria.js'
import { soloNumero } from '../../nucleo/utiles.js'
import { quitarVip } from '../../nucleo/vip.js'
import { claveDe, objetivos, participanteDe } from '../grupo/_comun.js'

export default {
  nombre: 'quitarvip',
  alias: ['delvip'],
  categoria: 'dueno',
  soloDueno: true,
  ayuda: 'Quita el VIP: .quitarvip @persona (o con su número)',
  async ejecutar(sock, m, ctx) {
    const numero = await numeroObjetivo({ sock, ctx, m, objetivos, participanteDe, claveDe, soloNumero })
    if (!numero) return ctx.responder(mal(`Menciona, responde o escribe el número: ${ctx.prefijo}quitarvip @persona`))
    await ctx.responder(quitarVip(usuario(numero)) ? ok(`🔓 +${numero} ya no es VIP.`) : mal(`+${numero} no tenía VIP.`))
  }
}

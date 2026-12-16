// Código Oficial de YuiBot-MD.by AmilcarGit
import { mal, ok } from '../../estilo/index.js'
import { numeroObjetivo, perdonarBaneo } from '../../nucleo/restricciones.js'
import { usuario } from '../../nucleo/memoria.js'
import { soloNumero } from '../../nucleo/utiles.js'
import { claveDe, objetivos, participanteDe } from '../grupo/_comun.js'

export default {
  nombre: 'unban',
  alias: ['desbanear'],
  categoria: 'dueno',
  soloDueno: true,
  ayuda: 'Quita el baneo a alguien: .unban @persona (o con su número)',
  async ejecutar(sock, m, ctx) {
    const numero = await numeroObjetivo({ sock, ctx, m, objetivos, participanteDe, claveDe, soloNumero })
    if (!numero) return ctx.responder(mal(`Menciona, responde o escribe el número: ${ctx.prefijo}unban @persona`))
    await ctx.responder(perdonarBaneo(usuario(numero)) ? ok(`✅ +${numero} puede volver a usar el bot.`) : mal(`+${numero} no estaba baneado.`))
  }
}

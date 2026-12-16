// Código Oficial de YuiBot-MD.by AmilcarGit
import ajustes from '../../ajustes.js'
import { mal, ok } from '../../estilo/index.js'
import { banear, numeroObjetivo } from '../../nucleo/restricciones.js'
import { usuario } from '../../nucleo/memoria.js'
import { soloNumero } from '../../nucleo/utiles.js'
import { claveDe, objetivos, participanteDe } from '../grupo/_comun.js'


export default {
  nombre: 'ban',
  alias: ['banear'],
  categoria: 'dueno',
  soloDueno: true,
  ayuda: 'Banea a alguien del bot: .ban @persona motivo (o con su número)',
  async ejecutar(sock, m, ctx) {
    const numero = await numeroObjetivo({ sock, ctx, m, objetivos, participanteDe, claveDe, soloNumero })
    if (!numero) return ctx.responder(mal(`Menciona, responde o escribe el número: ${ctx.prefijo}ban @persona motivo`))
    if (ajustes.dueno.includes(numero)) return ctx.responder(mal('No puedo banear al dueño.'))
    const motivo = ctx.args.filter(a => !/^@?\+?\d{8,15}$/.test(a)).join(' ')
    banear(usuario(numero), motivo, ctx.numero)
    await ctx.responder(ok(`🚫 +${numero} ya no puede usar el bot.${motivo ? `\n📝 ${motivo}` : ''}`))
  }
}


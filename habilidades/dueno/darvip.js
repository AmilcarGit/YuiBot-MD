// Código Oficial de YuiBot-MD.by AmilcarGit
import { mal, ok } from '../../estilo/index.js'
import { numeroObjetivo } from '../../nucleo/restricciones.js'
import { usuario } from '../../nucleo/memoria.js'
import { soloNumero, tiempo } from '../../nucleo/utiles.js'
import { MAX_DIAS, darVip, restanteVip } from '../../nucleo/vip.js'
import { claveDe, objetivos, participanteDe } from '../grupo/_comun.js'

export default {
  nombre: 'darvip',
  alias: ['addvip'],
  categoria: 'dueno',
  soloDueno: true,
  ayuda: 'Da VIP por días: .darvip @persona 30 (o con su número)',
  async ejecutar(sock, m, ctx) {
    const dias = Number(ctx.args.find(a => /^\d{1,3}$/.test(a)))
    if (!Number.isInteger(dias) || dias < 1 || dias > MAX_DIAS) return ctx.responder(mal(`Indica los días (1 a ${MAX_DIAS}): ${ctx.prefijo}darvip @persona 30`))
    const numero = await numeroObjetivo({ sock, ctx, m, objetivos, participanteDe, claveDe, soloNumero })
    if (!numero) return ctx.responder(mal(`Menciona, responde o escribe el número: ${ctx.prefijo}darvip @persona 30`))
    const u = usuario(numero)
    darVip(u, dias)
    await ctx.responder(ok(`⭐ +${numero} es VIP por ${tiempo(restanteVip(u))}.`))
  }
}

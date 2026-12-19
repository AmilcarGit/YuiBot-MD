// Código Oficial de YuiBot-MD.by AmilcarGit
import { caja, mal } from '../../estilo/index.js'
import { conBotones } from '../../nucleo/botones.js'
import { ganarXp } from '../../nucleo/juego.js'
import { formato, tiempo } from '../../nucleo/utiles.js'
import { espera, premio, vipDe } from '../../nucleo/vip.js'

const ESPERA_MS = 6 * 3600000
export const COFRES = [
  { nombre: 'Común', icono: '📦', peso: 70, pago: [100, 250], xp: 30 },
  { nombre: 'Raro', icono: '🎁', peso: 25, pago: [300, 600], xp: 60 },
  { nombre: 'Épico', icono: '👑', peso: 5, pago: [800, 1500], xp: 120 }
]

function tirada(azar) {
  let punto = azar() * COFRES.reduce((a, b) => a + b.peso, 0)
  const cofre = COFRES.find(c => (punto -= c.peso) <= 0) || COFRES[0]
  return { cofre, monedas: Math.round(cofre.pago[0] + azar() * (cofre.pago[1] - cofre.pago[0])) }
}

/** Abre un cofre. Con VIP se tiran dos y se queda el mejor. */
export function abrirCofre(vip, azar = Math.random) {
  const a = tirada(azar)
  if (!vip) return a
  const b = tirada(azar)
  return b.monedas > a.monedas ? b : a
}

export default {
  nombre: 'cofre',
  alias: ['chest'],
  categoria: 'economia',
  ayuda: 'Abre un cofre sorpresa (cada 6 horas)',
  registro: true,
  async ejecutar(sock, m, ctx) {
    const u = ctx.usuario
    const vip = vipDe(ctx)
    const falta = u.ultimoCofre + espera(vip, ESPERA_MS) - Date.now()
    if (falta > 0) return ctx.responder(mal(`📦 El próximo cofre aparece en ${tiempo(falta)}.`))
    const { cofre, monedas } = abrirCofre(vip)
    const pago = premio(vip, monedas)
    u.ultimoCofre = Date.now()
    u.monedas += pago
    ganarXp(u, cofre.xp)
    await conBotones(ctx, caja('Cofre', [
      `${cofre.icono} Cofre *${cofre.nombre}*`,
      `🪙 +${formato(pago)} monedas`,
      `✨ +${cofre.xp} XP`,
      vip && '⭐ VIP: +25 % y mejor de 2 tiradas'
    ]), [{ texto: '⛏️ Minar', cmd: 'minar' }, { texto: '🎁 Daily', cmd: 'daily' }, { texto: '🪪 Perfil', cmd: 'perfil' }])
  }
}

// Código Oficial de YuiBot-MD.by AmilcarGit
import { caja, mal } from '../../estilo/index.js'
import { conBotones } from '../../nucleo/botones.js'
import { ganarXp } from '../../nucleo/juego.js'
import { aleatorio, formato, tiempo } from '../../nucleo/utiles.js'
import { espera, premio, vipDe } from '../../nucleo/vip.js'

const ESPERA_MS = 10 * 60000
export const MINERALES = [
  { nombre: 'Carbón', icono: '⚫', peso: 50, pago: [20, 50] },
  { nombre: 'Hierro', icono: '🔩', peso: 30, pago: [50, 110] },
  { nombre: 'Oro', icono: '🥇', peso: 15, pago: [120, 250] },
  { nombre: 'Diamante', icono: '💎', peso: 5, pago: [300, 600] }
]

/** Qué sale de la mina: null si solo hay piedras (1 de cada 10). `azar` devuelve un número entre 0 y 1. */
export function picar(azar = Math.random) {
  if (azar() < 0.1) return null
  let punto = azar() * MINERALES.reduce((a, b) => a + b.peso, 0)
  const mineral = MINERALES.find(x => (punto -= x.peso) <= 0) || MINERALES[0]
  return { mineral, base: Math.round(mineral.pago[0] + azar() * (mineral.pago[1] - mineral.pago[0])) }
}

export default {
  nombre: 'minar',
  alias: ['mina', 'mine'],
  categoria: 'economia',
  ayuda: 'Pica en la mina y gana monedas (cada 10 min)',
  registro: true,
  async ejecutar(sock, m, ctx) {
    const u = ctx.usuario
    const vip = vipDe(ctx)
    const falta = u.ultimoMinar + espera(vip, ESPERA_MS) - Date.now()
    if (falta > 0) return ctx.responder(mal(`⛏️ La mina se está despejando. Vuelve en ${tiempo(falta)}.`))
    u.ultimoMinar = Date.now()
    ganarXp(u, 20)
    u.veces.minar = (u.veces.minar || 0) + 1
    const hallazgo = picar()
    const atajos = [{ texto: '📦 Cofre', cmd: 'cofre' }, { texto: '💼 Trabajar', cmd: 'trabajar' }, { texto: '🪪 Perfil', cmd: 'perfil' }]
    if (!hallazgo) return conBotones(ctx, caja('Mina', ['🪨 Solo encontraste piedras esta vez.', '✨ +20 XP']), atajos)
    const pago = premio(vip, Math.floor(hallazgo.base * (u.inventario.pico ? 1.25 : 1)))
    u.monedas += pago
    await conBotones(ctx, caja('Mina', [
      `${hallazgo.mineral.icono} Encontraste *${hallazgo.mineral.nombre}*`,
      `🪙 +${formato(pago)} monedas`,
      '✨ +20 XP',
      u.inventario.pico && '⛏️ Pico de hierro: +25 %',
      vip && '⭐ VIP: +25 %'
    ]), atajos)
  }
}

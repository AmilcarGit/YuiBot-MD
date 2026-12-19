// Código Oficial de YuiBot-MD.by AmilcarGit
import { caja, mal } from '../../estilo/index.js'
import { conBotones } from '../../nucleo/botones.js'
import { ganarXp } from '../../nucleo/juego.js'
import { aleatorio, formato, tiempo } from '../../nucleo/utiles.js'
import { premio, vipDe } from '../../nucleo/vip.js'

const DIA = 86400000
export const PREMIOS = [
  { id: 'monedas', texto: 'Monedas', icono: '🪙', peso: 40, rango: [100, 300] },
  { id: 'xp', texto: 'Experiencia', icono: '✨', peso: 25, rango: [60, 150] },
  { id: 'boleto', texto: 'Boleto de gacha', icono: '🎟️', peso: 20, rango: [1, 1] },
  { id: 'monedas', texto: 'Monedas (grande)', icono: '💰', peso: 10, rango: [400, 900] },
  { id: 'boleto', texto: 'Tres boletos', icono: '🎟️', peso: 4, rango: [3, 3] },
  { id: 'jackpot', texto: '¡JACKPOT!', icono: '🎰', peso: 1, rango: [2500, 2500] }
]

/** Elige un premio y su cantidad. `azar` devuelve un número entre 0 y 1. */
export function girar(azar = Math.random) {
  let punto = azar() * PREMIOS.reduce((a, b) => a + b.peso, 0)
  const p = PREMIOS.find(x => (punto -= x.peso) <= 0) || PREMIOS[0]
  return { ...p, cantidad: Math.round(p.rango[0] + azar() * (p.rango[1] - p.rango[0])) }
}

export default {
  nombre: 'gachadiario',
  alias: ['ruletadiaria', 'girar', 'sorpresadiaria'],
  categoria: 'economia',
  ayuda: 'Gira la rueda diaria: monedas, XP o boletos gratis de gacha',
  registro: true,
  async ejecutar(sock, m, ctx) {
    const u = ctx.usuario
    const vip = vipDe(ctx)
    const falta = u.ultimoGachaDiario + DIA - Date.now()
    if (falta > 0) return ctx.responder(mal(`🎡 La rueda ya giró hoy. Vuelve en ${tiempo(falta)}.`))
    u.ultimoGachaDiario = Date.now()
    const r = girar()
    const lineas = []
    if (r.id === 'monedas' || r.id === 'jackpot') {
      const pago = premio(vip, r.cantidad)
      u.monedas += pago
      lineas.push(`${r.icono} ${r.texto}: +${formato(pago)} monedas`)
      if (r.id === 'jackpot') { u.boletos = (u.boletos || 0) + 2; lineas.push('🎟️ +2 boletos de regalo') }
    } else if (r.id === 'xp') {
      ganarXp(u, r.cantidad)
      lineas.push(`${r.icono} ${r.texto}: +${r.cantidad} XP`)
    } else {
      u.boletos = (u.boletos || 0) + r.cantidad
      lineas.push(`${r.icono} ${r.texto}: +${r.cantidad}`)
    }
    if (vip) { u.boletos = (u.boletos || 0) + 1; lineas.push('⭐ VIP: +1 boleto extra') }
    await conBotones(ctx, caja('Rueda diaria', [...lineas, '', `🎟️ Boletos: ${u.boletos || 0} (cada uno paga un ${ctx.prefijo}gacha)`]), [{ texto: '🎰 Usar gacha', cmd: 'gacha' }, { texto: '🎴 Colección', cmd: 'harem' }, { texto: '🏆 Top gacha', cmd: 'topgacha' }])
  }
}

// Código Oficial de YuiBot-MD.by AmilcarGit
import { caja, mal } from '../../estilo/index.js'
import { conBotones } from '../../nucleo/botones.js'
import { ganarXp } from '../../nucleo/juego.js'
import { aleatorio, formato } from '../../nucleo/utiles.js'
import { INTENTOS_EXTRA, premio, vipDe } from '../../nucleo/vip.js'

const INTENTOS = 7
const VIDA_MS = 10 * 60000
const partidas = new Map()

/** Monedas por acertar: más si sobran intentos. */
export const recompensa = restantes => 50 + 30 * restantes

const botones = [{ texto: '🏳️ Rendirme', cmd: 'numero rendirse' }]
const botonesFin = [{ texto: '🔄 Otra vez', cmd: 'numero' }, { texto: '🎲 Dado', cmd: 'dado' }, { texto: '🪪 Perfil', cmd: 'perfil' }]

export default {
  nombre: 'numero',
  alias: ['adivinanumero', 'numgame'],
  categoria: 'juegos',
  ayuda: 'Adivina el número del 1 al 100: .numero y luego .numero 50',
  registro: true,
  async ejecutar(sock, m, ctx) {
    const u = ctx.usuario
    const vip = vipDe(ctx)
    const clave = `${ctx.jid}|${ctx.numero}`
    let p = partidas.get(clave)
    if (p && p.vence < Date.now()) { partidas.delete(clave); p = undefined }
    const entrada = ctx.args[0]?.toLowerCase()

    if (!p) {
      if (entrada && entrada !== 'nuevo') return conBotones(ctx, mal(`No tienes partida. Empieza con ${ctx.prefijo}numero`), [{ texto: '🎯 Empezar', cmd: 'numero' }])
      p = { secreto: aleatorio(1, 100), restantes: INTENTOS + (vip ? INTENTOS_EXTRA : 0), vence: Date.now() + VIDA_MS }
      partidas.set(clave, p)
      return conBotones(ctx, caja('Número secreto', ['🎯 Pensé un número del 1 al 100.', `Tienes ${p.restantes} intentos${vip ? ' (⭐ VIP: +2)' : ''}.`, `Escribe: ${ctx.prefijo}numero 50`]), botones)
    }
    if (entrada === 'rendirse') {
      partidas.delete(clave)
      return conBotones(ctx, caja('Número secreto', [`🏳️ Era el *${p.secreto}*.`]), botonesFin)
    }
    const n = Number(entrada)
    if (!Number.isInteger(n) || n < 1 || n > 100) return conBotones(ctx, mal(`Escribe un número del 1 al 100: ${ctx.prefijo}numero 50`), botones)
    p.restantes--; p.vence = Date.now() + VIDA_MS
    if (n === p.secreto) {
      partidas.delete(clave)
      const pago = premio(vip, recompensa(p.restantes))
      u.monedas += pago
      ganarXp(u, 30)
      return conBotones(ctx, caja('Número secreto', [`🎉 ¡Era el *${n}*!`, `🪙 +${formato(pago)} monedas`, '✨ +30 XP']), botonesFin)
    }
    if (!p.restantes) {
      partidas.delete(clave)
      return conBotones(ctx, caja('Número secreto', [`💥 Se acabaron los intentos. Era el *${p.secreto}*.`]), botonesFin)
    }
    await conBotones(ctx, caja('Número secreto', [`${n < p.secreto ? '⬆️ Más alto' : '⬇️ Más bajo'} que ${n}`, `Te quedan ${p.restantes} intentos.`]), botones)
  }
}

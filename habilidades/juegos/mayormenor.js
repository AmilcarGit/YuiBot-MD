// Código Oficial de YuiBot-MD.by AmilcarGit
import { caja, mal } from '../../estilo/index.js'
import { conBotones } from '../../nucleo/botones.js'
import { ganarXp } from '../../nucleo/juego.js'
import { aleatorio, formato } from '../../nucleo/utiles.js'
import { apuestaMax, vipDe } from '../../nucleo/vip.js'

const NOMBRES = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']
const MAX_RONDAS = 10
const VIDA_MS = 5 * 60000
const MIN_APUESTA = 10
const partidas = new Map()

export const carta = n => `🃏 ${NOMBRES[n]}`

/**
 * Cuánto se multiplica el pozo si aciertas. Se paga según lo difícil que sea (con un 10 % de ventaja
 * para la casa, o 5 % con VIP). Un empate cuenta como fallo, así nunca hay apuesta segura. null si esa opción es imposible (nada mayor que K).
 */
export function multiplicador(n, eleccion, vip = false) {
  const mayores = 13 - n; const menores = n - 1
  const aciertos = eleccion === 'mayor' ? mayores : menores
  if (!aciertos) return null
  return Math.max(1.05, (vip ? 0.95 : 0.9) * 13 / aciertos)
}

/** Resultado de elegir con la carta `actual` cuando sale `nueva`: 'gana', 'pierde' o 'empate'. */
export function resolver(actual, nueva, eleccion) {
  if (nueva === actual) return 'empate'
  return (eleccion === 'mayor') === (nueva > actual) ? 'gana' : 'pierde'
}

const botonesJuego = [{ texto: '⬆️ Mayor', cmd: 'mayormenor mayor' }, { texto: '⬇️ Menor', cmd: 'mayormenor menor' }, { texto: '💰 Retirar', cmd: 'mayormenor retirar' }]
const botonesFin = [{ texto: '🔁 Otra de 100', cmd: 'mayormenor 100' }, { texto: '🎡 Ruleta', cmd: 'ruleta' }, { texto: '🪪 Perfil', cmd: 'perfil' }]

const tablero = (p, vip) => {
  const mm = multiplicador(p.carta, 'mayor', vip); const mn = multiplicador(p.carta, 'menor', vip)
  return caja('Mayor o menor', [
    `${carta(p.carta)}   ·   Ronda ${p.rondas + 1}/${MAX_RONDAS}`,
    `🪙 Pozo: ${formato(Math.floor(p.pozo))}`,
    '',
    `⬆️ Mayor ${mm ? `x${mm.toFixed(2)}` : '—'}   ⬇️ Menor ${mn ? `x${mn.toFixed(2)}` : '—'}`
  ])
}

export default {
  nombre: 'mayormenor',
  alias: ['hilo', 'highlow'],
  categoria: 'juegos',
  ayuda: 'Adivina si la próxima carta es mayor o menor: .mayormenor 100',
  registro: true,
  async ejecutar(sock, m, ctx) {
    const u = ctx.usuario
    const vip = vipDe(ctx)
    const clave = `${ctx.jid}|${ctx.numero}`
    let p = partidas.get(clave)
    if (p && p.vence < Date.now()) { partidas.delete(clave); p = undefined } // la apuesta de una partida abandonada se pierde
    const orden = ctx.args[0]?.toLowerCase()

    if (!p) {
      const apuesta = parseInt(orden, 10)
      if (!apuesta) return conBotones(ctx, mal(`Apuesta monedas: ${ctx.prefijo}mayormenor 100`), [{ texto: '🪙 100', cmd: 'mayormenor 100' }, { texto: '🪙 500', cmd: 'mayormenor 500' }, { texto: '🪙 1000', cmd: 'mayormenor 1000' }])
      if (apuesta < MIN_APUESTA) return ctx.responder(mal(`La apuesta mínima es ${MIN_APUESTA} monedas.`))
      if (apuesta > apuestaMax(vip)) return ctx.responder(mal(`La apuesta máxima es ${formato(apuestaMax(vip))}${vip ? '' : ' (con VIP, mucho más)'}.`))
      if (apuesta > u.monedas) return ctx.responder(mal('No tienes tantas monedas.'))
      u.monedas -= apuesta
      p = { carta: aleatorio(1, 13), pozo: apuesta, apuesta, rondas: 0, vence: Date.now() + VIDA_MS }
      partidas.set(clave, p)
      return conBotones(ctx, tablero(p, vip), botonesJuego)
    }

    if (orden === 'retirar') {
      partidas.delete(clave)
      u.monedas += Math.floor(p.pozo)
      ganarXp(u, 15)
      return conBotones(ctx, caja('Mayor o menor', [`💰 Te retiraste con ${formato(Math.floor(p.pozo))} monedas.`, `🪙 Saldo: ${formato(u.monedas)}`]), botonesFin)
    }
    if (orden !== 'mayor' && orden !== 'menor') return conBotones(ctx, tablero(p, vip), botonesJuego)

    const mult = multiplicador(p.carta, orden, vip)
    if (!mult) return conBotones(ctx, mal(`Con ${carta(p.carta)} no hay carta ${orden}: elige la otra opción.`), botonesJuego)
    const nueva = aleatorio(1, 13)
    const res = resolver(p.carta, nueva, orden)
    const antes = p.carta
    if (res !== 'gana') {
      partidas.delete(clave)
      return conBotones(ctx, caja('Mayor o menor', [`${carta(antes)} → ${carta(nueva)}`, `💥 ${res === 'empate' ? 'Igual: el empate gana la casa' : 'Fallaste'} y pierdes ${formato(Math.floor(p.pozo))} monedas.`, `🪙 Saldo: ${formato(u.monedas)}`]), botonesFin)
    }
    p.pozo *= mult; p.rondas++; p.carta = nueva; p.vence = Date.now() + VIDA_MS
    ganarXp(u, 10)
    if (p.rondas >= MAX_RONDAS) {
      partidas.delete(clave)
      u.monedas += Math.floor(p.pozo)
      return conBotones(ctx, caja('Mayor o menor', [`${carta(antes)} → ${carta(nueva)}`, `🏆 ¡${MAX_RONDAS} aciertos seguidos! Cobras ${formato(Math.floor(p.pozo))} monedas.`, `🪙 Saldo: ${formato(u.monedas)}`]), botonesFin)
    }
    await conBotones(ctx, caja('Mayor o menor', [`${carta(antes)} → ${carta(nueva)}`, `✅ ¡Acertaste! x${mult.toFixed(2)}`, '', tablero(p, vip)]), botonesJuego)
  }
}

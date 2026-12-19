// Código Oficial de YuiBot-MD.by AmilcarGit
import { caja, mal } from '../../estilo/index.js'
import { conBotones } from '../../nucleo/botones.js'
import { ganarXp } from '../../nucleo/juego.js'
import { aleatorio, formato } from '../../nucleo/utiles.js'
import { PISTAS_AHORCADO, premio, vipDe } from '../../nucleo/vip.js'

export const PALABRAS = {
  Animal: ['elefante', 'jirafa', 'delfin', 'murcielago', 'cocodrilo', 'mariposa', 'pinguino', 'tortuga', 'colibri', 'cangrejo', 'llama', 'zorro'],
  Comida: ['hamburguesa', 'ceviche', 'chocolate', 'empanada', 'mermelada', 'tallarines', 'pizza', 'helado', 'sandia', 'mantequilla', 'galletas', 'arroz'],
  Tecnología: ['teclado', 'bluetooth', 'algoritmo', 'servidor', 'navegador', 'pantalla', 'programa', 'internet', 'bateria', 'contrasena', 'impresora', 'whatsapp'],
  Lugar: ['biblioteca', 'aeropuerto', 'montana', 'desierto', 'cascada', 'estadio', 'hospital', 'playa', 'isla', 'volcan', 'museo', 'plaza'],
  Objeto: ['paraguas', 'mochila', 'linterna', 'cuaderno', 'ventana', 'espejo', 'tijeras', 'reloj', 'cepillo', 'bicicleta', 'guitarra', 'telescopio']
}
const MAX_FALLOS = 6
const VIDA_MS = 10 * 60000
const COSTO_PISTA = 100
const partidas = new Map()

export const limpiar = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/g, '')

export function nuevaPartida(azar = Math.random) {
  const categorias = Object.keys(PALABRAS)
  const categoria = categorias[Math.floor(azar() * categorias.length)]
  const lista = PALABRAS[categoria]
  return { palabra: lista[Math.floor(azar() * lista.length)], categoria, aciertos: new Set(), fallos: new Set(), pistas: 0, malas: 0, inicio: Date.now(), vence: Date.now() + VIDA_MS }
}

export const gano = p => [...p.palabra].every(l => p.aciertos.has(l))
export const mostrar = p => [...p.palabra].map(l => (p.aciertos.has(l) ? l.toUpperCase() : '_')).join(' ')
const errores = p => p.fallos.size + p.malas
const vidas = p => '❤️'.repeat(MAX_FALLOS - errores(p)) + '🖤'.repeat(errores(p))

const botones = [{ texto: '💡 Pista', cmd: 'ahorcado pista' }, { texto: '🏳️ Rendirse', cmd: 'ahorcado rendirse' }]
const botonesFin = [{ texto: '🔄 Otra palabra', cmd: 'ahorcado' }, { texto: '🔢 Número', cmd: 'numero' }, { texto: '🪪 Perfil', cmd: 'perfil' }]

const tablero = (p, extra = []) => caja('Ahorcado', [
  `📂 Categoría: ${p.categoria} · ${p.palabra.length} letras`, '', `*${mostrar(p)}*`, '',
  `${vidas(p)}`,
  p.fallos.size > 0 && `❌ ${[...p.fallos].join(' ').toUpperCase()}`,
  ...extra
])

export default {
  nombre: 'ahorcado',
  alias: ['hangman'],
  categoria: 'juegos',
  ayuda: 'Adivina la palabra: .ahorcado y luego .ahorcado a (letra o palabra)',
  registro: true,
  async ejecutar(sock, m, ctx) {
    const u = ctx.usuario
    const vip = vipDe(ctx)
    let p = partidas.get(ctx.jid)
    if (p && p.vence < Date.now()) { partidas.delete(ctx.jid); p = undefined }
    const entrada = limpiar(ctx.args.join(''))
    const pedido = ctx.args[0]?.toLowerCase()

    if (!p) {
      if (pedido && pedido !== 'nuevo') return conBotones(ctx, mal(`No hay partida aquí. Empieza con ${ctx.prefijo}ahorcado`), [{ texto: '🎯 Empezar', cmd: 'ahorcado' }])
      p = nuevaPartida()
      partidas.set(ctx.jid, p)
      return conBotones(ctx, tablero(p, [`Escribe una letra o la palabra: ${ctx.prefijo}ahorcado a`]), botones)
    }
    if (!pedido) return conBotones(ctx, tablero(p), botones)

    if (pedido === 'rendirse') {
      if (!ctx.esAdmin && !ctx.esDueno && Date.now() - p.inicio < 60000) return ctx.responder(mal('Espera un minuto antes de rendirse: otros siguen jugando.'))
      partidas.delete(ctx.jid)
      return conBotones(ctx, caja('Ahorcado', [`🏳️ La palabra era *${p.palabra.toUpperCase()}*.`]), botonesFin)
    }

    if (pedido === 'pista') {
      const libres = PISTAS_AHORCADO
      if (vip ? p.pistas >= libres : p.pistas >= 1) return ctx.responder(mal(vip ? `Ya usaste las ${libres} pistas de esta palabra.` : 'Solo hay 1 pista por palabra (con VIP, 3 gratis).'))
      if (!vip) {
        if (u.monedas < COSTO_PISTA) return ctx.responder(mal(`La pista cuesta ${COSTO_PISTA} monedas.`))
        u.monedas -= COSTO_PISTA
      }
      const ocultas = [...new Set(p.palabra)].filter(l => !p.aciertos.has(l))
      p.aciertos.add(ocultas[aleatorio(0, ocultas.length - 1)]); p.pistas++
      if (gano(p)) return terminar(ctx, p, vip, u, true)
      return conBotones(ctx, tablero(p, [vip ? `💡 Pista gratis (${p.pistas}/${libres})` : `💡 Pista (-${COSTO_PISTA} monedas)`]), botones)
    }

    if (!entrada) return conBotones(ctx, mal('Escribe una letra o la palabra completa.'), botones)
    if (entrada.length === 1) {
      if (p.aciertos.has(entrada) || p.fallos.has(entrada)) return conBotones(ctx, mal(`La *${entrada.toUpperCase()}* ya la dijeron.`), botones)
      if (p.palabra.includes(entrada)) p.aciertos.add(entrada); else p.fallos.add(entrada)
    } else if (entrada === p.palabra) {
      for (const l of p.palabra) p.aciertos.add(l)
    } else {
      p.malas++ // palabra equivocada: cuesta una vida
    }
    p.vence = Date.now() + VIDA_MS
    if (gano(p)) return terminar(ctx, p, vip, u)
    if (errores(p) >= MAX_FALLOS) {
      partidas.delete(ctx.jid)
      return conBotones(ctx, caja('Ahorcado', [`💀 Perdieron. La palabra era *${p.palabra.toUpperCase()}*.`]), botonesFin)
    }
    await conBotones(ctx, tablero(p), botones)
  }
}

async function terminar(ctx, p, vip, u, conPista = false) {
  partidas.delete(ctx.jid)
  const pago = premio(vip, Math.max(40, 100 + 20 * (MAX_FALLOS - errores(p)) - 30 * p.pistas))
  u.monedas += pago
  ganarXp(u, 40)
  await conBotones(ctx, caja('Ahorcado', [`🎉 ¡Palabra completa: *${p.palabra.toUpperCase()}*!`, `🏅 Lo resolvió ${u.nombre || 'alguien'}${conPista ? ' (con pista)' : ''}`, `🪙 +${formato(pago)} monedas · ✨ +40 XP`]), botonesFin)
}

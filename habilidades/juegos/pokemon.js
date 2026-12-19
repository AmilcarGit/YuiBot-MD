// Código Oficial de YuiBot-MD.by AmilcarGit
import { caja, mal } from '../../estilo/index.js'
import { conBotones } from '../../nucleo/botones.js'
import { ganarXp } from '../../nucleo/juego.js'
import { aleatorio, formato, tiempo } from '../../nucleo/utiles.js'
import { espera, premio, vipDe } from '../../nucleo/vip.js'

const API = 'https://pokeapi.co/api/v2/pokemon'
const ESPERA_MS = 30000
export const RAREZAS = [
  { nombre: 'Común', icono: '⬜', prob: 0.60, premio: 20, ids: [1, 151] },
  { nombre: 'Rara', icono: '🟣', prob: 0.25, premio: 50, ids: [152, 251] },
  { nombre: 'Épica', icono: '🟠', prob: 0.12, premio: 100, ids: [252, 386] },
  { nombre: 'Legendaria', icono: '🌟', prob: 0.03, premio: 300, ids: [387, 898] }
]

/** Elige la rareza según su probabilidad. `azar` devuelve un número entre 0 y 1. */
export function elegirRareza(azar = Math.random) {
  let punto = azar()
  for (const r of RAREZAS) { punto -= r.prob; if (punto <= 0) return r }
  return RAREZAS[0]
}

/** Datos de un Pokémon desde PokeAPI (nombre, tipos, estadísticas e imagen). `pedir` permite probarlo sin red. */
export async function obtener(id, pedir = fetch) {
  const r = await pedir(`${API}/${id}`, { signal: AbortSignal.timeout(10000) })
  if (!r.ok) throw new Error(`PokeAPI ${r.status}`)
  const d = await r.json()
  const stat = n => d.stats?.find(s => s.stat?.name === n)?.base_stat ?? 0
  return {
    id: d.id,
    nombre: d.name.charAt(0).toUpperCase() + d.name.slice(1),
    tipos: (d.types || []).map(t => t.type.name).join(' / ') || '—',
    vida: stat('hp'), ataque: stat('attack'), defensa: stat('defense'), velocidad: stat('speed'),
    imagen: d.sprites?.other?.['official-artwork']?.front_default || d.sprites?.front_default || null
  }
}

/** Muestra la Pokédex del usuario (últimos 10 capturados). */
export async function verDex(ctx) {
  const u = ctx.usuario
  u.pokedex ??= {}
  const ids = Object.keys(u.pokedex)
  const total = ids.reduce((a, id) => a + u.pokedex[id].veces, 0)
  return conBotones(ctx, caja('Pokédex', [
    `📖 Distintos: ${ids.length} · Capturas: ${total}`,
    ...ids.slice(-10).reverse().map(id => `• #${id} ${u.pokedex[id].nombre} (x${u.pokedex[id].veces})`),
    !ids.length && `Aún no atrapas ninguno: usa ${ctx.prefijo}pokemon`
  ]), [{ texto: '🎒 Atrapar', cmd: 'pokemon' }, { texto: '🪪 Perfil', cmd: 'perfil' }])
}

export default {
  nombre: 'pokemon',
  alias: ['pkm'],
  categoria: 'juegos',
  ayuda: 'Atrapa un Pokémon al azar con su imagen · .pokemon dex: tu Pokédex',
  registro: true,
  async ejecutar(sock, m, ctx) {
    const u = ctx.usuario
    u.pokedex ??= {}
    const vip = vipDe(ctx)
    const botones = [{ texto: '🔁 Otro', cmd: 'pokemon' }, { texto: '📖 Pokédex', cmd: 'pokedex' }, { texto: '🪪 Perfil', cmd: 'perfil' }]

    if (ctx.args[0]?.toLowerCase() === 'dex') return verDex(ctx)

    const falta = u.ultimoPokemon + espera(vip, ESPERA_MS) - Date.now()
    if (falta > 0) return ctx.responder(mal(`⏳ Espera ${tiempo(falta)} para buscar otro.`))

    const rareza = elegirRareza()
    let p
    try {
      p = await obtener(aleatorio(rareza.ids[0], rareza.ids[1]))
    } catch (error) {
      console.error(`pokemon: ${error.message}`)
      return ctx.responder(mal('No pude contactar con la Pokédex ahora. Prueba otra vez en un momento.'))
    }
    u.ultimoPokemon = Date.now()
    const previo = u.pokedex[p.id]
    u.pokedex[p.id] = { nombre: p.nombre, veces: (previo?.veces || 0) + 1 }
    const pago = premio(vip, rareza.premio)
    u.monedas += pago
    ganarXp(u, 15)
    const texto = caja('Pokémon', [
      `${rareza.icono} *${p.nombre}* · #${p.id} · ${rareza.nombre}`,
      `🔥 Tipo: ${p.tipos}`,
      `❤️ ${p.vida}  ⚔️ ${p.ataque}  🛡️ ${p.defensa}  💨 ${p.velocidad}`,
      '',
      previo ? `🔁 Repetido (x${u.pokedex[p.id].veces})` : '✨ ¡Nuevo en tu Pokédex!',
      `🪙 +${formato(pago)} monedas · ✨ +15 XP`
    ])
    await conBotones(ctx, texto, botones, p.imagen ? { media: p.imagen } : undefined)
  }
}

// Código Oficial de YuiBot-MD.by AmilcarGit
import { caja, aviso } from '../../estilo/index.js'
import { conBotones } from '../../nucleo/botones.js'
import { rarezaDe } from '../../nucleo/gacha.js'
import { todosUsuarios } from '../../nucleo/memoria.js'

const medallas = ['🥇', '🥈', '🥉']

/** Resumen de la colección de alguien: personajes distintos y cuántos son Legendarios/Épicos. */
export function resumen(u) {
  const nombres = Object.keys(u.coleccion || {}).filter(n => u.coleccion[n] > 0)
  const cuenta = r => nombres.filter(n => rarezaDe(n) === r).length
  return { distintos: nombres.length, legendarios: cuenta('Legendaria'), epicos: cuenta('Épica') }
}

/** Ranking: más personajes distintos; empata quien tenga más Legendarios y luego más Épicos. */
export function rankingGacha(usuarios) {
  return Object.entries(usuarios)
    .map(([numero, u]) => ({ numero, nombre: u.nombre || 'Jugador', ...resumen(u) }))
    .filter(x => x.distintos > 0)
    .sort((a, b) => b.distintos - a.distintos || b.legendarios - a.legendarios || b.epicos - a.epicos)
}

export default {
  nombre: 'topgacha',
  alias: ['topcolecciones', 'topharem'],
  categoria: 'economia',
  ayuda: 'Ranking de quienes tienen más personajes distintos',
  async ejecutar(sock, m, ctx) {
    const lista = rankingGacha(todosUsuarios())
    if (!lista.length) return conBotones(ctx, aviso('Nadie tiene personajes todavía. ¡Sé el primero con .gacha!'), [{ texto: '🎰 Gacha', cmd: 'gacha' }])
    const fila = (x, i) => `${medallas[i] || `${i + 1}.`} ${x.nombre} · 🎴 ${x.distintos}${x.legendarios ? ` · 🌟${x.legendarios}` : ''}${x.epicos ? ` · 🟣${x.epicos}` : ''}`
    const mio = lista.findIndex(x => x.numero === ctx.numero)
    await conBotones(ctx, caja('Top gacha', [
      ...lista.slice(0, 10).map(fila),
      '',
      mio >= 0 ? `📍 Tú vas #${mio + 1} con ${lista[mio].distintos} personajes` : '📍 Aún no apareces: invoca con .gacha'
    ]), [{ texto: '🎰 Gacha', cmd: 'gacha' }, { texto: '🎴 Mi colección', cmd: 'harem' }, { texto: '🎟️ Rueda diaria', cmd: 'gachadiario' }])
  }
}

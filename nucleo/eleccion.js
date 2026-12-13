// Código Oficial de YuiBot-MD.by AmilcarGit
// Elige el resultado de YouTube que más se parece a lo que la persona pidió (no siempre el primero es el bueno).

const sinTildes = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9ñ ]/g, ' ').replace(/\s+/g, ' ').trim()
const palabras = t => sinTildes(t).split(' ').filter(p => p.length > 1)

// Versiones que casi nadie quiere salvo que las pida.
const NO_PEDIDAS = ['cover', 'remix', 'karaoke', 'instrumental', 'live', 'en vivo', 'concierto', 'reaction', 'reaccion', 'tutorial', 'slowed', 'sped up', 'nightcore', '8d', 'mashup', 'parodia', 'loop', 'extended', 'acustico', 'acoustic', 'piano', 'tiktok', 'shorts']
const LARGAS_OK = ['mix', 'hora', 'horas', 'hour', 'album', 'completo', 'full', 'playlist']

export function segundos(duracion) {
  const partes = String(duracion || '').split(':').map(Number)
  if (!partes.length || partes.some(Number.isNaN)) return null
  return partes.reduce((a, p) => a * 60 + p, 0)
}

/** Puntaje de un resultado respecto a la búsqueda: más alto = más parecido. */
export function puntaje(consulta, video, posicion = 0) {
  const q = sinTildes(consulta)
  const pq = palabras(consulta)
  const texto = ` ${sinTildes(`${video.titulo} ${video.canal || ''}`)} `
  let p = pq.length ? (10 * pq.filter(w => texto.includes(` ${w} `) || texto.includes(w)).length) / pq.length : 0
  for (const mala of NO_PEDIDAS) if (texto.includes(` ${mala} `) && !q.includes(mala)) p -= 4
  if (/\b(official|oficial|vevo|topic|audio)\b/.test(texto)) p += 1.5
  const s = segundos(video.duracion)
  if (s !== null) {
    if (s > 720 && !LARGAS_OK.some(w => q.includes(w))) p -= 3
    if (s < 45) p -= 2
  }
  return p - 0.2 * posicion
}

/** Devuelve { mejor, otros }: el más parecido y los demás ordenados por parecido. */
export function elegirMejor(consulta, lista) {
  const puntuados = lista.map((v, i) => ({ v, p: puntaje(consulta, v, i) })).sort((a, b) => b.p - a.p)
  return { mejor: puntuados[0]?.v || null, otros: puntuados.slice(1).map(x => x.v) }
}

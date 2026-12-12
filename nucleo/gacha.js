// Código Oficial de YuiBot-MD.by AmilcarGit
// Gacha: tiradas con garantía, colección, venta de repetidos e intercambios entre jugadores.
import { rarezas } from './juego.js'

export const COSTO = 200
export const COSTO_X10 = 1800
export const GARANTIA = 30 // tiradas sin Épica o mejor → la siguiente lo es
export const VALOR = { Común: 40, Rara: 120, Épica: 400, Legendaria: 1500 }
export const MARCAS = { Común: '⚪', Rara: '🔵', Épica: '🟣', Legendaria: '🌟' }
export const ORDEN = rarezas.map(r => r.nombre)

export const catalogo = () => rarezas.flatMap(r => r.personajes.map(nombre => ({ nombre, rareza: r.nombre })))
export const rarezaDe = nombre => catalogo().find(c => c.nombre === nombre)?.rareza || null
const rango = rareza => ORDEN.indexOf(rareza)

const sinTildes = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9ñ ]/g, ' ').replace(/\s+/g, ' ').trim()

/** Encuentra un personaje por nombre (sin importar tildes ni mayúsculas, o solo el comienzo/parte). */
export function buscar(texto, entre = catalogo().map(c => c.nombre)) {
  const q = sinTildes(texto)
  if (!q) return { nombre: null, opciones: [] }
  const exacto = entre.find(n => sinTildes(n) === q)
  if (exacto) return { nombre: exacto, opciones: [] }
  let cerca = entre.filter(n => sinTildes(n).startsWith(q))
  if (!cerca.length) cerca = entre.filter(n => sinTildes(n).includes(q))
  return cerca.length === 1 ? { nombre: cerca[0], opciones: [] } : { nombre: null, opciones: cerca }
}

function elegirRareza({ suerte, minima, azar }) {
  const pesos = rarezas.map(r => (rango(r.nombre) < rango(minima) ? 0 : r.nombre === 'Legendaria' && suerte ? r.peso * 3 : r.peso))
  let punto = azar() * pesos.reduce((a, b) => a + b, 0)
  for (let i = 0; i < rarezas.length; i++) { punto -= pesos[i]; if (pesos[i] > 0 && punto <= 0) return rarezas[i] }
  return rarezas.findLast(r => r.peso > 0)
}

/** Una tirada. Aplica la garantía y guarda el personaje en la colección. */
export function tirarUna(u, { suerte = false, minima = 'Común', azar = Math.random } = {}) {
  u.coleccion ??= {}
  const sinSuerte = (u.garantia || 0) + 1 >= GARANTIA
  if (sinSuerte && rango(minima) < rango('Épica')) minima = 'Épica'
  const r = elegirRareza({ suerte, minima, azar })
  const personaje = r.personajes[Math.floor(azar() * r.personajes.length)]
  const nuevo = !u.coleccion[personaje]
  u.coleccion[personaje] = (u.coleccion[personaje] || 0) + 1
  u.garantia = rango(r.nombre) >= rango('Épica') ? 0 : (u.garantia || 0) + 1
  return { personaje, rareza: r.nombre, nuevo, garantizada: sinSuerte && rango(r.nombre) >= rango('Épica') }
}

/** Diez tiradas; si en las primeras nueve no salió una Rara o mejor, la décima lo es. */
export function tirarDiez(u, opciones = {}) {
  const lista = []
  for (let i = 0; i < 10; i++) {
    const falta = i === 9 && !lista.some(t => rango(t.rareza) >= rango('Rara'))
    lista.push(tirarUna(u, { ...opciones, minima: falta ? 'Rara' : 'Común' }))
  }
  return lista
}

/** Cuánto falta para la tirada garantizada. */
export const faltanParaGarantia = u => Math.max(1, GARANTIA - (u.garantia || 0))

/** Colección ordenada por rareza con el avance. */
export function progreso(u) {
  const mia = u.coleccion || {}
  const grupos = rarezas.map(r => ({ rareza: r.nombre, tengo: r.personajes.filter(n => mia[n] > 0).map(n => ({ nombre: n, cantidad: mia[n] })), total: r.personajes.length }))
  const tengo = grupos.reduce((a, g) => a + g.tengo.length, 0)
  const total = grupos.reduce((a, g) => a + g.total, 0)
  return { grupos, tengo, total, porcentaje: Math.round((tengo / total) * 100) }
}

/** Vende copias repetidas (siempre te queda una). Devuelve { vendidos, monedas }. */
export function vender(u, nombre, cantidad = 1) {
  const rareza = rarezaDe(nombre)
  const extra = (u.coleccion?.[nombre] || 0) - 1
  if (!rareza || extra < 1) throw new Error(`No tienes repetidas de ${nombre}: siempre te quedas con una.`)
  const n = Math.min(extra, Math.max(1, Math.floor(cantidad) || 1))
  u.coleccion[nombre] -= n
  const monedas = n * VALOR[rareza]
  u.monedas += monedas
  return { vendidos: n, monedas, rareza }
}

/** Vende todas las repetidas Comunes y Raras (las Épicas y Legendarias solo se venden por nombre). */
export function venderRepetidos(u) {
  let vendidos = 0, monedas = 0
  for (const { nombre, rareza } of catalogo()) {
    if (rango(rareza) > rango('Rara') || (u.coleccion?.[nombre] || 0) < 2) continue
    const r = vender(u, nombre, u.coleccion[nombre] - 1)
    vendidos += r.vendidos; monedas += r.monedas
  }
  return { vendidos, monedas }
}

// ── Intercambios: una oferta pendiente por destinatario, vence en 3 minutos ──
const ofertas = new Map()
export const VIGENCIA = 180000

export function crearOferta({ de, a, doy, pido, usuarios, ahora = Date.now() }) {
  if (de === a) throw new Error('No puedes intercambiar contigo mismo.')
  const yo = usuarios[de], otro = usuarios[a]
  if (!otro?.registrado) throw new Error('Esa persona no está registrada en el bot.')
  if (!(yo?.coleccion?.[doy] > 0)) throw new Error(`No tienes a ${doy}.`)
  if (!(otro.coleccion?.[pido] > 0)) throw new Error(`${otro.nombre || 'Esa persona'} no tiene a ${pido}.`)
  if (doy === pido) throw new Error('Pides el mismo personaje que das.')
  if (ofertas.size > 300) ofertas.delete(ofertas.keys().next().value)
  ofertas.set(a, { de, a, doy, pido, expira: ahora + VIGENCIA })
  return { vence: VIGENCIA }
}

export const ofertaPara = (a, ahora = Date.now()) => {
  const o = ofertas.get(a)
  if (o && o.expira < ahora) { ofertas.delete(a); return null }
  return o || null
}

export function rechazarOferta(a) { return ofertas.delete(a) }

/** Cierra el trato si los dos siguen teniendo lo prometido. */
export function aceptarOferta(a, usuarios, ahora = Date.now()) {
  const o = ofertaPara(a, ahora)
  if (!o) throw new Error('No tienes ninguna oferta pendiente (o ya venció).')
  const yo = usuarios[a], otro = usuarios[o.de]
  ofertas.delete(a)
  if (!(otro?.coleccion?.[o.doy] > 0) || !(yo?.coleccion?.[o.pido] > 0)) throw new Error('El trato ya no es posible: alguien ya no tiene el personaje.')
  otro.coleccion[o.doy]--; yo.coleccion[o.doy] = (yo.coleccion[o.doy] || 0) + 1
  yo.coleccion[o.pido]--; otro.coleccion[o.pido] = (otro.coleccion[o.pido] || 0) + 1
  for (const u of [yo, otro]) for (const k of Object.keys(u.coleccion)) if (u.coleccion[k] <= 0) delete u.coleccion[k]
  return o
}

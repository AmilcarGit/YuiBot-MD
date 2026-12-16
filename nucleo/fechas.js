// Código Oficial de YuiBot-MD.by AmilcarGit
// Fechas en lenguaje natural para .evento: "viernes 8pm", "mañana 20:30", "25/12 6pm", "hoy 9:15".
import { ZONA } from '../estilo/temas.js'

const DIAS = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado']
const sinTildes = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Partes de calendario de un instante en una zona: { y, m, d, h, mi, dia }. */
function partes(fecha, zona) {
  const f = new Intl.DateTimeFormat('en-GB', { timeZone: zona, year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hour12: false, weekday: 'long' }).formatToParts(fecha)
  const v = Object.fromEntries(f.map(p => [p.type, p.value]))
  return { y: +v.year, m: +v.month, d: +v.day, h: +v.hour % 24, mi: +v.minute, dia: ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'].indexOf(v.weekday.toLowerCase()) }
}

/** Instante UTC que corresponde a esa fecha y hora de pared en la zona. */
function deZona(y, m, d, h, mi, zona) {
  const aprox = Date.UTC(y, m - 1, d, h, mi)
  const p = partes(new Date(aprox), zona)
  const visto = Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi)
  return new Date(aprox - (visto - aprox))
}

/** Devuelve { fecha: Date, resto } con la fecha/hora que dice el texto, o null si no entiende ninguna. Sin hora usa las 20:00. */
export function leerFecha(texto, ahora = new Date(), zona = ZONA) {
  let t = ` ${sinTildes(texto)} `
  const hoy = partes(ahora, zona)
  let y = hoy.y; let m = hoy.m; let d = hoy.d; let hallada = false
  const sumar = n => { const x = new Date(Date.UTC(hoy.y, hoy.m - 1, hoy.d + n)); y = x.getUTCFullYear(); m = x.getUTCMonth() + 1; d = x.getUTCDate(); hallada = true }
  let r
  if ((r = t.match(/ (\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))? /))) {
    d = +r[1]; m = +r[2]; y = r[3] ? (+r[3] < 100 ? 2000 + +r[3] : +r[3]) : hoy.y; hallada = true
    if (!r[3] && deZona(y, m, d, 23, 59, zona) < ahora) y++
    t = t.replace(r[0], ' ')
  } else if (/ pasado manana /.test(t)) { sumar(2); t = t.replace(' pasado manana ', ' ') } else if (/ manana /.test(t)) { sumar(1); t = t.replace(' manana ', ' ') } else if (/ hoy /.test(t)) { sumar(0); t = t.replace(' hoy ', ' ') } else {
    const i = DIAS.findIndex(x => new RegExp(` (el |este |proximo )?${x} `).test(t))
    if (i >= 0) { let falta = (i - hoy.dia + 7) % 7; if (falta === 0) falta = 7; sumar(falta); t = t.replace(new RegExp(` (el |este |proximo )?${DIAS[i]} `), ' ') }
  }
  let h = 20; let mi = 0; let conHora = false
  if ((r = t.match(/ (?:a las |a la |las |la )?(\d{1,2})(?::(\d{2}))? ?(am|pm|a\.m\.|p\.m\.|h|hrs)? /)) && (r[2] || r[3] || /a las|a la|las /.test(r[0]))) {
    h = +r[1]; mi = r[2] ? +r[2] : 0
    if (/p/.test(r[3] || '') && h < 12) h += 12
    if (/a/.test(r[3] || '') && h === 12) h = 0
    conHora = true; t = t.replace(r[0], ' ')
  }
  if (!hallada && !conHora) return null
  if (h > 23 || mi > 59 || m > 12 || d > 31) return null
  let fecha = deZona(y, m, d, h, mi, zona)
  if (!hallada && fecha < ahora) fecha = new Date(fecha.getTime() + 864e5) // solo hora y ya pasó: mañana
  return { fecha, resto: t.replace(/\s+/g, ' ').trim() }
}

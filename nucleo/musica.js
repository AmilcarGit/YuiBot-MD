// Código Oficial de YuiBot-MD.by AmilcarGit
// Compositor de música de fondo: genera una pista corta y original (sin derechos de autor ni internet) para los stickers con sonido.
// Todo se calcula en Node (ondas, notas, batería, eco) y se entrega como WAV; ffmpeg lo pasa luego a Opus.
const SR = 32000
const mid = n => 440 * 2 ** ((n - 69) / 12)

/** Generador pseudoaleatorio con semilla: el mismo sticker siempre da la misma melodía. */
export function azarDe(semilla) {
  let a = semilla >>> 0
  return () => {
    a = (a + 0x6D2B79F5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const onda = (tipo, f) => {
  const p = f - Math.floor(f)
  if (tipo === 'tri') return 4 * Math.abs(p - 0.5) - 1
  if (tipo === 'cuad') return p < 0.5 ? 1 : -1
  if (tipo === 'pulso') return p < 0.25 ? 1 : -1
  if (tipo === 'sierra') return 2 * p - 1
  return Math.sin(2 * Math.PI * p)
}

/** Una nota. `tipo`: sin · tri · cuad · pulso · sierra · piano · campana. */
function nota(buf, ini, dur, freq, { tipo = 'sin', vol = 0.3, ataque = 0.01, relajo = 0.12, vibrato = 0 } = {}) {
  const i0 = Math.floor(ini * SR); const n = Math.floor((dur + relajo) * SR)
  let fase = 0
  for (let i = 0; i < n; i++) {
    const j = i0 + i; if (j < 0 || j >= buf.length) { if (j >= buf.length) break; continue }
    const t = i / SR
    let env = t < ataque ? t / ataque : 1
    if (t > dur) env *= Math.max(0, 1 - (t - dur) / relajo)
    fase += (freq * (1 + (vibrato ? vibrato * Math.sin(2 * Math.PI * 5.5 * t) : 0))) / SR
    let v
    if (tipo === 'piano') { env *= Math.exp(-2.2 * t); v = Math.sin(2 * Math.PI * fase) + 0.4 * Math.sin(4 * Math.PI * fase) * Math.exp(-3 * t) + 0.15 * Math.sin(6 * Math.PI * fase) * Math.exp(-6 * t) }
    else if (tipo === 'campana') { env *= Math.exp(-3.2 * t); v = Math.sin(2 * Math.PI * fase) + 0.45 * Math.sin(2 * Math.PI * fase * 2.76) * Math.exp(-4 * t) + 0.2 * Math.sin(2 * Math.PI * fase * 5.4) * Math.exp(-8 * t) }
    else v = onda(tipo, fase)
    buf[j] += v * env * vol
  }
}

function bombo(buf, ini, vol = 0.9, grave = 45) {
  const i0 = Math.floor(ini * SR); let fase = 0
  for (let i = 0; i < 0.28 * SR; i++) {
    const j = i0 + i; if (j >= buf.length) break
    const t = i / SR; fase += (grave + 120 * Math.exp(-t * 28)) / SR
    buf[j] += Math.sin(2 * Math.PI * fase) * Math.exp(-t * 9) * vol
  }
}
function caja(buf, ini, r, vol = 0.45, cola = 22) {
  const i0 = Math.floor(ini * SR)
  for (let i = 0; i < 0.22 * SR; i++) {
    const j = i0 + i; if (j >= buf.length) break
    const t = i / SR
    buf[j] += ((r() * 2 - 1) * 0.7 * Math.exp(-t * cola) + Math.sin(2 * Math.PI * 190 * t) * 0.5 * Math.exp(-t * 28)) * vol
  }
}
function hat(buf, ini, r, vol = 0.12, abierto = false) {
  const i0 = Math.floor(ini * SR); let prev = 0
  for (let i = 0; i < (abierto ? 0.18 : 0.06) * SR; i++) {
    const j = i0 + i; if (j >= buf.length) break
    const t = i / SR; const n = r() * 2 - 1
    buf[j] += (n - prev) * 0.6 * Math.exp(-t * (abierto ? 18 : 70)) * vol; prev = n
  }
}

/** Eco / reverberación simple con dos retardos. */
function eco(buf, tiempos, fb, mezcla) {
  const salida = new Float32Array(buf.length)
  for (const seg of tiempos) {
    const d = Math.floor(seg * SR); const humedo = new Float32Array(buf.length)
    for (let i = 0; i < buf.length; i++) humedo[i] = buf[i] + (i >= d ? humedo[i - d] * fb : 0)
    for (let i = 0; i < buf.length; i++) salida[i] += humedo[i] / tiempos.length
  }
  for (let i = 0; i < buf.length; i++) buf[i] = buf[i] * (1 - mezcla) + salida[i] * mezcla
}

const pick = (r, lista) => lista[Math.floor(r() * lista.length)]
const PENTA = { C: [60, 62, 64, 67, 69], A: [57, 60, 62, 64, 67], D: [62, 65, 67, 69, 72] }
const escala = (base, oct = 0) => base.map(n => n + oct * 12)

/**
 * Estilos. Cada uno devuelve cómo suena cada "paso" (semicorchea) de la pista.
 * `acordes`: lista de acordes (notas MIDI), uno por compás.
 */
export const ESTILOS_MUSICA = {
  lofi: {
    nombre: 'Lo-fi', emoji: '☕', bpm: 76, eco: [[0.31, 0.47], 0.35, 0.22], alias: ['lofi', 'lo-fi', 'relax', 'chill'],
    acordes: [[57, 60, 64, 67], [62, 65, 69, 72], [55, 59, 62, 65], [60, 64, 67, 71]], raices: [45, 50, 43, 48],
    paso({ buf, t, s, a, raiz, r, nota: n, bombo: b, caja: c, hat: h }) {
      if (s === 0) a.forEach((x, k) => n(buf, t + k * 0.012, 1.4, mid(x), { tipo: 'piano', vol: 0.14 }))
      if (s === 10) a.slice(1).forEach((x, k) => n(buf, t + k * 0.012, 0.6, mid(x), { tipo: 'piano', vol: 0.09 }))
      if (s === 0 || s === 6 || s === 10) n(buf, t, 0.5, mid(raiz), { tipo: 'tri', vol: 0.3, ataque: 0.02 })
      if (s === 0 || s === 10) b(buf, t, 0.7)
      if (s === 4 || s === 12) c(buf, t, r, 0.3, 26)
      if (s % 2 === 0) h(buf, t + (s % 4 === 2 ? 0.012 : 0), r, 0.05 + r() * 0.05)
      if (s % 2 === 0 && r() < 0.32) n(buf, t, 0.35, mid(pick(r, escala(PENTA.A, 1))), { tipo: 'piano', vol: 0.12 })
      if (r() < 0.05) buf[Math.floor(t * SR)] += 0.3 // crepitar de vinilo
    }
  },
  kawaii: {
    nombre: 'Kawaii', emoji: '🌸', bpm: 132, eco: [[0.17, 0.29], 0.3, 0.25], alias: ['kawaii', 'anime', 'tierno', 'cute'],
    acordes: [[60, 64, 67, 72], [55, 59, 62, 67], [57, 60, 64, 69], [53, 57, 60, 65]], raices: [48, 43, 45, 41],
    paso({ buf, t, s, a, raiz, r, nota: n, bombo: b, caja: c, hat: h }) {
      n(buf, t, 0.2, mid(a[s % 4] + 12), { tipo: 'campana', vol: 0.12 }) // arpegio tipo caja de música
      if (s % 4 === 0) n(buf, t, 0.3, mid(raiz), { tipo: 'tri', vol: 0.3 })
      if (s % 4 === 0) b(buf, t, 0.55, 50)
      if (s === 4 || s === 12) c(buf, t, r, 0.25, 30)
      if (s % 2 === 1) h(buf, t, r, 0.07)
      if (s % 2 === 0 && r() < 0.45) n(buf, t, 0.22, mid(pick(r, escala(PENTA.C, 1))), { tipo: 'campana', vol: 0.2 })
    }
  },
  retro: {
    nombre: '8 bits', emoji: '🕹️', bpm: 150, eco: [[0.12], 0.25, 0.12], alias: ['retro', '8bit', '8bits', 'juego', 'chiptune'],
    acordes: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], raices: [45, 41, 36, 43],
    paso({ buf, t, s, a, raiz, r, nota: n, bombo: b, caja: c, hat: h }) {
      n(buf, t, 0.08, mid(a[s % 3] + 12), { tipo: 'pulso', vol: 0.1, relajo: 0.03 })
      if (s % 2 === 0) n(buf, t, 0.12, mid(raiz + (s % 4 === 2 ? 12 : 0)), { tipo: 'tri', vol: 0.28, relajo: 0.03 })
      if (s % 8 === 0) b(buf, t, 0.45, 55)
      if (s === 4 || s === 12) c(buf, t, r, 0.22, 40)
      if (s % 2 === 0) h(buf, t, r, 0.05)
      if (s % 2 === 0 && r() < 0.5) n(buf, t, 0.18, mid(pick(r, escala(PENTA.A, 1))), { tipo: 'cuad', vol: 0.1, vibrato: 0.006, relajo: 0.04 })
    }
  },
  epico: {
    nombre: 'Épico', emoji: '⚔️', bpm: 92, eco: [[0.37, 0.53], 0.5, 0.35], alias: ['epico', 'épico', 'heroe', 'batalla', 'cine'],
    acordes: [[50, 57, 62, 65], [46, 53, 58, 62], [53, 57, 60, 65], [48, 55, 60, 64]], raices: [38, 34, 41, 36],
    paso({ buf, t, s, a, raiz, r, nota: n, bombo: b, caja: c, hat: h, bar }) {
      if (s === 0) a.forEach(x => n(buf, t, 2.4, mid(x), { tipo: 'sierra', vol: 0.05, ataque: 0.5, relajo: 0.8 }))
      if (s === 0) n(buf, t, 2.4, mid(raiz), { tipo: 'tri', vol: 0.34, ataque: 0.05, relajo: 0.5 })
      if (s % 4 === 0) b(buf, t, bar % 2 ? 1 : 0.85, 38)
      if (s === 8 || s === 12) c(buf, t, r, 0.38, 14)
      if (s % 2 === 0 && bar > 0) h(buf, t, r, 0.05)
      if (s === 0 || s === 8) n(buf, t, 1.1, mid(pick(r, escala(PENTA.D, 1))), { tipo: 'sierra', vol: 0.08, ataque: 0.15, relajo: 0.5, vibrato: 0.004 })
    }
  },
  fiesta: {
    nombre: 'Fiesta', emoji: '🪩', bpm: 100, eco: [[0.3], 0.25, 0.12], alias: ['fiesta', 'baile', 'reggaeton', 'dance', 'party'],
    acordes: [[57, 60, 64], [55, 59, 62], [53, 57, 60], [55, 59, 62]], raices: [33, 31, 29, 31],
    paso({ buf, t, s, a, raiz, r, nota: n, bombo: b, caja: c, hat: h }) {
      if (s % 4 === 0) b(buf, t, 0.8, 48)
      if (s === 3 || s === 6 || s === 11 || s === 14) c(buf, t, r, 0.32, 24) // ritmo dembow
      if (s % 2 === 0) h(buf, t, r, 0.07, s % 8 === 6)
      if (s === 0 || s === 3 || s === 6 || s === 8 || s === 11 || s === 14) n(buf, t, 0.18, mid(raiz + 12), { tipo: 'sin', vol: 0.32, relajo: 0.05 })
      if (s === 0 || s === 6 || s === 10) a.forEach(x => n(buf, t, 0.16, mid(x + 12), { tipo: 'cuad', vol: 0.045, relajo: 0.04 }))
      if (s % 2 === 0 && r() < 0.3) n(buf, t, 0.15, mid(pick(r, escala(PENTA.A, 1))), { tipo: 'pulso', vol: 0.08, relajo: 0.04 })
    }
  },
  misterio: {
    nombre: 'Misterio', emoji: '🌙', bpm: 60, eco: [[0.43, 0.67], 0.55, 0.45], alias: ['misterio', 'suspenso', 'ambiente', 'noche', 'terror'],
    acordes: [[45, 52, 57, 60], [44, 51, 56, 59], [45, 52, 57, 60], [41, 48, 53, 57]], raices: [33, 32, 33, 29],
    paso({ buf, t, s, a, raiz, r, nota: n, bombo: b }) {
      if (s === 0) a.forEach(x => n(buf, t, 3.2, mid(x), { tipo: 'sin', vol: 0.1, ataque: 1.2, relajo: 1.2 }))
      if (s === 0) n(buf, t, 3.4, mid(raiz), { tipo: 'sin', vol: 0.3, ataque: 0.8, relajo: 1 })
      if (s === 0 || s === 8) b(buf, t, 0.22, 40) // latido
      if (s === 2 || s === 10) b(buf, t, 0.14, 40)
      if (s % 4 === 0 && r() < 0.4) n(buf, t, 0.3, mid(pick(r, escala(PENTA.A, 2))), { tipo: 'campana', vol: 0.16 })
    }
  }
}

export const NOMBRES_MUSICA = Object.keys(ESTILOS_MUSICA)

/** Nombre del estilo a partir de lo que escribió la persona (acepta alias); null si no es un estilo. */
export function estiloDe(texto) {
  const t = String(texto || '').toLowerCase()
  return NOMBRES_MUSICA.find(k => k === t || ESTILOS_MUSICA[k].alias.includes(t)) || null
}

/**
 * Compone la pista. `tempo` multiplica el ritmo (0.8 lento · 1.25 rápido).
 * Devuelve { wav, bpm, estilo, segundos }.
 */
export function componerMusica({ estilo = 'lofi', segundos = 12, semilla = 1, tempo = 1 } = {}) {
  const e = ESTILOS_MUSICA[estilo] || ESTILOS_MUSICA.lofi
  const total = Math.max(2, Math.min(60, segundos))
  const bpm = e.bpm * tempo
  const paso = 60 / bpm / 4
  const buf = new Float32Array(Math.floor(total * SR))
  const r = azarDe(semilla)
  const pasos = Math.ceil(total / paso)
  for (let k = 0; k < pasos; k++) {
    const bar = Math.floor(k / 16); const s = k % 16
    const i = bar % e.acordes.length
    e.paso({ buf, t: k * paso, s, bar, a: e.acordes[i], raiz: e.raices[i], r, nota, bombo, caja, hat })
  }
  eco(buf, e.eco[0], e.eco[1], e.eco[2])
  // Saturación suave, normalización y entrada/salida suaves.
  let pico = 0
  for (let i = 0; i < buf.length; i++) { buf[i] = Math.tanh(buf[i] * 1.4); pico = Math.max(pico, Math.abs(buf[i])) }
  const ganancia = pico > 0 ? 0.9 / pico : 1
  const entrada = Math.floor(0.03 * SR); const salida = Math.floor(0.25 * SR)
  for (let i = 0; i < buf.length; i++) {
    let g = ganancia
    if (i < entrada) g *= i / entrada
    if (i > buf.length - salida) g *= (buf.length - i) / salida
    buf[i] *= g
  }
  return { wav: aWav(buf), bpm, estilo, segundos: total }
}

function aWav(muestras) {
  const datos = Buffer.alloc(muestras.length * 2)
  for (let i = 0; i < muestras.length; i++) datos.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(muestras[i] * 32767))), i * 2)
  const cab = Buffer.alloc(44)
  cab.write('RIFF', 0); cab.writeUInt32LE(36 + datos.length, 4); cab.write('WAVEfmt ', 8)
  cab.writeUInt32LE(16, 16); cab.writeUInt16LE(1, 20); cab.writeUInt16LE(1, 22)
  cab.writeUInt32LE(SR, 24); cab.writeUInt32LE(SR * 2, 28); cab.writeUInt16LE(2, 32); cab.writeUInt16LE(16, 34)
  cab.write('data', 36); cab.writeUInt32LE(datos.length, 40)
  return Buffer.concat([cab, datos])
}

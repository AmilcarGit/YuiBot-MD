// Código Oficial de YuiBot-MD.by AmilcarGit
// Tarjetas de personajes dibujadas aquí con ffmpeg (sin descargar imágenes de nadie): marco por rareza, estrellas y nombre.
import { execFile } from 'child_process'
import fs from 'fs'
import os from 'os'
import path from 'path'

const FUENTES = ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/TTF/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf']
const COLORES = { Común: '9aa3ad', Rara: '3b82f6', Épica: 'a855f7', Legendaria: 'fbbf24' }
const FONDOS = { Común: '1c1f24', Rara: '0f1b33', Épica: '1f1233', Legendaria: '2e2108' }
const ESTRELLAS = { Común: 1, Rara: 2, Épica: 3, Legendaria: 5 }
export const BASE = { ancho: 300, alto: 440 }

const esc = r => r.replace(/\\/g, '/').replace(/:/g, '\\:')

/** Parte un nombre en líneas de hasta `max` letras (máximo 3 líneas). */
export function partirNombre(nombre, max = 13) {
  const lineas = ['']
  for (const palabra of String(nombre).replace(/,/g, '').split(/\s+/).filter(Boolean)) {
    const ultima = lineas.length - 1
    if (!lineas[ultima]) lineas[ultima] = palabra
    else if ((lineas[ultima] + ' ' + palabra).length <= max) lineas[ultima] += ' ' + palabra
    else lineas.push(palabra)
  }
  return lineas.slice(0, 3)
}

/**
 * Arma el filtro de ffmpeg para una hoja de tarjetas. Cada tarjeta: { nombre, rareza, nuevo?, cantidad?, oculto? }.
 * Devuelve { filtro, archivosTexto: [{ruta, texto}], ancho, alto } (los textos van a archivos para no escapar comas ni tildes).
 */
export function grafoHoja(tarjetas, { columnas = 5, escala = 1, fuente, carpeta }) {
  const w = Math.round(BASE.ancho * escala), h = Math.round(BASE.alto * escala)
  const filas = Math.ceil(tarjetas.length / columnas)
  const cols = Math.min(columnas, tarjetas.length)
  const archivos = []
  let n = 0
  const texto = t => { const ruta = path.join(carpeta, `t${n++}.txt`); archivos.push({ ruta, texto: String(t) }); return ruta }
  const px = v => Math.round(v * escala)
  const partes = []
  // Texto centrado en la columna `cx` (por defecto, el centro de la tarjeta).
  const dt = (t, { tam, color = 'white', cx = w / 2, izq = null, y }, ox, oy) =>
    `drawtext=fontfile='${esc(fuente)}':textfile='${esc(texto(t))}':fontsize=${px(tam)}:fontcolor=${color}:x=${izq === null ? `${ox + Math.round(cx)}-text_w/2` : ox + px(izq)}:y=${oy}+${px(y)}`

  tarjetas.forEach((c, i) => {
    const ox = (i % cols) * w, oy = Math.floor(i / cols) * h
    const color = c.oculto ? '4b5563' : COLORES[c.rareza] || COLORES.Común
    const fondo = c.oculto ? '14161a' : FONDOS[c.rareza] || FONDOS.Común
    const m = px(10)
    partes.push(`drawbox=x=${ox + m}:y=${oy + m}:w=${w - 2 * m}:h=${h - 2 * m}:color=0x${color}:t=fill`)
    partes.push(`drawbox=x=${ox + m + px(7)}:y=${oy + m + px(7)}:w=${w - 2 * m - px(14)}:h=${h - 2 * m - px(14)}:color=0x${fondo}:t=fill`)
    // Cuadro del "retrato": letra inicial grande sobre un panel con el color de la rareza.
    const rx = ox + px(34), ry = oy + px(70), rw = w - px(68), rh = px(220)
    partes.push(`drawbox=x=${rx}:y=${ry}:w=${rw}:h=${rh}:color=0x${color}@0.22:t=fill`)
    partes.push(`drawbox=x=${rx}:y=${ry}:w=${rw}:h=${rh}:color=0x${color}:t=${Math.max(2, px(3))}`)
    const inicial = c.oculto ? '?' : String(c.nombre).trim()[0]?.toUpperCase() || '?'
    partes.push(dt(inicial, { tam: 150, color: `0x${color}`, y: 100 }, ox, oy))
    if (c.oculto) return
    partes.push(dt('★'.repeat(ESTRELLAS[c.rareza] || 1), { tam: 28, color: `0x${color}`, izq: 26, y: 26 }, ox, oy))
    partes.push(dt(c.rareza.toUpperCase(), { tam: 17, color: `0x${color}`, y: 304 }, ox, oy))
    partirNombre(c.nombre).forEach((linea, k) => partes.push(dt(linea, { tam: 27, y: 332 + k * 32 }, ox, oy)))
    const etiqueta = c.nuevo ? 'NUEVO' : c.cantidad > 1 ? `x${c.cantidad}` : ''
    if (etiqueta) {
      partes.push(`drawbox=x=${ox + w - px(112)}:y=${oy + px(22)}:w=${px(92)}:h=${px(30)}:color=0x${c.nuevo ? 'ef4444' : '374151'}:t=fill`)
      partes.push(dt(etiqueta, { tam: 20, cx: w - px(66), y: 26 }, ox, oy))
    }
  })
  return { filtro: ['format=rgba', ...partes].join(','), archivosTexto: archivos, ancho: w * cols, alto: h * filas }
}

let ffmpegListo
const hayFfmpeg = () => (ffmpegListo ??= new Promise(r => execFile('ffmpeg', ['-version'], { timeout: 8000 }, e => r(!e))))

/** Dibuja una hoja de tarjetas y devuelve el PNG como Buffer; null si no hay ffmpeg o fuente. */
export async function hojaDeTarjetas(tarjetas, { columnas = 5, escala = 1 } = {}) {
  const fuente = FUENTES.find(f => fs.existsSync(f))
  if (!tarjetas.length || !fuente || !(await hayFfmpeg())) return null
  const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'yui-tarjeta-'))
  try {
    const g = grafoHoja(tarjetas, { columnas, escala, fuente, carpeta })
    for (const a of g.archivosTexto) fs.writeFileSync(a.ruta, a.texto)
    const salida = path.join(carpeta, 'hoja.png')
    await new Promise((resolve, reject) => execFile('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-threads', '1', '-f', 'lavfi', '-i', `color=c=0x0b0a10:s=${g.ancho}x${g.alto}`, '-vf', g.filtro, '-frames:v', '1', salida], { timeout: 30000 }, (e, so, se) => e ? reject(new Error(String(se).split('\n').filter(Boolean).pop() || e.message)) : resolve()))
    return fs.readFileSync(salida)
  } finally { fs.rmSync(carpeta, { recursive: true, force: true }) }
}

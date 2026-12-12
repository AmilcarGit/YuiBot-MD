// Código Oficial de YuiBot-MD.by AmilcarGit
// Conversión de imágenes, videos y audios a stickers de WhatsApp con ffmpeg (WebP 512×512 + metadatos EXIF).
import { execFile } from 'child_process'
import { memoria as memoriaDisponible } from './sistema.js'
import crypto from 'crypto'
import fs from 'fs'
import os from 'os'
import path from 'path'
import { esChaty } from './libreria.js'

const LADO = 512
const maxFijo = () => (esChaty() ? 120 * 1024 : 300 * 1024) // Chaty admite hasta ~135 KB por imagen
const maxAnimado = () => (esChaty() ? 120 * 1024 : 950 * 1024)
export const SEG_MAX = 8
export const SEG_HD = 20 // el modo HD prioriza nitidez: dura menos para que quepa con más calidad
export const SEG_SONIDO = 30 // duración máxima del sticker con sonido; si no cabe en el peso de WhatsApp se baja calidad y detalle antes de acortarlo

/** Última línea útil de lo que dijo ffmpeg (en vez del comando completo, que no le sirve a nadie). */
const motivoFfmpeg = stderr => {
  const t = String(stderr || '')
  if (/image data not found|Invalid data found/i.test(t)) return 'No pude leer ese archivo (¿es un sticker animado o un archivo dañado?).'
  const ls = t.split('\n').map(x => x.trim()).filter(x => x && !/^\[.*\]\s*$/.test(x)).slice(-2)
  return ls.length ? `ffmpeg: ${ls.join(' › ').slice(0, 200)}` : ''
}

const ejecutar = (cmd, args, timeout = 90000) => new Promise((resolver, rechazar) => {
  if (cmd === 'ffmpeg' && args[0] === '-y') args = ['-y', '-threads', '2', '-filter_threads', '1', ...args.slice(1)]
  execFile(cmd, args, { timeout, maxBuffer: 1 << 22 }, (error, stdout, stderr) => (error ? rechazar(Object.assign(error, { stderr, message: motivoFfmpeg(stderr) || (error.signal ? `ffmpeg se detuvo (${error.signal}${error.killed ? ', tiempo o memoria agotados' : ''})` : `ffmpeg falló (código ${error.code})`) })) : resolver(stdout)))
})

let ffmpegOk
export async function hayFfmpeg() {
  ffmpegOk ??= await ejecutar('ffmpeg', ['-version'], 8000).then(() => true, () => false)
  return ffmpegOk
}

async function conTemporal(fn) {
  const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'yui-st-'))
  try { return await fn(carpeta) } finally { fs.rmSync(carpeta, { recursive: true, force: true }) }
}

/** Ajuste a 512×512: "completo" deja bordes transparentes; "recorte" llena el cuadro. */
export const ajuste = modo => (modo === 'recorte'
  ? `scale=${LADO}:${LADO}:force_original_aspect_ratio=increase:flags=lanczos,crop=${LADO}:${LADO}`
  : `scale=${LADO}:${LADO}:force_original_aspect_ratio=decrease:flags=lanczos,pad=${LADO}:${LADO}:(ow-iw)/2:(oh-ih)/2:color=0x00000000`)

const FUENTES = ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf', '/usr/share/fonts/TTF/DejaVuSans-Bold.ttf', '/System/Library/Fonts/Supplemental/Arial Bold.ttf']
const fuenteTexto = () => FUENTES.find(f => fs.existsSync(f)) || ''

/** Parte el texto en líneas cortas (cabe mejor en un sticker cuadrado). */
export function partirTexto(texto, ancho = 16) {
  const lineas = []
  let actual = ''
  for (const palabra of String(texto).replace(/\s+/g, ' ').trim().split(' ')) {
    if (actual && (actual + ' ' + palabra).length > ancho) { lineas.push(actual); actual = palabra } else actual = actual ? `${actual} ${palabra}` : palabra
  }
  if (actual) lineas.push(actual)
  return lineas.slice(0, 4)
}

/** Filtro drawtext con el texto abajo, blanco con borde negro. El texto va en un archivo para no tener que escapar nada. */
function filtroTexto(dir, texto) {
  const lineas = partirTexto(texto)
  if (!lineas.length) return ''
  const archivo = path.join(dir, 'texto.txt')
  fs.writeFileSync(archivo, lineas.join('\n'))
  const tam = lineas.length <= 1 ? 56 : lineas.length === 2 ? 48 : 40
  const fuente = fuenteTexto()
  const esc = r => r.replace(/\\/g, '/').replace(/:/g, '\\:')
  return `drawtext=${fuente ? `fontfile='${esc(fuente)}':` : ''}textfile='${esc(archivo)}':fontcolor=white:borderw=4:bordercolor=black:fontsize=${tam}:line_spacing=6:x=(w-text_w)/2:y=h-text_h-28`
}

/** Quién pidió el sticker: su nombre registrado, si no su nombre de WhatsApp y, si tampoco, su número. */
/** Nombre de paquete y autor que la persona fijó con .paquete (vacío si no fijó nada). */
export const paqueteDe = ctx => ({ pack: String(ctx?.usuario?.paquete?.pack || ''), autor: String(ctx?.usuario?.paquete?.autor || '') })

export function solicitanteDe(ctx, m) {
  const nombre = String(ctx?.usuario?.nombre || '').trim() || String(m?.pushName || '').trim()
  if (nombre) return nombre.slice(0, 30)
  const n = String(ctx?.numero || '').replace(/\D/g, '')
  return n ? `+${n}` : 'Usuario'
}

// Escaleras de calidad (fps, calidad WebP): se prueba de la mejor a la peor hasta que el sticker quepa.
// (fps, calidad, lado): cuando bajar calidad no basta, se baja el detalle (lado) en vez de recortar el sticker: el lienzo sigue siendo 512×512.
const ESCALERA = [[20, 70, 512], [15, 65, 512], [15, 55, 512], [12, 48, 512], [10, 42, 512], [10, 40, 448], [8, 36, 384], [8, 30, 384], [6, 28, 320], [6, 22, 320], [5, 16, 320], [4, 10, 288]]
const ESCALERA_HD = [[24, 92, 512], [20, 84, 512], [20, 74, 512], [15, 68, 512], [15, 58, 512], [12, 50, 512], [10, 44, 512], [10, 40, 448], [8, 34, 384], [6, 28, 320], [5, 18, 320], [4, 10, 288]]
const LIMITE_MS = 110000

// Cuántos stickers animados se preparan a la vez: más que los núcleos del servidor solo hace que todos tarden más.
// También se limita por memoria (cada ffmpeg usa unos 600 MB): en un contenedor de 1 GB, uno solo a la vez.
const CUPOS = Math.max(1, Math.min(3, Number(process.env.STICKERS_SIMULTANEOS) || Math.min(os.cpus().length, Math.floor(memoriaDisponible().total / (600 * 1048576)))))
let activos = 0
const espera = []
const conCupo = async tarea => {
  if (activos >= CUPOS) await new Promise(r => espera.push(r))
  activos++
  try { return await tarea() } finally { activos--; espera.shift()?.() }
}

/**
 * Imagen fija o animación (video/GIF) → WebP.
 * Fijas: baja la calidad hasta que pese lo que WhatsApp admite.
 * Animadas: prueba de mejor a peor calidad y, si ni así cabe, ACORTA el sticker en vez de fallar.
 * `calidad: 'hd'` busca la máxima nitidez (más fps y calidad); `info.segundos` devuelve la duración final usada.
 */
export function aWebp(buffer, opciones = {}) { return opciones.animado ? conCupo(() => convertirAWebp(buffer, opciones)) : convertirAWebp(buffer, opciones) }

async function convertirAWebp(buffer, { animado = false, modo = 'completo', segundos = SEG_MAX, filtro = null, entrada = null, calidad = 'normal', info = null, desde = 0, velocidad = 1, rebote = false, texto = '', bucle = false } = {}) {
  return conTemporal(async dir => {
    const origen = path.join(dir, 'entrada')
    fs.writeFileSync(origen, buffer)
    const salida = path.join(dir, 'salida.webp')
    const maximo = animado ? maxAnimado() : maxFijo()
    const escalera = calidad === 'hd' ? ESCALERA_HD : ESCALERA
    const inicio = Date.now()
    const dt = filtroTexto(dir, texto)
    const velo = velocidad > 0 && velocidad !== 1 ? `setpts=PTS/${velocidad},` : ''
    const intentar = async (largo, fps, q, lado = LADO) => {
      // Menos detalle: se reduce y se vuelve a ampliar a 512×512 (pesa mucho menos y el sticker conserva su tamaño).
      const suave = lado < LADO ? `scale=${lado}:${lado}:flags=area,scale=${LADO}:${LADO}:flags=bicubic` : ''
      // Con rebote la animación es ida + vuelta: se lee solo la mitad de lo que dura el resultado.
      const fuente = rebote && !filtro ? ['-t', String(Math.round((largo / 2) * velocidad * 100) / 100)] : []
      const base = ['-y', '-hide_banner', '-loglevel', 'error', ...(entrada || [...(bucle ? ['-loop', '1'] : []), ...(desde > 0 ? ['-ss', String(desde)] : []), ...fuente, '-i', origen])]
      const cadena = `${velo}${animado ? `fps=${fps},` : ''}${ajuste(modo)},${suave ? `${suave},` : ''}${dt ? `${dt},` : ''}format=rgba`
      const conRebote = `[0:v]${cadena},split[a][b];[b]reverse[r];[a][r]concat=n=2:v=1:a=0`
      const args = filtro
        ? [...base, '-filter_complex', `${filtro}${suave ? `,${suave}` : ''}${dt ? `,${dt}` : ''}`.replaceAll('{fps}', String(fps)), '-t', String(largo), '-an', '-c:v', 'libwebp', '-loop', '0', '-q:v', String(q), '-compression_level', '4', salida]
        : animado && rebote
          ? [...base, '-filter_complex', conRebote, '-an', '-c:v', 'libwebp', '-loop', '0', '-q:v', String(q), '-compression_level', '4', '-preset', 'default', salida]
          : animado
            ? [...base, '-t', String(largo), '-vf', cadena, '-an', '-c:v', 'libwebp', '-loop', '0', '-q:v', String(q), '-compression_level', '4', '-preset', 'default', salida]
            : [...base, '-frames:v', '1', '-vf', cadena, '-an', '-c:v', 'libwebp', '-q:v', String(q), '-compression_level', '6', '-preset', 'picture', salida]
      await ejecutar('ffmpeg', args)
      return fs.readFileSync(salida)
    }
    if (!animado) {
      for (const q of [75, 55, 35, 20]) { const d = await intentar(segundos, 0, q); if (d.length <= maximo) return d }
      throw new Error('El sticker quedó demasiado pesado. Prueba con algo más corto o más simple.')
    }
    // 1) Se mide con un trozo de 2 s cuánto pesaría cada nivel de calidad y se elige el mejor que quepa.
    //    Si ni el más bajo cabe, se calcula cuánto hay que acortar. 2) Se codifica de verdad y se comprueba el peso real.
    const muestra = Math.min(2, segundos)
    const estimar = async (fps, q, lado) => ((await intentar(muestra, fps, q, lado)).length * segundos) / muestra
    // Búsqueda binaria sobre la escalera (el peso baja nivel a nivel): 1–5 pruebas en vez de hasta 12.
    const cache = new Map()
    const pesoDe = async i => { if (!cache.has(i)) cache.set(i, await estimar(...escalera[i])); return cache.get(i) }
    const cabe = async i => (await pesoDe(i)) <= maximo * 0.92
    const ultimo = escalera.length - 1
    let nivel = ultimo
    let largo = segundos
    if (await cabe(0)) nivel = 0
    else if (!(await cabe(ultimo))) largo = Math.max(2, Math.floor(((segundos * maximo * 0.88) / (await pesoDe(ultimo))) * 10) / 10)
    else {
      let bajo = 1; let alto = ultimo // alto siempre cabe
      while (bajo < alto) {
        const medio = Math.floor((bajo + alto) / 2)
        if (await cabe(medio)) alto = medio; else bajo = medio + 1
      }
      nivel = alto
    }
    for (let ronda = 0; ronda < 6; ronda++) {
      if (Date.now() - inicio > LIMITE_MS) throw new Error('El sticker tardó demasiado en prepararse. Prueba con un video más corto.')
      const d = await intentar(largo, ...escalera[nivel])
      if (d.length <= maximo) { if (info) info.segundos = largo; return d }
      // Pesó más de lo calculado: primero se acorta lo que falta; si ya es muy corto, se baja de nivel.
      const acortado = Math.floor(largo * (maximo / d.length) * 0.9 * 10) / 10
      if (acortado >= 2) largo = acortado
      else if (nivel < escalera.length - 1) nivel++
      else break
    }
    throw new Error('El sticker quedó demasiado pesado incluso acortándolo. Prueba con algo más simple.')
  })
}

/** Audio (o el audio de un video) → Opus en OGG, listo para el sticker con sonido. */
export async function aOpus(buffer, segundos = SEG_MAX, kbps = 48, { desde = 0, velocidad = 1, rebote = false, volumen = true, fundido = 0, ajustar = false } = {}) {
  return conTemporal(async dir => {
    const origen = path.join(dir, 'entrada'); const salida = path.join(dir, 'audio.ogg')
    fs.writeFileSync(origen, buffer)
    const filtros = []
    // atempo solo admite 0.5–2 por etapa.
    let v = velocidad
    while (v > 2) { filtros.push('atempo=2'); v /= 2 }
    while (v < 0.5) { filtros.push('atempo=0.5'); v /= 0.5 }
    if (v !== 1) filtros.push(`atempo=${v}`)
    // Volumen al máximo sin que se distorsione: se normaliza a un nivel muy alto y un limitador corta los picos.
    if (volumen) filtros.push('loudnorm=I=-9:TP=-1:LRA=7', 'alimiter=limit=0.96')
    // Entrada y salida suaves (sin chasquidos al repetirse el sticker) y, con `ajustar`, silencio al final para durar justo lo que el sticker.
    if (fundido > 0) filtros.push('afade=t=in:d=0.02', `afade=t=out:st=${Math.max(0, Math.round((segundos - fundido) * 100) / 100)}:d=${fundido}`)
    if (ajustar) filtros.push('apad')
    const cadena = filtros.join(',')
    const fuente = rebote ? ['-t', String(Math.round((segundos / 2) * velocidad * 100) / 100)] : []
    const entradaArgs = [...(desde > 0 ? ['-ss', String(desde)] : []), ...fuente, '-i', origen]
    const filtroArgs = rebote
      ? ['-filter_complex', `[0:a]${cadena ? `${cadena},` : ''}asplit[a][b];[b]areverse[r];[a][r]concat=n=2:v=0:a=1[o]`, '-map', '[o]']
      : cadena ? ['-af', cadena] : []
    try {
      await ejecutar('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', ...entradaArgs, '-vn', ...filtroArgs, '-t', String(segundos), '-ar', '48000', '-ac', '1',
        '-c:a', 'libopus', '-b:a', `${kbps}k`, '-vbr', 'on', '-compression_level', '10', '-frame_duration', '20', '-avoid_negative_ts', 'make_zero', salida])
    } catch (error) {
      if (/does not contain any stream|matches no streams|Stream map|no audio/i.test(`${error.stderr} ${error.message}`)) throw new Error('No encontré audio en ese archivo.')
      throw error
    }
    const datos = fs.readFileSync(salida)
    if (!datos.length) throw new Error('No encontré audio en ese archivo.')
    return datos
  })
}

/** Dura el archivo (segundos) según ffprobe; null si no se sabe. */
export async function duracion(buffer) {
  return conTemporal(async dir => {
    const origen = path.join(dir, 'entrada'); fs.writeFileSync(origen, buffer)
    const salida = await ejecutar('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', origen], 15000).catch(() => '')
    const n = Number(String(salida).trim())
    return Number.isFinite(n) && n > 0 ? n : null
  })
}

// Paletas para los stickers de audio: fondo oscuro + dos colores del dibujo.
export const PALETAS = [
  { nombre: 'chicle', fondo: '0x2a1030', a: '0xff69b4', b: '0xc9a4ff' },
  { nombre: 'hielo', fondo: '0x061a2b', a: '0x00e5ff', b: '0x7c4dff' },
  { nombre: 'fuego', fondo: '0x2b1206', a: '0xffb300', b: '0xff5252' },
  { nombre: 'bosque', fondo: '0x0b2210', a: '0x7dffb0', b: '0x00bfa5' },
  { nombre: 'rubí', fondo: '0x2b0612', a: '0xff5252', b: '0xff8ab3' },
  { nombre: 'oro', fondo: '0x1f1a06', a: '0xffe082', b: '0xffffff' },
  { nombre: 'mar', fondo: '0x06222b', a: '0x64ffda', b: '0x40c4ff' },
  { nombre: 'neón', fondo: '0x1a0b2e', a: '0xe040fb', b: '0x7c4dff' }
]
export const ESTILOS_AUDIO = ['onda', 'barras', 'espejo', 'relleno']

/** Elige el dibujo y la paleta según cómo suena el audio (graves/agudos, ruido) y un número propio de cada audio. */
export function elegirEstilo({ centroide = 1000, planicie = 0 } = {}, azar = 0) {
  const grupo = centroide < 500 || planicie > 0.05 ? ['barras', 'espejo'] // graves, música o ruido: ecualizador
    : centroide < 1800 ? ['onda', 'relleno', 'espejo'] // voz y sonidos medios
      : ['relleno', 'onda', 'espejo'] // agudos
  return { estilo: grupo[azar % grupo.length], paleta: PALETAS[(azar >>> 3) % PALETAS.length] }
}

/** Mide el audio: brillo (centroide en Hz) y cuánto se parece a ruido (planicie). Si algo falla devuelve valores neutros. */
export async function analizarAudio(buffer, desde = 0) {
  try {
    return await conTemporal(async dir => {
      const origen = path.join(dir, 'entrada'); const meta = path.join(dir, 'meta.txt')
      fs.writeFileSync(origen, buffer)
      await ejecutar('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', ...(desde > 0 ? ['-ss', String(desde)] : []), '-t', '30', '-i', origen, '-vn', '-af', `aspectralstats=measure=centroid+flatness,ametadata=mode=print:file=${meta.replace(/\\/g, '/')}`, '-f', 'null', '-'])
      const valores = { centroid: [], flatness: [] }
      for (const l of fs.readFileSync(meta, 'utf8').split('\n')) {
        const m = /aspectralstats\.\d+\.(centroid|flatness)=([-\d.e]+)/.exec(l)
        if (m && Number.isFinite(Number(m[2]))) valores[m[1]].push(Number(m[2]))
      }
      const media = v => (v.length ? v.reduce((x, y) => x + y, 0) / v.length : undefined)
      return { centroide: media(valores.centroid), planicie: media(valores.flatness) }
    })
  } catch { return {} }
}

/** Grafo de filtros del dibujo ({fps} se completa al codificar). Devuelve el vídeo final ya sobre el fondo. */
export function grafoAudio(estilo, paleta, previo = '') {
  const colores = `${paleta.a}|${paleta.b}`
  const dibujo = {
    onda: `showwaves=s=512x512:mode=cline:rate={fps}:colors=${colores}`,
    relleno: `showwaves=s=512x512:mode=line:n=2:rate={fps}:draw=full:colors=${colores}`,
    barras: `showfreqs=s=512x512:mode=bar:fscale=log:ascale=log:win_size=2048:averaging=4:colors=${colores},fps={fps}`,
    espejo: ''
  }[estilo] ?? ''
  const origen = estilo === 'espejo'
    ? `[0:a]${previo}showfreqs=s=512x512:mode=bar:fscale=log:ascale=log:win_size=2048:averaging=4:colors=${colores},fps={fps},split[e1][e2];[e2]vflip[e3];[e1][e3]blend=all_mode=lighten[w]`
    : `[0:a]${previo}${dibujo}[w]`
  // Brillo suave alrededor del dibujo (glow) y el negro se vuelve transparente para ponerlo sobre el fondo de color.
  return `${origen};[w]split[a][b];[b]gblur=sigma=8[g];[a][g]blend=all_mode=addition:all_opacity=0.6,colorkey=0x000000:0.12:0.1[k];color=c=${paleta.fondo}:s=512x512:r={fps}[bg];[bg][k]overlay=shortest=1,format=rgba`
}

/** Animación hecha a partir del audio (para los stickers con sonido que parten de un audio sin imagen): el dibujo y los colores cambian según cada audio. */
export async function ondaDeAudio(buffer, segundos = SEG_MAX, extra = {}) {
  const v = extra.velocidad > 0 ? extra.velocidad : 1
  // El dibujo sale del audio ya acelerado/frenado, para que coincida con lo que se oye.
  const previo = v !== 1 ? `atempo=${Math.min(2, Math.max(0.5, v))},` : ''
  const { velocidad, rebote, ...resto } = extra
  const rasgos = await analizarAudio(buffer, resto.desde || 0)
  const azar = crypto.createHash('md5').update(buffer).digest().readUInt32BE(0)
  const { estilo, paleta } = elegirEstilo(rasgos, azar)
  if (resto.info) { resto.info.estilo = estilo; resto.info.paleta = paleta.nombre }
  try {
    return await aWebp(buffer, { animado: true, filtro: grafoAudio(estilo, paleta, previo), segundos, ...resto })
  } catch (error) {
    // Si el dibujo completo no corre en este servidor (poca memoria o ffmpeg antiguo), se usa uno ligero: ondas sin brillo.
    if (!/ffmpeg/.test(error.message)) throw error
    console.error(`saudio: ${error.message}; se usa el dibujo ligero`)
    const ligero = `[0:a]${previo}showwaves=s=512x512:mode=cline:rate={fps}:colors=${paleta.a}|${paleta.b},colorkey=0x000000:0.12:0.1[k];color=c=${paleta.fondo}:s=512x512:r={fps}[bg];[bg][k]overlay=shortest=1,format=rgba`
    return aWebp(buffer, { animado: true, filtro: ligero, segundos, ...resto })
  }
}

// ── Metadatos (nombre del paquete y autor) dentro del WebP ───────────────────
const cortar = (t, n) => Array.from(String(t)).slice(0, n).join('')
function exif(pack, autor, emojis = ['🌸']) {
  const json = Buffer.from(JSON.stringify({
    'sticker-pack-id': crypto.randomBytes(16).toString('hex'),
    'sticker-pack-name': cortar(pack, 160),
    'sticker-pack-publisher': cortar(autor, 64),
    emojis
  }), 'utf8')
  const cabecera = Buffer.from([0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57, 0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00])
  cabecera.writeUInt32LE(json.length, 14)
  return Buffer.concat([cabecera, json])
}

const chunk = (tipo, datos) => {
  const cab = Buffer.alloc(8); cab.write(tipo, 0, 'ascii'); cab.writeUInt32LE(datos.length, 4)
  return Buffer.concat([cab, datos, datos.length % 2 ? Buffer.alloc(1) : Buffer.alloc(0)])
}

function dimensiones(webp) {
  const tipo = webp.toString('ascii', 12, 16)
  if (tipo === 'VP8X') return { ancho: webp.readUIntLE(24, 3) + 1, alto: webp.readUIntLE(27, 3) + 1 }
  if (tipo === 'VP8L') { const b = webp.readUInt32LE(21); return { ancho: (b & 0x3fff) + 1, alto: ((b >> 14) & 0x3fff) + 1 } }
  if (tipo === 'VP8 ') return { ancho: webp.readUInt16LE(26) & 0x3fff, alto: webp.readUInt16LE(28) & 0x3fff }
  throw new Error('WebP no reconocido')
}

/**
 * Sticker fijo (PNG) → animación que salta y se balancea al ritmo de la música (`bpm`): lo hace "bailar" mientras suena la pista.
 */
export function latidoDeSticker(png, segundos, bpm, extra = {}) {
  const hz = (bpm / 60 / 2).toFixed(3) // un salto cada dos tiempos: se nota sin marear
  const filtro = `color=c=black@0:s=512x512:r={fps},format=rgba[bg];`
    + `[0:v]fps={fps},scale=390:390:force_original_aspect_ratio=decrease,format=rgba,pad=450:450:(ow-iw)/2:(oh-ih)/2:color=0x00000000,`
    + `rotate=a='0.09*sin(PI*${hz}*t)':c=none:ow=450:oh=450,format=rgba[s];`
    + `[bg][s]overlay=x=(W-w)/2:y='(H-h)/2+18-36*abs(sin(PI*${hz}*t))':shortest=1,format=rgba`
  return aWebp(png, { animado: true, bucle: true, filtro, segundos, ...extra })
}

/** Agrega el nombre del paquete y el autor al sticker (así WhatsApp los muestra). */
export function conMetadatos(webp, pack, autor, emojis) {
  if (webp.toString('ascii', 0, 4) !== 'RIFF' || webp.toString('ascii', 8, 12) !== 'WEBP') throw new Error('No es un WebP')
  const trozos = []
  let pos = 12
  while (pos + 8 <= webp.length) {
    const tipo = webp.toString('ascii', pos, pos + 4); const largo = webp.readUInt32LE(pos + 4)
    const fin = pos + 8 + largo + (largo % 2)
    if (tipo !== 'EXIF') trozos.push({ tipo, datos: webp.subarray(pos + 8, pos + 8 + largo) })
    pos = fin
  }
  if (trozos[0]?.tipo !== 'VP8X') {
    const { ancho, alto } = dimensiones(webp)
    const vp8x = Buffer.alloc(10); vp8x.writeUIntLE(ancho - 1, 4, 3); vp8x.writeUIntLE(alto - 1, 7, 3)
    trozos.unshift({ tipo: 'VP8X', datos: vp8x })
  }
  trozos[0].datos = Buffer.from(trozos[0].datos); trozos[0].datos[0] |= 0x08
  const cuerpo = Buffer.concat([Buffer.from('WEBP'), ...trozos.map(t => chunk(t.tipo, t.datos)), chunk('EXIF', exif(pack, autor, emojis?.length ? emojis : undefined))])
  const cab = Buffer.alloc(8); cab.write('RIFF', 0, 'ascii'); cab.writeUInt32LE(cuerpo.length, 4)
  return Buffer.concat([cab, cuerpo])
}

/** Sticker (WebP fijo) → imagen PNG. Los stickers animados no se pueden leer con ffmpeg: se avisa con un error claro. */
export async function aPng(buffer) {
  return conTemporal(async dir => {
    const origen = path.join(dir, 'entrada.webp'); const salida = path.join(dir, 'imagen.png')
    fs.writeFileSync(origen, buffer)
    try {
      await ejecutar('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', origen, '-frames:v', '1', salida])
    } catch {
      throw new Error('Ese sticker es animado y solo sé convertir stickers fijos a imagen.')
    }
    return fs.readFileSync(salida)
  })
}

/** Audio o video → MP3 (hasta `maxSeg` segundos). */
export async function aMp3(buffer, maxSeg = 600) {
  return conTemporal(async dir => {
    const origen = path.join(dir, 'entrada'); const salida = path.join(dir, 'audio.mp3')
    fs.writeFileSync(origen, buffer)
    await ejecutar('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', origen, '-vn', '-t', String(maxSeg), '-c:a', 'libmp3lame', '-b:a', '128k', salida], 180000)
    const datos = fs.readFileSync(salida)
    if (!datos.length) throw new Error('No encontré audio en ese archivo.')
    return datos
  })
}

/** Letras en negrita cursiva (𝒀𝒖𝒊𝑩𝒐𝒕) para los títulos; lo demás queda igual. */
export const negritaCursiva = t => Array.from(String(t)).map(c => {
  const n = c.codePointAt(0)
  if (n >= 65 && n <= 90) return String.fromCodePoint(0x1d468 + n - 65)
  if (n >= 97 && n <= 122) return String.fromCodePoint(0x1d482 + n - 97)
  return c
}).join('')

/**
 * Firma profesional del sticker. El paquete (varias líneas) lleva el bot, quién lo pidió, dónde y cuándo;
 * el autor lleva al creador del bot. Si la persona escribió su propio paquete o autor (.s Nombre | Autor), se respeta.
 */
export function firmaSticker({ bot, creador = 'AmilcarGit', solicitante, lugar = '', tipo = 'sticker', segundos = null, pack = '', autor = '', zona = 'America/Lima', ahora = new Date() }) {
  const adorno = { sticker: ['✨', '🌸'], animado: ['🎞️', '🌸'], sonido: ['🎶', '🔊'] }[tipo] || ['✨', '🌸']
  const etiqueta = { sticker: 'Sticker', animado: 'Animado', sonido: 'Con sonido' }[tipo] || 'Sticker'
  const fecha = new Intl.DateTimeFormat('es', { day: '2-digit', month: '2-digit', year: '2-digit', timeZone: zona }).format(ahora)
  const lineas = [
    '╭─୨🌸୧─╮',
    `${adorno[0]} ${negritaCursiva(bot)} ✓`,
    `👤 Pedido por: ${solicitante || 'Usuario'}`,
    lugar ? `📍 Creado en: ${lugar}` : null,
    `📅 ${fecha} · ${adorno[1]} ${etiqueta}${segundos ? ` · ⏱ ${Math.round(segundos)}s` : ''}`,
    '╰─୨💖୧─╯'
  ].filter(Boolean)
  return {
    pack: pack ? `${adorno[0]} ${pack} ${adorno[0]}` : lineas.join('\n'),
    // Con nombre de pack propio el recuadro no se muestra: el solicitante pasa a la línea del autor.
    autor: autor || (pack ? cortar(`👤 ${solicitante || 'Usuario'} · 👑 ${creador}`, 64) : `👑 ${creador} ✓`),
    emojis: adorno
  }
}

/** ¿Es un WebP? (los stickers ya vienen listos: solo hace falta cambiarles la firma, sin recodificar) */
export const esWebp = b => b.length > 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP'

// ── Stickers de texto (como el buscador de stickers de WhatsApp: una palabra o frase grande sobre fondo transparente) ──
export const ESTILOS_TEXTO = ['pop', 'neon', 'contorno', 'sombra', 'bloque']
export const COLORES_TEXTO = { rosa: 'ff4fa3', rojo: 'ff3b3b', naranja: 'ff9f1c', amarillo: 'ffd60a', verde: '2ee66b', celeste: '22d3ee', azul: '3b82f6', morado: 'a855f7', blanco: 'ffffff', negro: '111111' }

/** Deja solo lo que la fuente puede dibujar: los emojis salen como cuadritos, así que se quitan. */
export const limpiarTextoSticker = t => String(t ?? '')
  .replace(/[\u{10000}-\u{10FFFF}←-⯿️‍⃣]/gu, '')
  .replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim()

/** Tamaño de letra que hace caber el texto en 512×512 (la fuente en negrita mide ≈0.68 de su tamaño por letra). */
export function tamanoTexto(lineas, margen = 0) {
  const ancho = Math.max(...lineas.map(l => Array.from(l).length), 1)
  const util = 470 - margen
  return Math.max(26, Math.min(150, Math.floor(util / (0.64 * ancho)), Math.floor(util / (lineas.length * 1.3))))
}

/** Filtro de ffmpeg de cada estilo. `archivos` tiene una línea de texto por archivo (así no hay que escapar nada y cada línea se centra sola, sin depender de la versión de ffmpeg). */
export function grafoTexto({ archivos, fuente = '', tam, estilo, color }) {
  const esc = r => r.replace(/\\/g, '/').replace(/:/g, '\\:')
  const alto = Math.round(tam * 1.25)
  const capa = {
    pop: `fontcolor=0x${color}:borderw=${Math.max(5, Math.round(tam / 9))}:bordercolor=black:shadowx=5:shadowy=6:shadowcolor=black@0.45`,
    contorno: `fontcolor=0x${color}:borderw=${Math.max(8, Math.round(tam / 6))}:bordercolor=white:shadowx=3:shadowy=4:shadowcolor=black@0.35`,
    sombra: `fontcolor=white:borderw=3:bordercolor=black@0.9:shadowx=${Math.round(tam / 9)}:shadowy=${Math.round(tam / 9)}:shadowcolor=0x${color}`,
    bloque: `fontcolor=${color === 'ffffff' || color === 'ffd60a' ? 'black' : 'white'}:box=1:boxcolor=0x${color}:boxborderw=${Math.round(tam * 0.35)}`,
    neon: `fontcolor=0x${color}:borderw=2:bordercolor=white@0.85`
  }[estilo] ?? 'fontcolor=white'
  const dibujo = archivos.map((a, i) => `drawtext=fontfile='${esc(fuente)}':textfile='${esc(a)}':fontsize=${tam}:x=(w-text_w)/2:y=(h-${alto * archivos.length})/2+${i * alto}:${capa}`).join(',')
  const glow = estilo === 'neon' ? ',split[a][b];[b]gblur=sigma=11,colorchannelmixer=aa=2[g];[g][a]overlay=format=auto' : ''
  return `format=rgba,${dibujo}${glow},format=rgba`
}

/** Texto → sticker WebP (512×512 transparente), dibujado aquí mismo sin servicios externos. */
export async function textoASticker(texto, { estilo = 'pop', color = 'ffffff' } = {}) {
  const limpio = limpiarTextoSticker(texto)
  if (!limpio) throw new Error('El texto no tiene letras que pueda dibujar (los emojis no se pueden).')
  const lineas = partirTexto(limpio, 11)
  const fuente = fuenteTexto()
  if (!fuente) throw new Error('Falta una fuente de letras en el servidor.')
  return conTemporal(async dir => {
    const salida = path.join(dir, 'salida.webp')
    const archivos = lineas.map((l, i) => { const a = path.join(dir, `texto${i}.txt`); fs.writeFileSync(a, l); return a })
    const tam = tamanoTexto(lineas, estilo === 'bloque' ? 120 : 0)
    const filtro = grafoTexto({ archivos, fuente, tam, estilo, color })
    for (const q of [90, 75, 55, 35]) {
      await ejecutar('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', `color=c=0x00000000:s=${LADO}x${LADO}:d=0.1,format=rgba`, '-vf', filtro, '-frames:v', '1', '-c:v', 'libwebp', '-q:v', String(q), '-compression_level', '6', salida])
      const d = fs.readFileSync(salida)
      if (d.length <= maxFijo()) return d
    }
    throw new Error('El sticker quedó demasiado pesado.')
  })
}

/** GIF → MP4 (WhatsApp no reproduce GIF sueltos, solo video con gifPlayback). */
export async function gifAMp4(buffer) {
  return conTemporal(async dir => {
    const origen = path.join(dir, 'entrada.gif'); const salida = path.join(dir, 'salida.mp4')
    fs.writeFileSync(origen, buffer)
    await ejecutar('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', origen, '-movflags', 'faststart', '-pix_fmt', 'yuv420p', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '26', '-an', salida], 60000)
    return fs.readFileSync(salida)
  })
}

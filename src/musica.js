// Busca y baja la canción con la API de Zorvyn (la misma que usa YuiBot-MD). Solo usa fetch: se puede probar sin red.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFile } from 'node:child_process'

const MAX_SEGUNDOS = 600
const base = () => (process.env.ZORVYN_URL?.trim() || 'https://www.zorvyn.duckdns.org').replace(/\/$/, '')

/** Primer video de YouTube que encuentra: { url, titulo, segundos } o null. */
export async function buscar(consulta, pedir = fetch) {
  const url = new URL('/api/yts', base())
  url.searchParams.set('q', consulta)
  const r = await pedir(url, { signal: AbortSignal.timeout(25000) })
  if (!r.ok) throw new Error(`Búsqueda ${r.status}`)
  const json = await r.json()
  const v = (json?.data || []).find(x => x?.type === 'video' && x.url)
  return v ? { url: v.url, titulo: String(v.title || '').slice(0, 100), segundos: Number(v.seconds || v.duration?.seconds || 0) } : null
}

/** Baja el audio a un archivo temporal y devuelve { archivo }. Quien lo pide debe borrarlo después. */
export async function bajarAudio(enlace, pedir = fetch) {
  const api = new URL('/api/youtube', base())
  api.searchParams.set('url', enlace); api.searchParams.set('type', 'audio')
  // La API devuelve 502/503/504 a ratos: hasta 3 intentos con pausa creciente.
  let r
  for (let intento = 0; intento < 3; intento++) {
    r = await pedir(api, { signal: AbortSignal.timeout(60000) })
    if (![502, 503, 504].includes(r.status)) break
    await new Promise(res => setTimeout(res, 2500 * (intento + 1)))
  }
  if (!r.ok) throw new Error(`Audio ${r.status}`)
  const d = (await r.json())?.data
  if (!/^https?:\/\//.test(d?.url || '')) throw new Error('La API no dio enlace de audio')
  const carpeta = path.join(os.tmpdir(), 'yuillamadas'); fs.mkdirSync(carpeta, { recursive: true })
  const archivo = path.join(carpeta, `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.mp3`)
  await convertir(d.url, archivo)
  return { archivo }
}

/** La API a veces entrega archivos enormes (99 MB). ffmpeg lee el enlace directo y deja solo audio, mono, ligero y de a lo más 10 min. */
export function convertir(entrada, salida, ejecutar = execFile) {
  return new Promise((resolve, reject) => {
    ejecutar('ffmpeg', ['-y', '-v', 'error', '-i', entrada, '-vn', '-t', String(MAX_SEGUNDOS), '-ac', '1', '-ar', '16000', '-b:a', '48k', salida], { timeout: 180000 }, error => {
      if (error) return reject(new Error(`No pude preparar el audio: ${String(error.message).split('\n')[0].slice(0, 120)}`))
      try { fs.statSync(salida).size > 0 ? resolve() : reject(new Error('Audio vacío')) } catch { reject(new Error('Audio vacío')) }
    })
  })
}

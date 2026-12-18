// Busca y baja la canción con la API de Zorvyn (la misma que usa YuiBot-MD). Solo usa fetch: se puede probar sin red.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const MAX_BYTES = 80 * 1024 * 1024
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
  const f = await pedir(d.url, { redirect: 'follow', signal: AbortSignal.timeout(120000) })
  if (!f.ok) throw new Error(`Descarga ${f.status}`)
  if (Number(f.headers.get('content-length') || 0) > MAX_BYTES) throw new Error(`El audio pesa demasiado (${Math.round(Number(f.headers.get('content-length')) / 1048576)} MB)`)
  const buffer = Buffer.from(await f.arrayBuffer())
  if (!buffer.length || buffer.length > MAX_BYTES) throw new Error('Audio vacío o demasiado pesado')
  const carpeta = path.join(os.tmpdir(), 'yuillamadas'); fs.mkdirSync(carpeta, { recursive: true })
  const archivo = path.join(carpeta, `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${/\.(mp3|m4a|wav|ogg|opus)/i.exec(d.extension ? `.${d.extension}` : '')?.[1] || 'mp3'}`)
  fs.writeFileSync(archivo, buffer)
  return { archivo }
}

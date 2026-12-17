// Código Oficial de YuiBot-MD.by AmilcarGit
// Cliente de la API de Evogb (https://api.evogb.org): imágenes anime. La clave y la URL salen de ajustes.apis.evogb.
import ajustes from '../ajustes.js'

// Nunca se piden ni se envían contenidos con aspecto de menor de edad, sea cual sea el tag que llegue.
const PROHIBIDOS = /loli|shota|child|kid|minor|young|teen|underage|infant|toddler|baby|cub|schoolgirl|nino|niño|nina|niña/i
export const tagPermitido = tag => !PROHIBIDOS.test(String(tag || ''))

/** GET a un endpoint de Evogb. Devuelve { buffer, tipo } si responde un archivo, o { json } si responde JSON. */
export async function evogb(ruta, params = {}) {
  const { url, clave } = ajustes.apis.evogb
  const destino = new URL(ruta, url)
  for (const [k, v] of Object.entries(params)) {
    if (v == null || v === '') continue
    if (k === 'tag' && !tagPermitido(v)) throw new Error('Ese tag no está permitido.')
    destino.searchParams.set(k, String(v))
  }
  const r = await fetch(destino, { headers: { 'x-api-key': clave, Accept: '*/*' }, signal: AbortSignal.timeout(30000) })
  if (!r.ok) throw new Error(`Evogb ${r.status}`)
  const tipo = (r.headers.get('content-type') || '').split(';')[0]
  if (tipo.includes('json')) return { json: await r.json() }
  const buffer = Buffer.from(await r.arrayBuffer())
  if (!buffer.length) throw new Error('Evogb devolvió un archivo vacío')
  return { buffer, tipo }
}

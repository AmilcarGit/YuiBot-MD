// Código Oficial de YuiBot-MD.by AmilcarGit
// Cliente de Dix (dixhub.one). La clave tiene pocas peticiones: si la API avisa que se acabaron, se deja de usar una hora.
import ajustes from '../ajustes.js'

let agotadoHasta = 0
export const reiniciarDix = () => { agotadoHasta = 0 }
const AVISO_CUOTA = /limit|quota|cuota|agotad|exhaust|expired|insufficient/i

/** GET a Dix. Devuelve el JSON; lanza si no hay cuota (y no vuelve a intentarlo durante una hora) o si falla. */
export async function dixPedir(ruta, params, { ms = 20000 } = {}) {
  const { dix } = ajustes.descargas
  if (!dix?.url || !dix.clave) throw new Error('dix sin configurar')
  if (Date.now() < agotadoHasta) throw new Error('Dix sin cuota')
  const url = new URL(ruta, dix.url)
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v)
  for (const k of ['apikey', 'apiKey', 'key']) url.searchParams.set(k, dix.clave)
  const r = await fetch(url, { headers: { 'x-api-key': dix.clave, authorization: `Bearer ${dix.clave}` }, signal: AbortSignal.timeout(ms) })
  const json = await r.json().catch(() => ({}))
  if ([401, 402, 403, 429].includes(r.status) || AVISO_CUOTA.test(String(json?.message || json?.error || ''))) {
    agotadoHasta = Date.now() + 60 * 60 * 1000
    throw new Error(`Dix ${r.status}: sin cuota`)
  }
  if (!r.ok || json?.success === false) throw new Error(`Dix ${r.status}`)
  return json
}

// Código Oficial de YuiBot-MD.by AmilcarGit
// Cuando el bot principal y uno o más sub-bots están en el mismo grupo, todos reciben el mismo mensaje.
// Aquí se decide quién lo atiende: solo UNO (el principal si está; si no, el primer sub-bot).
const reclamos = new Map()
const dormir = ms => new Promise(r => setTimeout(r, ms))

export const _reiniciarReclamos = () => reclamos.clear()

/**
 * @returns 'responsable' (atiende todo: XP, moderación y comandos) ·
 *          'comando' (otro bot es el responsable pero su prefijo no coincide con este comando: solo atiende el comando) ·
 *          'ignorar' (lo atiende otro bot).
 */
export async function decidirResponsable({ clave, esPrincipal, prefijos, texto = '', espera = 800 }) {
  if (!clave) return 'responsable'
  // Los sub-bots esperan un momento para que el principal (si está en el grupo) se quede con el mensaje.
  if (!esPrincipal) await dormir(espera)
  const t = String(texto).trimStart()
  const actual = reclamos.get(clave)
  if (!actual) {
    reclamos.set(clave, { prefijos })
    if (reclamos.size > 4000) reclamos.delete(reclamos.keys().next().value)
    return 'responsable'
  }
  // Si el responsable usa el mismo prefijo, él ejecutará el comando.
  if (actual.prefijos.some(p => t.startsWith(p))) return 'ignorar'
  // Si no, y este bot sí reconoce el prefijo, atiende solo el comando (una vez).
  if (!prefijos.some(p => t.startsWith(p))) return 'ignorar'
  const claveComando = `${clave}:cmd`
  if (reclamos.has(claveComando)) return 'ignorar'
  reclamos.set(claveComando, {})
  return 'comando'
}

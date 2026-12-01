// Código Oficial de YuiBot-MD.by AmilcarGit
// Envío automático de los stickers con sonido a la comunidad de Yui.
import ajustes from '../ajustes.js'
import { enviarStickerSonido } from '../habilidades/stickers/_comun.js'
import { esSubbot } from './subbots.js'
import { esChaty } from './libreria.js'

export const codigoInvitacion = enlace => String(enlace || '').match(/chat\.whatsapp\.com\/(?:invite\/)?([A-Za-z0-9]{10,40})/)?.[1] || ''

let destino = null // JID del grupo/comunidad ya resuelto
let avisado = 0

async function resolver(sock, codigo) {
  if (destino) return destino
  const info = await sock.groupGetInviteInfo(codigo)
  if (!info?.id) throw new Error('no encontré la comunidad con ese enlace')
  // Si el bot aún no está dentro, entra con el enlace (si ya está, WhatsApp responde conflicto y se ignora).
  try { await sock.groupAcceptInvite(codigo) } catch (error) { if (!/conflict|already|409/i.test(String(error?.message || error?.data || ''))) console.error(`comunidad: no pude entrar: ${error.message}`) }
  destino = info.id
  return destino
}

/**
 * Manda el sticker con sonido a la comunidad. Nunca lanza error: si falla solo lo anota (como mucho una vez por minuto).
 * No manda nada desde sub-bots, ni si el sticker ya se creó dentro de esa misma comunidad.
 */
export async function enviarAComunidad(sock, jidOrigen, webp, ogg, segundos) {
  try {
    const codigo = codigoInvitacion(ajustes.comunidadStickers)
    if (!codigo || esSubbot(sock) || esChaty()) return false
    const jid = await resolver(sock, codigo)
    if (jid === jidOrigen) return false
    await enviarStickerSonido(sock, jid, webp, ogg, segundos)
    return true
  } catch (error) {
    destino = null
    if (Date.now() - avisado > 60000) { avisado = Date.now(); console.error(`comunidad: ${error.message}`) }
    return false
  }
}

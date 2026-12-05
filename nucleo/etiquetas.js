// Código Oficial de YuiBot-MD.by AmilcarGit
// Etiquetas de miembro de WhatsApp (el texto que aparece junto al nombre dentro de un grupo).
import { chat } from './memoria.js'
import { soloNumero } from './utiles.js'

export const MAX_ETIQUETA = 30 // límite de WhatsApp (unidades UTF-16)

/** Limpia el texto: sin saltos ni caracteres de control y sin pasar del máximo (sin partir un emoji por la mitad). */
export function limpiarEtiqueta(texto) {
  const limpio = String(texto ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim()
  let salida = ''
  for (const letra of limpio) { if ((salida + letra).length > MAX_ETIQUETA) break; salida += letra }
  return salida.trim()
}

export const puedePonerEtiqueta = sock => typeof sock?.updateMemberLabel === 'function'

/** Pone (o con '' quita) la etiqueta de la cuenta del bot en un grupo. */
export async function ponerEtiqueta(sock, grupo, texto) {
  if (!puedePonerEtiqueta(sock)) throw new Error('Esta versión de la librería de WhatsApp todavía no permite etiquetas de miembro.')
  await sock.updateMemberLabel(grupo, limpiarEtiqueta(texto))
}

/** Guarda lo que WhatsApp avisa: quién tiene qué etiqueta en cada grupo. */
export function guardarEtiqueta(evento) {
  for (const e of [evento].flat()) {
    if (!e?.groupId || !(e.participantAlt || e.participant)) continue
    const c = chat(e.groupId)
    c.etiquetas ??= {}
    const numero = soloNumero(e.participantAlt && !String(e.participantAlt).endsWith('@lid') ? e.participantAlt : e.participant)
    const texto = limpiarEtiqueta(e.label)
    if (texto) c.etiquetas[numero] = { etiqueta: texto, fecha: (Number(e.messageTimestamp) || Math.floor(Date.now() / 1000)) }
    else delete c.etiquetas[numero]
  }
}

export const escucharEtiquetas = sock => sock.ev.on('group.member-tag.update', guardarEtiqueta)

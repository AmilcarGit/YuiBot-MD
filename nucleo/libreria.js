// Código Oficial de YuiBot-MD.by AmilcarGit
// Elige la librería de conexión: WhatsApp (Yui-Bails) o Chaty (chaty-bails, que imita a Baileys). Se cambia con PLATAFORMA=chaty.
// Chaty Host agrega solo CHATY_BAILS_SERVER, así que con eso basta para activar el modo Chaty (PLATAFORMA=whatsapp lo fuerza apagado).
export const esChaty = () => {
  const plataforma = process.env.PLATAFORMA?.trim() || ''
  if (plataforma) return /^chaty$/i.test(plataforma)
  return Boolean(process.env.CHATY_BAILS_SERVER?.trim())
}

/** Una vista unificada de la librería: { makeWASocket, useMultiFileAuthState, DisconnectReason, downloadMediaMessage, ... }. */
export async function cargarLibreria() {
  // La ruta de Chaty se arma en tiempo de ejecución para que los empaquetadores (la web) no intenten resolverla.
  const ns = esChaty() ? await import(new URL('../libs/chaty-bails/index.js', import.meta.url).href) : await import('yui-bails')
  const base = ns.default
  const lib = { ...(base && typeof base === 'object' ? base : {}), ...(typeof base === 'function' ? Object.fromEntries(Object.entries(base)) : {}), ...ns }
  lib.makeWASocket = typeof base === 'function' ? base : (ns.makeWASocket ?? base?.default ?? base?.makeWASocket)
  return lib
}
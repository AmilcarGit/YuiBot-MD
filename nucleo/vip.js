// Código Oficial de YuiBot-MD.by AmilcarGit
// Plan VIP: lo da el dueño por días. El dueño siempre cuenta como VIP.
export const DIA = 86400000
export const MAX_DIAS = 365

export const esVip = (u, ahora = Date.now()) => (u?.vipHasta || 0) > ahora
/** VIP de verdad o dueño del bot. */
export const vipDe = (ctx, ahora = Date.now()) => Boolean(ctx.esDueno) || esVip(ctx.usuario, ahora)

/** Suma días desde hoy, o desde el fin del VIP si aún le queda. Devuelve la nueva fecha de fin. */
export function darVip(u, dias, ahora = Date.now()) {
  u.vipHasta = Math.max(ahora, u.vipHasta || 0) + dias * DIA
  return u.vipHasta
}

export function quitarVip(u, ahora = Date.now()) {
  const tenia = esVip(u, ahora)
  u.vipHasta = 0
  return tenia
}

export const restanteVip = (u, ahora = Date.now()) => Math.max(0, (u?.vipHasta || 0) - ahora)

// Ventajas, todas en un solo sitio para ajustarlas sin buscar por los comandos.
export const BONO_PREMIO = 1.25 // +25 % en minar, cofre y partidas ganadas
export const BONO_DAILY = 200 // monedas extra en la recompensa diaria
export const RECORTE_ESPERA = 0.7 // esperas de minar y cofre al 70 %
export const PISTAS_AHORCADO = 3 // pistas gratis (sin VIP: una, de 100 monedas)
export const INTENTOS_EXTRA = 2 // intentos extra en .numero
export const APUESTA_MAX = 5000
export const APUESTA_MAX_VIP = 50000

export const premio = (vip, n) => (vip ? Math.round(n * BONO_PREMIO) : n)
export const espera = (vip, ms) => (vip ? Math.round(ms * RECORTE_ESPERA) : ms)
export const apuestaMax = vip => (vip ? APUESTA_MAX_VIP : APUESTA_MAX)

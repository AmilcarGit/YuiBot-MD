// Código Oficial de YuiBot-MD.by AmilcarGit
import { caja } from '../../estilo/index.js'
import { conBotones } from '../../nucleo/botones.js'
import { tiempo } from '../../nucleo/utiles.js'
import { APUESTA_MAX_VIP, BONO_DAILY, BONO_PREMIO, PISTAS_AHORCADO, RECORTE_ESPERA, esVip, restanteVip } from '../../nucleo/vip.js'

export const VENTAJAS = [
  `🪙 +${Math.round((BONO_PREMIO - 1) * 100)} % de monedas en minar, cofre y partidas ganadas`,
  `🎁 +${BONO_DAILY} monedas en cada .daily`,
  `⏱️ Minar y cofre con ${Math.round((1 - RECORTE_ESPERA) * 100)} % menos de espera`,
  `🎲 Apuestas de hasta ${APUESTA_MAX_VIP.toLocaleString('es-PE')} monedas`,
  `💡 ${PISTAS_AHORCADO} pistas gratis en el ahorcado y más intentos en .numero`,
  '⭐ Estrella en tu perfil'
]

export default {
  nombre: 'vip',
  alias: ['premium'],
  categoria: 'economia',
  ayuda: 'Mira tu plan VIP y sus ventajas',
  async ejecutar(sock, m, ctx) {
    const u = ctx.usuario
    const estado = ctx.esDueno ? '👑 Eres el dueño: tienes todo el VIP sin límite.'
      : esVip(u) ? `⭐ VIP activo · quedan ${tiempo(restanteVip(u))}`
        : '🔓 No tienes VIP. Pídeselo al dueño del bot.'
    await conBotones(ctx, caja('VIP', [estado, '', 'Ventajas:', ...VENTAJAS]), [{ texto: '⛏️ Minar', cmd: 'minar' }, { texto: '📦 Cofre', cmd: 'cofre' }, { texto: '🪪 Perfil', cmd: 'perfil' }])
  }
}

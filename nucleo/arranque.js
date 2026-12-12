// Código Oficial de YuiBot-MD.by AmilcarGit
// Cuadro que se imprime al arrancar (datos reales del servidor) y regla de espera del supervisor.
import { alojamiento, bytes, memoria, versionBot } from './sistema.js'
import os from 'os'

/** Cuánto esperar antes de volver a arrancar: poco si el bot vivió bastante, más y más si se cae al instante. */
export function esperaReinicio(vivioMs, fallosSeguidos) {
  if (vivioMs >= 60000) return 2000
  return Math.min(30000, 2000 * 2 ** Math.max(0, fallosSeguidos - 1))
}

export function cuadroInicio({ nombre, version = versionBot(), host = alojamiento(), mem = memoria(), node = process.version } = {}) {
  const filas = [
    `🤖 ${nombre || 'YuiBot-MD'} v${version || '?'}`,
    `☁️ ${host.plataforma}${host.commit ? ` · commit ${host.commit}` : ''}`,
    `🖥️ ${os.type()} ${os.release()} (${os.arch()}) · Node ${node}`,
    `💾 RAM ${bytes(mem.usada)} / ${bytes(mem.total)} (${mem.origen})`,
    `🕐 ${new Date().toLocaleString('es-PE', { timeZone: 'America/Lima' })}`
  ]
  const ancho = Math.max(...filas.map(f => [...f].length)) + 2
  return ['╭' + '─'.repeat(ancho), ...filas.map(f => `│ ${f}`), '╰' + '─'.repeat(ancho)].join('\n')
}

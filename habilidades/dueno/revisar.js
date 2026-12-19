// Código Oficial de YuiBot-MD.by AmilcarGit
import { caja } from '../../estilo/index.js'
import { conBotones } from '../../nucleo/botones.js'
import { fallosDeCarga, listar } from '../../nucleo/cargador.js'
import { ICONOS } from '../general/menu.js'

/** Problemas de un comando: lo que haría que el menú o la ayuda se vean mal. */
export function problemasDe(h) {
  const p = []
  if (!h.categoria) p.push('sin categoría')
  if (!h.ayuda) p.push('sin ayuda')
  else if (h.ayuda.length > 72) p.push(`ayuda de ${h.ayuda.length} letras (máx. 72)`)
  if (!ICONOS[h.nombre] && !h.nombre.startsWith('_')) p.push('sin ícono en el menú')
  return p
}

export default {
  nombre: 'revisar',
  alias: ['checkplugins', 'checkhabilidades'],
  categoria: 'dueno',
  soloDueno: true,
  ayuda: 'Revisa que todos los comandos hayan cargado y estén bien hechos',
  async ejecutar(sock, m, ctx) {
    const todas = listar()
    const rotos = fallosDeCarga()
    const raros = todas.map(h => ({ nombre: h.nombre, problemas: problemasDe(h) })).filter(x => x.problemas.length)
    const lineas = [`✅ ${todas.length} comandos cargados`]
    if (rotos.length) lineas.push('', `❌ No cargaron (${rotos.length}):`, ...rotos.slice(0, 10).map(r => `• ${r.archivo}: ${r.error.slice(0, 80)}`))
    if (raros.length) lineas.push('', `⚠️ Con detalles (${raros.length}):`, ...raros.slice(0, 10).map(r => `• ${r.nombre}: ${r.problemas.join(', ')}`))
    if (!rotos.length && !raros.length) lineas.push('', '🎉 Sin errores ni detalles.')
    await conBotones(ctx, caja('Revisión', lineas), [{ texto: '🔄 Revisar otra vez', cmd: 'revisar' }, { texto: '📜 Menú', cmd: 'menu' }])
  }
}

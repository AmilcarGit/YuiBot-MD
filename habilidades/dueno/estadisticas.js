// Código Oficial de YuiBot-MD.by AmilcarGit
import { caja } from '../../estilo/index.js'
import { chat } from '../../nucleo/memoria.js'
import { resumen } from '../../nucleo/estadisticas.js'

export default {
  nombre: 'estadisticas',
  alias: ['stats', 'usos'],
  categoria: 'dueno',
  soloDueno: true,
  ayuda: 'Comandos más usados y los que más fallan',
  async ejecutar(sock, m, ctx) {
    const { usados, fallan, total } = resumen(chat('_global'))
    if (!total) return ctx.responder(caja('Estadísticas', ['Todavía no hay datos.']))
    await ctx.responder(caja('Estadísticas', [
      `Comandos ejecutados: ${total}`,
      '',
      '🔝 Más usados',
      ...usados.map((e, i) => `${i + 1}. ${e.nombre} — ${e.total}`),
      ...(fallan.length ? ['', '⚠️ Más fallos', ...fallan.map(e => `${e.nombre} — ${e.fallos}/${e.total}`)] : [])
    ]))
  }
}

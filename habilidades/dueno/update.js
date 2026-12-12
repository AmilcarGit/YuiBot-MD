// Código Oficial de YuiBot-MD.by AmilcarGit
import { revisar, puedeActualizarse, instalar, REPO, RAMA } from '../../nucleo/actualizar.js'
import { guardar } from '../../nucleo/memoria.js'
import { aviso, caja, mal, ok } from '../../estilo/index.js'

const corto = s => (s || '').slice(0, 7)

export default {
  nombre: 'update',
  alias: ['actualizar', 'upgrade', 'novedades'],
  categoria: 'dueno',
  ayuda: 'Busca versión nueva (update ahora = instalar)',
  soloDueno: true,
  async ejecutar(sock, m, ctx) {
    const instalarYa = /^(ahora|si|sí|ya|instalar|ok)$/i.test(ctx.args[0] || '')
    let r
    try { r = await revisar() } catch (error) { return ctx.responder(mal(`No pude consultar GitHub: ${error.message}`)) }

    if (r.alDia) return ctx.responder(ok(`Ya tienes lo último (${corto(r.local)}): ${r.ultimo.titulo}`))

    const lineas = [
      `📦 ${REPO} · ${RAMA}`,
      `🔹 Instalada: ${r.local ? corto(r.local) : 'desconocida'}`,
      `🔸 Última: ${corto(r.ultimo.sha)}`,
      '',
      r.desconocido ? 'No sé qué commit corre aquí; estas son las novedades más recientes:' : `${r.muchos ? 'Más de 30' : r.nuevos.length} cambio${r.nuevos.length === 1 ? '' : 's'} nuevo${r.nuevos.length === 1 ? '' : 's'}:`,
      ...(r.desconocido ? r.remotos : r.nuevos).slice(0, 6).map(c => `• ${c.titulo.slice(0, 80)}`)
    ]
    const puede = puedeActualizarse()
    if (!instalarYa || !puede.ok) {
      lineas.push('', puede.ok ? '👉 Escribe *update ahora* para instalarla y reiniciar.' : `ℹ️ ${puede.motivo}`)
      return ctx.responder(caja('Actualización', lineas, { emoji: '🆕' }))
    }

    await ctx.responder(aviso('Descargando la actualización…'))
    try {
      const h = await instalar()
      if (h.antes === h.despues) return ctx.responder(ok('Ya estaba actualizado.'))
      await ctx.responder(ok(`Actualizado ${corto(h.antes)} → ${corto(h.despues)}${h.npm ? ' (dependencias reinstaladas)' : ''}. Reiniciando…`))
      guardar()
      setTimeout(() => process.exit(0), 1500)
    } catch (error) {
      await ctx.responder(mal(`No se pudo actualizar: ${String(error.stderr || error.message).split('\n').filter(Boolean).pop()?.slice(0, 160)}`))
    }
  }
}

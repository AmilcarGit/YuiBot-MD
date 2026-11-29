// Código Oficial de YuiBot-MD.by AmilcarGit
import { ok } from '../../estilo/index.js'
import { reglasDe } from '../../nucleo/charla.js'

export default { categoria: 'herramientas', soloPrincipal: true, nombre: 'iareglas', alias: ['iaterminos', 'reglasia'], ayuda: 'Términos y reglas de la IA de Yui',
  async ejecutar(sock, m, ctx) {
    const p = ctx.prefijo || '.'
    const lista = [{ texto: '✅ Acepto', cmd: 'iaacepto' }, { texto: '❌ Desactivar IA', cmd: 'iaoff' }]
    if (typeof ctx.botones === 'function') return ctx.botones(reglasDe(ctx.nombreBot), lista)
    return ctx.responder(`${reglasDe(ctx.nombreBot)}\n\n${p}iaacepto para aceptar · ${p}iaoff para desactivar`)
  } }

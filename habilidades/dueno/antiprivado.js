// Código Oficial de YuiBot-MD.by AmilcarGit
import { ok } from '../../estilo/index.js'
import { chat } from '../../nucleo/memoria.js'

export default {
  nombre: 'antiprivado',
  categoria: 'dueno',
  soloDueno: true,
  ayuda: 'Ignora los chats privados de otras personas (solo grupos): .antiprivado on/off',
  async ejecutar(sock, m, ctx) {
    const g = chat('_global')
    const eleccion = (ctx.args[0] || '').toLowerCase()
    if (/^(on|si|activar)$/.test(eleccion)) g.antiprivado = true
    else if (/^(off|no|desactivar)$/.test(eleccion)) g.antiprivado = false
    else return ctx.responder(ok(`Anti-privado: ${g.antiprivado ? 'activado' : 'desactivado'}. Cambia con ${ctx.prefijo}antiprivado on/off`))
    await ctx.responder(ok(`Anti-privado ${g.antiprivado ? 'activado' : 'desactivado'}.`))
  }
}

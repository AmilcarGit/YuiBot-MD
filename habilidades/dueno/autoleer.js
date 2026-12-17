// Código Oficial de YuiBot-MD.by AmilcarGit
import { ok } from '../../estilo/index.js'
import { chat } from '../../nucleo/memoria.js'

export default {
  nombre: 'autoleer',
  categoria: 'dueno',
  soloDueno: true,
  ayuda: 'Marca como leídos los mensajes que recibe: .autoleer on/off',
  async ejecutar(sock, m, ctx) {
    const g = chat('_global')
    const eleccion = (ctx.args[0] || '').toLowerCase()
    if (/^(on|si|activar)$/.test(eleccion)) g.autoleer = true
    else if (/^(off|no|desactivar)$/.test(eleccion)) g.autoleer = false
    else return ctx.responder(ok(`Leído automático: ${g.autoleer ? 'activado' : 'desactivado'}. Cambia con ${ctx.prefijo}autoleer on/off`))
    await ctx.responder(ok(`Leído automático ${g.autoleer ? 'activado' : 'desactivado'}.`))
  }
}

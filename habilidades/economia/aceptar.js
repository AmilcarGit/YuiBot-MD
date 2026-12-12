// Código Oficial de YuiBot-MD.by AmilcarGit
import { aceptarOferta, ofertaPara, rechazarOferta } from '../../nucleo/gacha.js'
import { todosUsuarios } from '../../nucleo/memoria.js'
import { mal, ok } from '../../estilo/index.js'

export default {
  nombre: 'aceptar',
  alias: ['trato', 'aceptartrato'],
  categoria: 'economia',
  ayuda: 'Acepta el intercambio que te propusieron (aceptar no = rechazar)',
  registro: true,
  async ejecutar(sock, m, ctx) {
    if (/^(no|rechazar|cancelar)$/i.test(ctx.args[0] || '')) {
      return ctx.responder(rechazarOferta(ctx.numero) ? ok('Rechazaste el intercambio.') : mal('No tienes ninguna oferta pendiente.'))
    }
    const o = ofertaPara(ctx.numero)
    try {
      aceptarOferta(ctx.numero, todosUsuarios())
      await ctx.enviar({ text: ok(`🤝 Trato hecho: @${o.de} te dio ${o.doy} y tú le diste ${o.pido}.`), mentions: [`${o.de}@s.whatsapp.net`] }, { quoted: m })
    } catch (error) { await ctx.responder(mal(error.message)) }
  }
}

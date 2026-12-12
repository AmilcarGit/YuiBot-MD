// Código Oficial de YuiBot-MD.by AmilcarGit
import { buscar, vender, venderRepetidos } from '../../nucleo/gacha.js'
import { formato } from '../../nucleo/utiles.js'
import { mal, ok } from '../../estilo/index.js'

export default {
  nombre: 'vender',
  alias: ['sell', 'venderpj'],
  categoria: 'economia',
  ayuda: 'Vende personajes repetidos: vender nombre [cantidad] o vender repetidos',
  registro: true,
  async ejecutar(sock, m, ctx) {
    const u = ctx.usuario
    const args = [...ctx.args]
    if (!args.length) return ctx.responder(mal(`Uso: ${ctx.prefijo}vender nombre [cantidad]  ·  ${ctx.prefijo}vender repetidos\nSiempre te quedas con una copia de cada personaje.`))
    if (/^(repetidos|todo|todos)$/i.test(args[0])) {
      const r = venderRepetidos(u)
      return ctx.responder(r.vendidos ? ok(`Vendí ${r.vendidos} repetidos Comunes y Raras por ${formato(r.monedas)} monedas. Te quedan ${formato(u.monedas)}.`) : mal('No tienes repetidos Comunes ni Raros para vender.'))
    }
    const cantidad = /^\d+$/.test(args.at(-1)) ? Number(args.pop()) : 1
    const q = buscar(args.join(' '), Object.keys(u.coleccion || {}))
    if (!q.nombre) return ctx.responder(mal(q.opciones.length ? `¿Cuál? ${q.opciones.join(', ')}` : 'No tienes un personaje con ese nombre. Mira tu colección con ' + ctx.prefijo + 'harem'))
    try {
      const r = vender(u, q.nombre, cantidad)
      await ctx.responder(ok(`Vendiste ${r.vendidos} de ${q.nombre} (${r.rareza}) por ${formato(r.monedas)} monedas. Te quedan ${formato(u.monedas)}.`))
    } catch (error) { await ctx.responder(mal(error.message)) }
  }
}

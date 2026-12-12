// Código Oficial de YuiBot-MD.by AmilcarGit
import { buscar, crearOferta, rarezaDe, VIGENCIA } from '../../nucleo/gacha.js'
import { todosUsuarios } from '../../nucleo/memoria.js'
import { soloNumero } from '../../nucleo/utiles.js'
import { mal, ok } from '../../estilo/index.js'

export default {
  nombre: 'intercambiar',
  alias: ['trade', 'cambiarpj', 'trueque'],
  categoria: 'economia',
  ayuda: 'Propón un cambio: intercambiar número TuPersonaje por SuPersonaje',
  registro: true,
  async ejecutar(sock, m, ctx) {
    const uso = `Uso: ${ctx.prefijo}intercambiar número TuPersonaje por SuPersonaje\nEjemplo: ${ctx.prefijo}intercambiar 51912345678 Aprendiz por Hechicera`
    const [destino, ...resto] = ctx.args
    const numero = soloNumero(destino)
    const [mio, suyo] = resto.join(' ').split(/\s+por\s+/i)
    if (numero.length < 6 || !mio || !suyo) return ctx.responder(mal(uso))
    const usuarios = todosUsuarios()
    const otro = usuarios[numero]
    const a = buscar(mio, Object.keys(ctx.usuario.coleccion || {}))
    const b = buscar(suyo, Object.keys(otro?.coleccion || {}))
    if (!a.nombre) return ctx.responder(mal(a.opciones.length ? `Tu personaje, ¿cuál? ${a.opciones.join(', ')}` : `No tienes a «${mio}».`))
    if (!otro?.registrado) return ctx.responder(mal('Esa persona no está registrada en el bot.'))
    if (!b.nombre) return ctx.responder(mal(b.opciones.length ? `Su personaje, ¿cuál? ${b.opciones.join(', ')}` : `${otro.nombre || 'Esa persona'} no tiene a «${suyo}».`))
    try {
      crearOferta({ de: ctx.numero, a: numero, doy: a.nombre, pido: b.nombre, usuarios })
    } catch (error) { return ctx.responder(mal(error.message)) }
    await ctx.enviar({
      text: ok(`🔄 Oferta para @${numero}\nTú das: ${a.nombre} (${rarezaDe(a.nombre)})\nTú recibes: ${b.nombre} (${rarezaDe(b.nombre)})\n\nPara cerrar el trato escribe ${ctx.prefijo}aceptar (o ${ctx.prefijo}aceptar no). Vence en ${VIGENCIA / 60000} min.`),
      mentions: [`${numero}@s.whatsapp.net`]
    }, { quoted: m })
  }
}

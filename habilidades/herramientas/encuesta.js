// Código Oficial de YuiBot-MD.by AmilcarGit
import { mal } from '../../estilo/index.js'

export const MIN_OPCIONES = 2
export const MAX_OPCIONES = 12

/** "¿Pizza o hamburguesa? | Pizza | Hamburguesa --multiple" → { nombre, opciones, multiple } o { error }. */
export function leerEncuesta(texto) {
  let t = String(texto || '').trim()
  const multiple = /\s--?(multiple|multi|varias)\s*$/i.test(t)
  t = t.replace(/\s--?(multiple|multi|varias)\s*$/i, '')
  const [nombre, ...opciones] = t.split('|').map(x => x.trim()).filter(Boolean)
  if (!nombre || opciones.length < MIN_OPCIONES) return { error: 'falta' }
  const unicas = [...new Set(opciones.map(o => o.slice(0, 100)))]
  if (unicas.length < MIN_OPCIONES) return { error: 'falta' }
  if (unicas.length > MAX_OPCIONES) return { error: 'muchas' }
  return { nombre: nombre.slice(0, 200), opciones: unicas, multiple }
}

export default {
  nombre: 'encuesta',
  alias: ['poll', 'votacion'],
  categoria: 'herramientas',
  ayuda: 'Crea una encuesta de WhatsApp: .encuesta ¿Pizza o hamburguesa? | Pizza | Hamburguesa',
  async ejecutar(sock, m, ctx) {
    const e = leerEncuesta(ctx.args.join(' '))
    if (e.error === 'falta') return ctx.responder(mal(`Escribe la pregunta y de 2 a ${MAX_OPCIONES} opciones separadas por |\nEjemplo: ${ctx.prefijo}encuesta ¿Pizza o hamburguesa? | Pizza | Hamburguesa\nPara elegir varias, termina con --multiple`))
    if (e.error === 'muchas') return ctx.responder(mal(`WhatsApp permite máximo ${MAX_OPCIONES} opciones.`))
    try {
      await ctx.enviar({ poll: { name: e.nombre, values: e.opciones, selectableCount: e.multiple ? e.opciones.length : 1 } }, { quoted: m })
    } catch (error) {
      console.error(`encuesta: ${error.message}`)
      // Si esta conexión no soporta encuestas, se manda como lista de texto.
      await ctx.responder([`📊 *${e.nombre}*`, ...e.opciones.map((o, i) => `${i + 1}. ${o}`), '', 'Responde con el número de tu opción.'].join('\n'))
    }
  }
}

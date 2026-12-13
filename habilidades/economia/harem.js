// Código Oficial de YuiBot-MD.by AmilcarGit
import { MARCAS, faltanParaGarantia, progreso } from '../../nucleo/gacha.js'
import { caja } from '../../estilo/index.js'
import { catalogo } from '../../nucleo/gacha.js'
import { hojaDeTarjetas } from '../../nucleo/tarjetas.js'

export default {
  nombre: 'harem',
  alias: ['coleccion', 'colección', 'personajes', 'cartas'],
  categoria: 'economia',
  ayuda: 'Tu colección de personajes y cuánto te falta completar',
  registro: true,
  async ejecutar(sock, m, ctx) {
    const p = progreso(ctx.usuario)
    const filas = []
    for (const g of p.grupos) {
      filas.push(`${MARCAS[g.rareza]} ${g.rareza} ${g.tengo.length}/${g.total}`)
      filas.push(...(g.tengo.length ? g.tengo.map(c => `   ${c.nombre}${c.cantidad > 1 ? ` x${c.cantidad}` : ''}`) : ['   —']))
      if (g.tengo.length < g.total) filas.push(`   ❔ ${g.total - g.tengo.length} por descubrir`)
    }
    const mia = ctx.usuario.coleccion || {}
    let png = null
    if (!ctx.web) {
      try { png = await hojaDeTarjetas(catalogo().map(c => (mia[c.nombre] > 0 ? { ...c, cantidad: mia[c.nombre] } : { ...c, oculto: true })), { columnas: 5, escala: 0.55 }) } catch (error) { console.error(`harem imagen: ${error.message}`) }
    }
    const texto = (caja(`Colección ${p.tengo}/${p.total} (${p.porcentaje}%)`, [...filas, '', `🎯 Garantía Épica en ${faltanParaGarantia(ctx.usuario)}`, `Repetidos: ${ctx.prefijo}vender · Cambios: ${ctx.prefijo}intercambiar`], { emoji: '🎴' }))
    await (png ? ctx.enviar({ image: png, caption: texto }, { quoted: m }) : ctx.responder(texto))
  }
}

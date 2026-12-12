// Código Oficial de YuiBot-MD.by AmilcarGit
import { logro } from '../../nucleo/juego.js'
import { COSTO, COSTO_X10, MARCAS, faltanParaGarantia, tirarDiez, tirarUna } from '../../nucleo/gacha.js'
import { formato } from '../../nucleo/utiles.js'
import { caja, dice, mal, temaActivo } from '../../estilo/index.js'
import { conBotones } from '../../nucleo/botones.js'

const frases = { Común: 'gachaComun', Rara: 'gachaRara', Épica: 'gachaEpica', Legendaria: 'gachaLegendaria' }
const esDiez = a => /^(x?10|diez)$/i.test(a || '')

export default {
  nombre: 'gacha',
  alias: ['invocar'],
  categoria: 'economia',
  ayuda: `Invoca personajes: ${COSTO} monedas, o gacha 10 por ${COSTO_X10}`,
  registro: true,
  async ejecutar(sock, m, ctx) {
    const u = ctx.usuario
    const diez = esDiez(ctx.args[0])
    const costo = diez ? COSTO_X10 : COSTO
    if (u.monedas < costo) return ctx.responder(mal(dice('gachaSinMonedas', { costo })))

    u.monedas -= costo
    const e = temaActivo().emojis
    const suerte = Boolean(u.inventario.amuleto)
    const botones = [{ texto: `🎰 Otra (${COSTO})`, cmd: 'gacha' }, { texto: `🎰 x10 (${COSTO_X10})`, cmd: 'gacha 10' }, { texto: '🎴 Mi colección', cmd: 'harem' }]
    const pie = `🎯 Garantía Épica en ${faltanParaGarantia(u)} tirada${faltanParaGarantia(u) === 1 ? '' : 's'}`

    if (diez) {
      const lista = tirarDiez(u, { suerte })
      const nuevos = lista.filter(t => t.nuevo).length
      const nuevoLogro = lista.some(t => t.rareza === 'Legendaria') && logro(u, 'legendario')
      return conBotones(ctx, caja('Invocación x10', [
        ...lista.map(t => `${MARCAS[t.rareza]} ${t.personaje}${t.nuevo ? ' ✨nuevo' : ''}`),
        '',
        `🆕 ${nuevos} nuevo${nuevos === 1 ? '' : 's'} · ${e.dinero} Te quedan ${formato(u.monedas)}`,
        pie,
        nuevoLogro && `${e.logro} Logro: Personaje legendario`
      ]), botones)
    }

    const t = tirarUna(u, { suerte })
    const nuevoLogro = t.rareza === 'Legendaria' && logro(u, 'legendario')
    await conBotones(ctx, caja('Invocación', [
      dice(frases[t.rareza], { personaje: t.personaje }),
      '',
      `${MARCAS[t.rareza]} ${t.personaje} · ${t.rareza}`,
      t.nuevo ? '✨ ¡Nuevo en tu colección!' : `🔁 Repetido (tienes ${u.coleccion[t.personaje]})`,
      t.garantizada && '🎯 Tirada garantizada',
      `${e.dinero} Te quedan ${formato(u.monedas)}`,
      pie,
      nuevoLogro && `${e.logro} Logro: Personaje legendario`
    ]), botones)
  }
}

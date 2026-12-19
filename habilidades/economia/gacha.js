// Código Oficial de YuiBot-MD.by AmilcarGit
import { logro } from '../../nucleo/juego.js'
import { COSTO, COSTO_X10, MARCAS, faltanParaGarantia, tirarDiez, tirarUna } from '../../nucleo/gacha.js'
import { formato } from '../../nucleo/utiles.js'
import { caja, dice, mal, temaActivo } from '../../estilo/index.js'
import { conBotones } from '../../nucleo/botones.js'
import { hojaDeTarjetas } from '../../nucleo/tarjetas.js'
import fs from 'fs'
import os from 'os'
import path from 'path'

const frases = { Común: 'gachaComun', Rara: 'gachaRara', Épica: 'gachaEpica', Legendaria: 'gachaLegendaria' }
const esDiez = a => /^(x?10|diez)$/i.test(a || '')

/** Dibuja las tarjetas; si no se puede (sin ffmpeg, en la web), devuelve null y el gacha responde solo con texto. */
async function dibujar(ctx, tarjetas, opciones) {
  if (ctx.web) return null
  try { return await hojaDeTarjetas(tarjetas, opciones) } catch (error) { console.error(`gacha imagen: ${error.message}`); return null }
}

/** Envía texto + botones, con la imagen adelante si hay. */
async function entregar(ctx, texto, botones, png) {
  if (!png) return conBotones(ctx, texto, botones)
  if (!ctx.botonesActivos) return ctx.enviar({ image: png, caption: texto }, { quoted: ctx.m })
  const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'yui-gacha-'))
  try {
    const ruta = path.join(carpeta, 'tarjetas.png')
    fs.writeFileSync(ruta, png)
    return await conBotones(ctx, texto, botones, { media: ruta })
  } finally { fs.rmSync(carpeta, { recursive: true, force: true }) }
}

export default {
  nombre: 'gacha',
  alias: ['invocar'],
  categoria: 'economia',
  ayuda: `Invoca personajes: ${COSTO} monedas, o gacha 10 por ${COSTO_X10}`,
  registro: true,
  async ejecutar(sock, m, ctx) {
    const u = ctx.usuario
    const diez = esDiez(ctx.args[0])
    // Un boleto (del .gachadiario) paga una tirada sencilla.
    const conBoleto = !diez && u.boletos > 0
    const costo = conBoleto ? 0 : diez ? COSTO_X10 : COSTO
    if (u.monedas < costo) return ctx.responder(mal(dice('gachaSinMonedas', { costo })))

    u.monedas -= costo
    if (conBoleto) u.boletos--
    const e = temaActivo().emojis
    const suerte = Boolean(u.inventario.amuleto)
    const botones = [{ texto: `🎰 Otra (${COSTO})`, cmd: 'gacha' }, { texto: `🎰 x10 (${COSTO_X10})`, cmd: 'gacha 10' }, { texto: '🎴 Mi colección', cmd: 'harem' }]
    const pie = `🎯 Garantía Épica en ${faltanParaGarantia(u)} tirada${faltanParaGarantia(u) === 1 ? '' : 's'}`

    if (diez) {
      const lista = tirarDiez(u, { suerte })
      const nuevos = lista.filter(t => t.nuevo).length
      const nuevoLogro = lista.some(t => t.rareza === 'Legendaria') && logro(u, 'legendario')
      const png = await dibujar(ctx, lista.map(t => ({ nombre: t.personaje, rareza: t.rareza, nuevo: t.nuevo, cantidad: u.coleccion[t.personaje] })), { columnas: 5, escala: 0.8 })
      return entregar(ctx, caja('Invocación x10', [
        ...lista.map(t => `${MARCAS[t.rareza]} ${t.personaje}${t.nuevo ? ' ✨nuevo' : ''}`),
        '',
        `🆕 ${nuevos} nuevo${nuevos === 1 ? '' : 's'} · ${e.dinero} Te quedan ${formato(u.monedas)}`,
        pie,
        nuevoLogro && `${e.logro} Logro: Personaje legendario`
      ]), botones, png)
    }

    const t = tirarUna(u, { suerte })
    const nuevoLogro = t.rareza === 'Legendaria' && logro(u, 'legendario')
    const png = await dibujar(ctx, [{ nombre: t.personaje, rareza: t.rareza, nuevo: t.nuevo, cantidad: u.coleccion[t.personaje] }], { columnas: 1, escala: 1.2 })
    await entregar(ctx, caja('Invocación', [
      dice(frases[t.rareza], { personaje: t.personaje }),
      '',
      `${MARCAS[t.rareza]} ${t.personaje} · ${t.rareza}`,
      t.nuevo ? '✨ ¡Nuevo en tu colección!' : `🔁 Repetido (tienes ${u.coleccion[t.personaje]})`,
      t.garantizada && '🎯 Tirada garantizada',
      conBoleto ? `🎟️ Usaste un boleto (te quedan ${u.boletos})` : `${e.dinero} Te quedan ${formato(u.monedas)}`,
      pie,
      nuevoLogro && `${e.logro} Logro: Personaje legendario`
    ]), botones, png)
  }
}

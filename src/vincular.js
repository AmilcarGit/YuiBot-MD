// Vincula el número con Yui-Bails tal como pide su README (connectBot) y deja la sesión en la carpeta de sesión,
// para que luego la librería de llamadas arranque con esa misma sesión.
import fs from 'node:fs'
import path from 'node:path'
import pino from 'pino'

export function yaVinculado(carpeta) {
  try { return JSON.parse(fs.readFileSync(path.join(carpeta, 'creds.json'), 'utf8'))?.registered === true } catch { return false }
}

/** Último código pedido, para mostrarlo en la página. */
export const estado = { codigo: '', pedidoEn: 0, vinculado: false }

const vaciar = carpeta => { for (const f of fs.readdirSync(carpeta)) fs.rmSync(path.join(carpeta, f), { recursive: true, force: true }) }

/** Devuelve cuando WhatsApp confirma el vínculo y la sesión quedó guardada. connectBot reconecta y renueva el código solo;
 *  si WhatsApp cierra la sesión (401) la librería se detiene, así que aquí se empieza de cero otra vez. */
export async function vincular({ carpeta, numero }) {
  const { connectBot } = await import('yui-bails')
  fs.mkdirSync(carpeta, { recursive: true })
  const nivel = process.env.LOG_LEVEL || 'debug' // mientras se vincula se ve lo que dice WhatsApp
  for (;;) {
    // Credenciales a medias de un intento anterior hacen que WhatsApp responda 401: se empieza limpio (solo el contenido, la carpeta es un volumen).
    if (!yaVinculado(carpeta)) vaciar(carpeta)
    let avisarCierre
    const cerrado = new Promise(r => { avisarCierre = r })
    const bot = await connectBot({
      authDir: carpeta,
      number: numero,
      config: { logger: pino({ level: nivel }) },
      onCode: ({ code, formatted }) => {
        estado.codigo = code; estado.pedidoEn = Date.now()
        console.log(`\n🔑 [Yui-Bails] Código de vinculación: ${formatted}\n`)
      },
      onClose: ({ reason, willReconnect, message }) => {
        console.log(`[Yui-Bails] conexión cerrada (${reason}) ${willReconnect ? '→ reconecta' : '→ se detuvo'} ${message}`)
        if (!willReconnect) avisarCierre('detenido')
      },
      log: l => console.log(l)
    })
    const quien = await Promise.race([bot.ready.then(() => 'listo'), cerrado])
    if (quien === 'listo') {
      estado.vinculado = true
      console.log('✅ Número vinculado con Yui-Bails')
      await new Promise(r => setTimeout(r, 4000)) // deja que termine de guardar las credenciales
      await bot.stop()
      return
    }
    estado.codigo = ''
    await new Promise(r => setTimeout(r, 3000))
  }
}

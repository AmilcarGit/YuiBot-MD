// Vincula el número con Yui-Bails (que ya vincula bien) y deja la sesión en la carpeta de sesión,
// para que luego la librería de llamadas arranque con esa misma sesión.
import fs from 'node:fs'
import path from 'node:path'
import pino from 'pino'

const ALFABETO = '123456789ABCDEFGHJKLMNPQRSTVWXYZ'

export function yaVinculado(carpeta) {
  try { return JSON.parse(fs.readFileSync(path.join(carpeta, 'creds.json'), 'utf8'))?.registered === true } catch { return false }
}

export const codigoDe = fijo => {
  const f = String(fijo || '').toUpperCase()
  return new RegExp(`^[${ALFABETO}]{8}$`).test(f) ? f : Array.from({ length: 8 }, () => ALFABETO[Math.floor(Math.random() * ALFABETO.length)]).join('')
}

async function cargarYui() {
  const ns = await import('yui-bails')
  const base = ns.default
  const lib = { ...(base && typeof base === 'object' ? base : {}), ...ns }
  lib.makeWASocket = typeof base === 'function' ? base : (ns.makeWASocket ?? base?.default ?? base?.makeWASocket)
  return lib
}

/** Se queda pidiendo códigos hasta que WhatsApp confirma el vínculo. Devuelve cuando la sesión quedó guardada. */
export async function vincular({ carpeta, numero, codigoFijo }) {
  const { makeWASocket, useMultiFileAuthState, DisconnectReason, Browsers } = await cargarYui()
  fs.mkdirSync(carpeta, { recursive: true })
  for (;;) {
    const { state, saveCreds } = await useMultiFileAuthState(carpeta)
    const resultado = await new Promise(resolve => {
      const sock = makeWASocket({ auth: state, printQRInTerminal: false, browser: Browsers?.ubuntu ? Browsers.ubuntu('Chrome') : ['Ubuntu', 'Chrome', '20.0.04'], logger: pino({ level: 'silent' }) })
      sock.ev.on('creds.update', saveCreds)
      if (!sock.authState.creds.registered) {
        setTimeout(async () => {
          try {
            const codigo = codigoDe(codigoFijo)
            const mostrado = await sock.requestPairingCode(numero, codigo).catch(() => sock.requestPairingCode(numero))
            console.log(`\n🔑 [Yui-Bails] Código de vinculación: ${mostrado}\n`)
          } catch (error) { console.error(`No pude pedir el código: ${error.message}`) }
        }, 3000)
      }
      sock.ev.on('connection.update', ({ connection, lastDisconnect }) => {
        if (connection === 'open') { console.log('✅ Número vinculado con Yui-Bails'); setTimeout(() => { try { sock.end?.(undefined) } catch {} resolve('listo') }, 4000) }
        if (connection === 'close') {
          const codigoCierre = lastDisconnect?.error?.output?.statusCode
          console.log(`[Yui-Bails] conexión cerrada (${codigoCierre})`)
          resolve(codigoCierre === DisconnectReason?.loggedOut ? 'limpiar' : 'reintentar')
        }
      })
    })
    if (resultado === 'listo') return
    if (resultado === 'limpiar') for (const f of fs.readdirSync(carpeta)) fs.rmSync(path.join(carpeta, f), { recursive: true, force: true })
    await new Promise(r => setTimeout(r, 3000))
  }
}

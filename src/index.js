// YuiLlamadas: conexión a WhatsApp con la librería que trae llamadas de voz (@innovatorssoft/baileys, MIT).
import fs from 'node:fs'
import pino from 'pino'
import { vincular, yaVinculado } from './vincular.js'

// La librería puede exportar de varias formas (CommonJS/ESM): se toma lo que haya, igual que en YuiBot-MD.
const ns = await import('@innovatorssoft/baileys')
const base = ns.default
const lib = { ...(base && typeof base === 'object' ? base : {}), ...ns }
const makeWASocket = typeof base === 'function' ? base : (ns.makeWASocket ?? base?.default ?? base?.makeWASocket)
const { useMultiFileAuthState, DisconnectReason, Browsers } = lib
if (typeof makeWASocket !== 'function') { console.error(`No encontré makeWASocket en la librería. Exporta: ${Object.keys(ns).slice(0, 30).join(', ')}`); process.exit(1) }
import { crearBot } from './bot.js'

const numero = (process.env.LLAMADAS_NUMERO || '').replace(/\D/g, '')
const permitidos = (process.env.LLAMADAS_PERMITIDOS || '').split(',').map(n => n.replace(/\D/g, '')).filter(Boolean)
const carpetaAuth = process.env.AUTH_DIR?.trim() || './auth'

if (!numero) { console.error('Falta LLAMADAS_NUMERO (el número del bot, con código de país y sin +).'); process.exit(1) }

async function conectar() {
  const { state, saveCreds } = await useMultiFileAuthState(carpetaAuth)
  const sock = makeWASocket({ auth: state, printQRInTerminal: false, browser: Browsers.ubuntu('YuiLlamadas'), logger: pino({ level: 'silent' }) })
  sock.ev.on('creds.update', saveCreds)

  if (!sock.authState.creds.registered) {
    // El código sale en los logs: WhatsApp > Dispositivos vinculados > Vincular con el número de teléfono.
    setTimeout(async () => {
      try {
        // La librería trae por defecto el código "INOVATOR", que tiene I y O: WhatsApp no los acepta (usa 0 y 1) y falla al vincular.
        // Se pide uno propio, al azar, con letras que sí valen (sin 0, I, O ni U).
        const alfabeto = '123456789ABCDEFGHJKLMNPQRSTVWXYZ'
        // CODIGO_VINCULACION fija el código (8 letras válidas) para poder tenerlo listo: cada intento dura ~2 min y se renueva solo.
        const fijo = (process.env.CODIGO_VINCULACION || '').toUpperCase()
        const codigo = new RegExp(`^[${alfabeto}]{8}$`).test(fijo) ? fijo : Array.from({ length: 8 }, () => alfabeto[Math.floor(Math.random() * alfabeto.length)]).join('')
        console.log(`\n🔑 Código de vinculación: ${await sock.requestPairingCode(numero, codigo)}\n`)
      } catch (error) { console.error(`No pude pedir el código: ${error.message}`) }
    }, 3000)
  }

  const bot = crearBot({ sock, permitidos })
  sock.ev.on('messages.upsert', ({ messages, type }) => {
    if (type !== 'notify') return
    for (const m of messages) bot.manejarMensaje(m).catch(error => console.error(`mensaje: ${error.message}`))
  })
  sock.ev.on('call.incoming', sesion => bot.alLlegarLlamada(sesion).catch(error => console.error(`llamada entrante: ${error.message}`)))

  sock.ev.on('connection.update', ({ connection, lastDisconnect }) => {
    console.log(`connection.update: ${connection || '-'}${lastDisconnect ? ` (código ${lastDisconnect.error?.output?.statusCode}, ${lastDisconnect.error?.message})` : ''}`)
    if (connection === 'open') console.log('✅ YuiLlamadas conectada')
    if (connection === 'close') {
      const codigo = lastDisconnect?.error?.output?.statusCode
      if (codigo === DisconnectReason.loggedOut) {
        // Sesión inválida o cerrada desde el teléfono: se borra y se empieza limpia (nuevo código), sin caerse en bucle.
        let recienVinculada = false
        try { recienVinculada = Date.now() - Number(fs.readFileSync(marca, 'utf8')) < 5 * 60 * 1000 } catch {}
        if (recienVinculada) {
          console.error('⚠️ La librería de llamadas rechazó la sesión creada con Yui-Bails (no son compatibles). Me detengo sin borrar nada.')
          return setInterval(() => {}, 1 << 30)
        }
        console.error('Sesión cerrada o inválida: se borra y se pide un código nuevo.')
        // Solo el contenido: la carpeta es el punto de montaje del volumen y no se puede borrar.
        for (const f of fs.readdirSync(carpetaAuth)) fs.rmSync(`${carpetaAuth}/${f}`, { recursive: true, force: true })
        return setTimeout(conectar, 8000)
      }
      console.log(`Conexión cerrada (${codigo}); reconectando…`)
      setTimeout(conectar, 4000)
    }
  })
}

const marca = `${carpetaAuth}/.vinculado-con-yui`
;(async () => {
  if (!yaVinculado(carpetaAuth)) {
    await vincular({ carpeta: carpetaAuth, numero, codigoFijo: process.env.CODIGO_VINCULACION })
    fs.writeFileSync(marca, String(Date.now()))
  }
  await conectar()
})().catch(error => { console.error(error); process.exit(1) })

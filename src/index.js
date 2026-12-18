// YuiLlamadas: conexión a WhatsApp con la librería que trae llamadas de voz (@innovatorssoft/baileys, MIT).
import pino from 'pino'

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
      try { console.log(`\n🔑 Código de vinculación: ${await sock.requestPairingCode(numero)}\n`) } catch (error) { console.error(`No pude pedir el código: ${error.message}`) }
    }, 3000)
  }

  const bot = crearBot({ sock, permitidos })
  sock.ev.on('messages.upsert', ({ messages, type }) => {
    if (type !== 'notify') return
    for (const m of messages) bot.manejarMensaje(m).catch(error => console.error(`mensaje: ${error.message}`))
  })
  sock.ev.on('call.incoming', sesion => bot.alLlegarLlamada(sesion).catch(error => console.error(`llamada entrante: ${error.message}`)))

  sock.ev.on('connection.update', ({ connection, lastDisconnect }) => {
    if (connection === 'open') console.log('✅ YuiLlamadas conectada')
    if (connection === 'close') {
      const codigo = lastDisconnect?.error?.output?.statusCode
      if (codigo === DisconnectReason.loggedOut) { console.error('Sesión cerrada desde el teléfono: borra la carpeta de sesión y vincula de nuevo.'); process.exit(1) }
      console.log(`Conexión cerrada (${codigo}); reconectando…`)
      setTimeout(conectar, 4000)
    }
  })
}

conectar().catch(error => { console.error(error); process.exit(1) })

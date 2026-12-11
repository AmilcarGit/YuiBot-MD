// Código Oficial de YuiBot-MD.by AmilcarGit
import pino from 'pino'
import fs from 'fs'
import ajustes from '../ajustes.js'
import { procesar } from './cerebro.js'
import { eventosGrupo } from './grupos.js'
import { cargarLibreria, esChaty } from './libreria.js'
import { adaptarSocketChaty } from './chaty.js'
import { escucharEtiquetas } from './etiquetas.js'

const registro = pino({ level: 'silent' })
const MAX_CODIGOS = 3

export async function conectar(opciones) {
  const { carpeta, numero = null, qr = false, alCodigo, alError, alAbrir, alSalir } = opciones
  // Se conserva entre reconexiones porque `opciones` es el mismo objeto.
  const estado = (opciones.estado ??= { intentos: 0, codigos: 0 })

  fs.mkdirSync(carpeta, { recursive: true })
  const { makeWASocket, useMultiFileAuthState, DisconnectReason } = await cargarLibreria()
  const { state, saveCreds } = await useMultiFileAuthState(carpeta)

  // Un sub-bot que nunca se vincula no debe pedir códigos para siempre (cada uno llega al teléfono).
  if (alSalir && numero && !state.creds.registered && estado.codigos >= MAX_CODIGOS) {
    fs.rmSync(carpeta, { recursive: true, force: true })
    alError?.(new Error('No se completó la vinculación. Pide un código nuevo.'))
    return alSalir()
  }

  const sock = makeWASocket({
    auth: state,
    logger: registro,
    browser: ['Ubuntu', 'Chrome', '22.04.4'],
    printQRInTerminal: qr,
    markOnlineOnConnect: false
  })
  if (esChaty()) adaptarSocketChaty(sock)

  if (!state.creds.registered && numero) {
    setTimeout(async () => {
      try {
        const codigo = await sock.requestPairingCode(numero, esChaty() ? process.env.CHATY_CODIGO?.trim() || undefined : undefined)
        estado.codigos++
        console.log(`Código de vinculación (${numero}): ${codigo}`)
        alCodigo?.(codigo)
      } catch (error) {
        console.error(error.message)
        alError?.(error)
      }
    }, 3000)
  }

  // Vigilante: si WhatsApp deja de entregar mensajes sin avisar (conexión "zombi"), se detecta con un ping y se reconecta solo.
  const vida = { mensajes: 0, fallos: 0, reloj: null, ultimo: Date.now() }
  sock.ev.on('messages.upsert', () => { vida.mensajes++; vida.ultimo = Date.now(); vida.fallos = 0 })
  const vigilar = () => {
    clearInterval(vida.reloj)
    vida.reloj = setInterval(async () => {
      try {
        if (typeof sock.query !== 'function') return
        await sock.query({ tag: 'iq', attrs: { to: '@s.whatsapp.net', type: 'get', xmlns: 'w:p' }, content: [{ tag: 'ping', attrs: {} }] }, 20000)
        vida.fallos = 0
        console.log(`💓 ${ajustes.nombre} activo (${carpeta.split(/[\\/]/).pop()}): ${vida.mensajes} mensajes recibidos`)
      } catch (error) {
        vida.fallos++
        console.error(`Vigilante: sin respuesta de WhatsApp (${vida.fallos}/2): ${error.message}`)
        if (vida.fallos >= 2) { clearInterval(vida.reloj); try { sock.end(new Error('Conexión sin respuesta')) } catch { /* ya cerrada */ } }
      }
    }, 5 * 60 * 1000)
    vida.reloj.unref?.()
  }

  const terminar = () => (alSalir ? alSalir() : process.exit(1))

  sock.ev.on('creds.update', saveCreds)
  sock.ev.on('messages.upsert', evento => procesar(sock, evento))
  escucharEtiquetas(sock)
  sock.ev.on('group-participants.update', evento => eventosGrupo(sock, evento).catch(() => {}))

  sock.ev.on('connection.update', ({ connection, lastDisconnect }) => {
    if (connection === 'open') {
      console.log(`${ajustes.nombre} conectado (${carpeta})`)
      estado.intentos = 0
      vigilar()
      alAbrir?.(sock)
      return
    }
    if (connection !== 'close') return
    clearInterval(vida.reloj)

    const codigo = lastDisconnect?.error?.output?.statusCode
    console.log(`Conexión cerrada (${codigo ?? 'sin código'}): ${lastDisconnect?.error?.message || ''}`.trim())

    if (codigo === DisconnectReason.loggedOut) {
      fs.rmSync(carpeta, { recursive: true, force: true })
      return terminar()
    }
    if (codigo === DisconnectReason.connectionReplaced) return terminar()

    // Tras vincular, WhatsApp pide reiniciar la conexión al instante; el resto de fallos espera más cada vez.
    const reinicio = codigo === DisconnectReason.restartRequired
    const espera = reinicio ? 500 : Math.min(1500 * 2 ** estado.intentos++, 60000)
    setTimeout(() => {
      conectar(opciones).catch(error => console.error(error.message))
    }, espera)
  })

  return sock
}

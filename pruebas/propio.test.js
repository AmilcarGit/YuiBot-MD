// Código Oficial de YuiBot-MD.by AmilcarGit
import test from 'node:test'
import assert from 'node:assert/strict'
import { habilidades } from '../nucleo/cargador.js'
import { procesar } from '../nucleo/cerebro.js'

const mensaje = (texto, extra = {}) => ({ key: { remoteJid: '51999@s.whatsapp.net', fromMe: true, id: 'ID' + Math.random(), ...extra }, message: { conversation: texto } })

test('el número vinculado puede usar el bot desde su teléfono, sin contestarse a sí mismo', async () => {
  const vistos = []
  habilidades.set('eco', { nombre: 'eco', categoria: 'general', ayuda: 'x', ejecutar: async (_s, _m, ctx) => { vistos.push({ dueno: ctx.esDueno, numero: ctx.numero }) } })
  const enviados = []
  const sock = { user: { id: '51888:7@s.whatsapp.net' }, sendMessage: async (j, c) => { const r = { key: { id: 'BOT1' } }; enviados.push(c); return r } }
  await procesar(sock, { type: 'notify', messages: [mensaje('hola sin prefijo')] })
  assert.equal(vistos.length, 0) // sin prefijo: se ignora
  await procesar(sock, { type: 'notify', messages: [mensaje('.eco')] })
  assert.deepEqual(vistos, [{ dueno: true, numero: '51888' }]) // comando propio: cuenta como dueño y con el número del bot
  // Lo que el bot mismo envió no se vuelve a procesar aunque empiece con prefijo.
  await sock.sendMessage('x', { text: '.eco' })
  await procesar(sock, { type: 'notify', messages: [{ key: { remoteJid: 'x', fromMe: true, id: 'BOT1' }, message: { conversation: '.eco' } }] })
  assert.equal(vistos.length, 1)
})

test('por privado solo se atiende .serbot a los demás (sin IA); el dueño lo usa todo y los grupos siguen igual', async () => {
  const vistos = []
  for (const n of ['eco2', 'serbot']) habilidades.set(n, { nombre: n, categoria: 'general', ayuda: 'x', ejecutar: async (_s, _m, ctx) => { vistos.push(`${ctx.esDueno ? 'dueno' : 'otro'}:${n}`) } })
  const sock = { user: { id: '51888:7@s.whatsapp.net' }, sendMessage: async () => ({ key: { id: 'B' } }), groupMetadata: async () => ({ participants: [], subject: 'g' }) }
  const de = (jid, texto, quien) => ({ key: { remoteJid: jid, fromMe: false, id: 'I' + Math.random(), participant: quien }, message: { conversation: texto } })
  const priv = '51777@s.whatsapp.net'
  for (const t of ['.eco2', '.serbot', 'hola yui, ¿cómo estás?']) await procesar(sock, { type: 'notify', messages: [de(priv, t)] })
  assert.deepEqual(vistos, ['otro:serbot'])
  await procesar(sock, { type: 'notify', messages: [{ key: { remoteJid: '51888@s.whatsapp.net', fromMe: true, id: 'D1' }, message: { conversation: '.eco2' } }] })
  assert.deepEqual(vistos, ['otro:serbot', 'dueno:eco2'])
  await procesar(sock, { type: 'notify', messages: [de('120363@g.us', '.eco2', priv)] })
  assert.equal(vistos.at(-1), 'otro:eco2')
})

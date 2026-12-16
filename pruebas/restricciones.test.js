// Código Oficial de YuiBot-MD.by AmilcarGit
import test from 'node:test'
import assert from 'node:assert/strict'
import { banear, decidirAcceso, dejarHablar, perdonarBaneo, silenciar } from '../nucleo/restricciones.js'
import { esLimite, protegerEnvio } from '../nucleo/limite.js'
import mute from '../habilidades/grupo/mute.js'
import ban from '../habilidades/dueno/ban.js'
import banchat from '../habilidades/dueno/banchat.js'

const base = { esDueno: false, esAdmin: false, grupo: true, usuario: {}, chat: {}, numero: '51999', esComando: true }

test('acceso: baneado, chat baneado, silenciado y dueño', () => {
  assert.equal(decidirAcceso(base).accion, 'seguir')
  const u = {}; banear(u, 'spam', '519')
  const a = decidirAcceso({ ...base, usuario: u })
  assert.equal(a.accion, 'avisar'); assert.equal(a.motivo, 'spam')
  assert.equal(decidirAcceso({ ...base, usuario: u }).accion, 'ignorar') // ya se le avisó
  assert.equal(decidirAcceso({ ...base, usuario: u, esComando: false }).accion, 'ignorar')
  assert.equal(decidirAcceso({ ...base, usuario: u, esDueno: true }).accion, 'seguir')
  assert.equal(decidirAcceso({ ...base, chat: { baneado: true } }).accion, 'ignorar')
  assert.equal(decidirAcceso({ ...base, chat: { baneado: true }, esDueno: true }).accion, 'seguir')
  const c = {}; silenciar(c, '51999')
  assert.equal(decidirAcceso({ ...base, chat: c }).accion, 'borrar')
  assert.equal(decidirAcceso({ ...base, chat: c, esAdmin: true }).accion, 'seguir')
  assert.equal(dejarHablar(c, '51999'), true); assert.equal(dejarHablar(c, '51999'), false)
  assert.equal(perdonarBaneo(u), true); assert.equal(perdonarBaneo(u), false)
})

test('límite: pausa los envíos tras un 429 y vuelve cuando pasa la pausa', async () => {
  assert.ok(esLimite({ output: { statusCode: 429 } })); assert.ok(esLimite(new Error('rate-overlimit'))); assert.ok(!esLimite(new Error('otro')))
  let llamadas = 0; let falla = true
  const sock = { sendMessage: async () => { llamadas++; if (falla) throw Object.assign(new Error('rate-overlimit'), {}); return { ok: 1 } } }
  protegerEnvio(sock, 'test', 40); protegerEnvio(sock, 'test', 40) // la segunda vez no vuelve a envolver
  assert.equal(await sock.sendMessage('a', {}), null)
  falla = false
  assert.equal(await sock.sendMessage('a', {}), null); assert.equal(llamadas, 1) // en pausa: ni lo intenta
  await new Promise(r => setTimeout(r, 60))
  assert.deepEqual(await sock.sendMessage('a', {}), { ok: 1 })
  const otro = { sendMessage: async () => { throw new Error('distinto') } }
  protegerEnvio(otro); await assert.rejects(otro.sendMessage(), /distinto/)
})

test('comandos: ban por número, banchat y mute con mención', async () => {
  const dichos = []; const enviados = []
  const chat = {}
  const ctx = { args: ['51911111111', 'mucho', 'spam'], prefijo: '.', numero: '51910227479', grupo: false, jid: '51910227479@s.whatsapp.net', chat, comando: 'ban', responder: async t => dichos.push(t), enviar: async c => enviados.push(c) }
  await ban.ejecutar({}, { message: {} }, ctx)
  assert.match(dichos[0], /\+51911111111/)
  await ban.ejecutar({}, { message: {} }, { ...ctx, args: ['51910227479'] })
  assert.match(dichos[1], /No puedo banear al dueño/)
  await banchat.ejecutar({}, {}, ctx); assert.equal(chat.baneado, true)
  await banchat.ejecutar({}, {}, { ...ctx, args: ['off'] }); assert.equal(chat.baneado, undefined)
  const sock = { groupMetadata: async () => ({ participants: [{ id: '51922222222@s.whatsapp.net', phoneNumber: '51922222222@s.whatsapp.net' }, { id: '51933333333@s.whatsapp.net', admin: 'admin' }] }), user: { id: '1@s.whatsapp.net' } }
  const g = { ...ctx, grupo: true, jid: '1@g.us', args: [], comando: 'mute' }
  const mensaje = id => ({ message: { extendedTextMessage: { text: 'x', contextInfo: { mentionedJid: [id] } } } })
  await mute.ejecutar(sock, mensaje('51922222222@s.whatsapp.net'), g)
  assert.ok(chat.silenciados['51922222222']); assert.match(enviados.at(-1).text, /silenciado/)
  await mute.ejecutar(sock, mensaje('51933333333@s.whatsapp.net'), g)
  assert.match(dichos.at(-1), /admins ni al dueño/)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { EventEmitter } from 'node:events'
import { crearLimites, duracionLlamada, leerComando, permitido, MAX_POR_HORA } from '../src/limites.js'
import { crearBot } from '../src/bot.js'
import { buscar } from '../src/musica.js'

test('límites: una llamada por persona, pausa y tope por hora', () => {
  const l = crearLimites(); const t0 = 1_000_000
  assert.equal(l.puedeLlamar('a', t0), null)
  l.empezar('a', 'c1', t0)
  assert.match(l.puedeLlamar('a', t0 + 1000), /Ya tienes una llamada/)
  l.terminar('a')
  assert.match(l.puedeLlamar('a', t0 + 5000), /Espera un minuto/)
  assert.equal(l.puedeLlamar('a', t0 + 61_000), null)
  const m = crearLimites()
  for (let i = 0; i < MAX_POR_HORA; i++) { m.empezar('b', `c${i}`, t0 + i * 61_000); m.terminar('b') }
  assert.match(m.puedeLlamar('b', t0 + MAX_POR_HORA * 61_000), /Máximo/)
  const n = crearLimites(); ['x', 'y', 'z'].forEach(j => n.empezar(j, j, t0))
  assert.match(n.puedeLlamar('w', t0), /ocupada/)
})

test('comandos, permisos y duración', () => {
  assert.deepEqual(leerComando('.play osuna  hola'), { cmd: 'play', texto: 'osuna hola' })
  assert.equal(leerComando('hola'), null)
  assert.equal(permitido('51999@s.whatsapp.net', []), true)
  assert.equal(permitido('51999:3@s.whatsapp.net', ['51999']), true)
  assert.equal(permitido('51888@s.whatsapp.net', ['51999']), false)
  assert.equal(duracionLlamada(5), 30_000); assert.equal(duracionLlamada(100000), 600_000)
})

function mundo({ permitidos = [] } = {}) {
  const enviados = []; const llamadas = []; const borrados = []
  const sock = {
    sendMessage: async (jid, c) => { enviados.push([jid, c.text]) },
    initiateCall: async (jid, o) => { const e = new EventEmitter(); e.callId = `call${llamadas.length}`; llamadas.push({ jid, o, e }); return e },
    endCall: async () => {}
  }
  const musica = { buscar: async () => ({ url: 'https://youtu.be/x', titulo: 'Cumbia', segundos: 200 }), bajarAudio: async () => ({ archivo: '/tmp/a.mp3' }) }
  const bot = crearBot({ sock, permitidos, musica, borrar: f => borrados.push(f) })
  const msg = (texto, extra = {}) => ({ key: { remoteJid: '51999@s.whatsapp.net', ...extra }, message: { conversation: texto } })
  return { bot, enviados, llamadas, borrados, msg }
}

test('.play busca, baja y llama a quien lo pidió; al terminar limpia', async () => {
  const w = mundo()
  await w.bot.manejarMensaje(w.msg('.play cumbia'))
  assert.equal(w.llamadas.length, 1)
  assert.equal(w.llamadas[0].jid, '51999@s.whatsapp.net'); assert.equal(w.llamadas[0].o.audioSource, '/tmp/a.mp3'); assert.equal(w.llamadas[0].o.durationMs, 200_000)
  assert.equal(w.bot.limites.activas(), 1)
  await w.bot.manejarMensaje(w.msg('.play otra'))
  assert.equal(w.llamadas.length, 1) // segunda petición rechazada
  w.llamadas[0].e.emit('ended', 'ok'); w.llamadas[0].e.emit('ended', 'ok')
  assert.equal(w.bot.limites.activas(), 0); assert.deepEqual(w.borrados, ['/tmp/a.mp3'])
})

test('ignora grupos y propios; respeta la lista de permitidos; nunca llama a un número escrito en el texto', async () => {
  const w = mundo({ permitidos: ['51111'] })
  await w.bot.manejarMensaje(w.msg('.play x', { remoteJid: '1@g.us' }))
  await w.bot.manejarMensaje(w.msg('.play x', { fromMe: true }))
  await w.bot.manejarMensaje(w.msg('.play x'))
  assert.equal(w.llamadas.length, 0); assert.match(w.enviados.at(-1)[1], /privado/)
  const v = mundo()
  await v.bot.manejarMensaje(v.msg('.play llama al 51777000111'))
  assert.equal(v.llamadas[0].jid, '51999@s.whatsapp.net')
})

test('si la descarga falla avisa sin llamar', async () => {
  const w = mundo(); w.bot = crearBot({ sock: { sendMessage: async (j, c) => { w.enviados.push([j, c.text]) }, initiateCall: async () => { throw new Error('x') }, endCall: async () => {} }, musica: { buscar: async () => { throw new Error('caída') }, bajarAudio: async () => {} }, borrar: () => {} })
  await w.bot.manejarMensaje(w.msg('.play algo'))
  assert.match(w.enviados.at(-1)[1], /No pude hacer la llamada/); assert.equal(w.bot.limites.activas(), 0)
})

test('buscar lee el primer video de Zorvyn', async () => {
  const pedir = async () => new Response(JSON.stringify({ status: true, data: [{ type: 'channel' }, { type: 'video', url: 'https://youtube.com/watch?v=a', title: 'San Lucas', seconds: 229 }] }))
  assert.deepEqual(await buscar('san lucas', pedir), { url: 'https://youtube.com/watch?v=a', titulo: 'San Lucas', segundos: 229 })
})

test('convertir pide a ffmpeg solo audio liviano de máximo 10 minutos y falla con claridad', async () => {
  const { convertir } = await import('../src/musica.js')
  let args
  const ok = (cmd, a, o, cb) => { args = a; fs.writeFileSync(a.at(-1), 'x'); cb(null) }
  const salida = path.join(os.tmpdir(), `t-${Date.now()}.mp3`)
  await convertir('http://x/a', salida, ok)
  fs.rmSync(salida, { force: true })
  assert.ok(args.includes('-vn') && args.includes('600') && args.includes('-ac'))
  await assert.rejects(convertir('http://x/a', salida, (c, a, o, cb) => cb(new Error('boom\nmás'))), /No pude preparar el audio: boom/)
})

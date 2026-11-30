// Código Oficial de YuiBot-MD.by AmilcarGit
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { componerMusica, estiloDe, NOMBRES_MUSICA, ESTILOS_MUSICA } from '../nucleo/musica.js'
import { infoAnimacion, repetirAnimacion, sinMezcla } from '../nucleo/webpAnim.js'
import { hayFfmpeg, latidoDeSticker, aPng } from '../nucleo/stickers.js'
import audio, { esAudioPropio, guiaAudio, leerOpcionesAudio, listaEstilos, planDeDuracion } from '../habilidades/stickers/audio.js'
import { procesar } from '../nucleo/cerebro.js'
import { esperar, esperaDe, _vaciarEsperas } from '../nucleo/esperas.js'
import { usuario } from '../nucleo/memoria.js'
import { aOpus, duracion } from '../nucleo/stickers.js'
import ytmp3 from '../habilidades/descargas/ytmp3.js'

test('hay 6 estilos de música y se reconocen por nombre o alias', () => {
  assert.equal(NOMBRES_MUSICA.length, 6)
  assert.equal(estiloDe('LoFi'), 'lofi'); assert.equal(estiloDe('anime'), 'kawaii'); assert.equal(estiloDe('8bit'), 'retro')
  assert.equal(estiloDe('suspenso'), 'misterio'); assert.equal(estiloDe('hola'), null)
})

test('la música es un WAV válido, dura lo pedido y es igual para la misma semilla', () => {
  for (const estilo of NOMBRES_MUSICA) {
    const a = componerMusica({ estilo, segundos: 4, semilla: 99 })
    assert.equal(a.wav.toString('ascii', 0, 4), 'RIFF'); assert.equal(a.wav.toString('ascii', 8, 12), 'WAVE')
    assert.equal(a.wav.length, 44 + Math.floor(4 * 32000) * 2, estilo)
    let pico = 0; for (let i = 44; i < a.wav.length; i += 2) pico = Math.max(pico, Math.abs(a.wav.readInt16LE(i)))
    assert.ok(pico > 5000 && pico <= 32767, `${estilo} pico ${pico}`)
    assert.deepEqual(componerMusica({ estilo, segundos: 4, semilla: 99 }).wav, a.wav)
  }
  assert.notDeepEqual(componerMusica({ estilo: 'kawaii', segundos: 4, semilla: 1 }).wav, componerMusica({ estilo: 'kawaii', segundos: 4, semilla: 2 }).wav)
})

test('tempo lento/rápido cambia el ritmo', () => {
  assert.equal(componerMusica({ estilo: 'lofi', segundos: 2, tempo: 0.8 }).bpm, ESTILOS_MUSICA.lofi.bpm * 0.8)
  assert.equal(componerMusica({ estilo: 'lofi', segundos: 2, tempo: 1.25 }).bpm, ESTILOS_MUSICA.lofi.bpm * 1.25)
})

test('leerOpcionesAudio: estilo, segundos, tempo y nombre de pack en cualquier orden', () => {
  assert.deepEqual(leerOpcionesAudio([]), { estilo: null, segundos: null, tempo: 1, lista: false, cancelar: false, desde: null, hasta: null, nombrePack: '' })
  const o = leerOpcionesAudio(['15', 'lento', 'kawaii', 'Mi', 'Pack'])
  assert.equal(o.estilo, 'kawaii'); assert.equal(o.segundos, 15); assert.equal(o.tempo, 0.8); assert.equal(o.nombrePack, 'Mi Pack')
  assert.equal(leerOpcionesAudio(['99']).segundos, 30); assert.equal(leerOpcionesAudio(['1']).segundos, 3)
  assert.equal(leerOpcionesAudio(['lista']).lista, true)
})

test('planDeDuracion: fijo dura lo pedido; animado repite sin pasar del peso ni de 30 s', () => {
  assert.deepEqual(planDeDuracion({ animado: false }, null), { vueltas: 1, segundos: 10 })
  assert.equal(planDeDuracion({ animado: false }, 20).segundos, 20)
  const a = planDeDuracion({ animado: true, ms: 2000, bytes: 150 * 1024 }, null)
  assert.equal(a.vueltas, 4); assert.equal(a.segundos, 8)
  assert.equal(planDeDuracion({ animado: true, ms: 2000, bytes: 600 * 1024 }, 20).vueltas, 1) // pesado: no se repite
  assert.ok(planDeDuracion({ animado: true, ms: 1000, bytes: 10 * 1024 }, 30).segundos <= 30)
})

test('guías: .audio explica el uso y lista los estilos', () => {
  const g = guiaAudio('.'); for (const t of [/\.audio/, /kawaii/, /lento/, /15/]) assert.match(g, t)
  const l = listaEstilos('.'); for (const k of NOMBRES_MUSICA) assert.match(l, new RegExp(k))
})

test('.audio sin sticker muestra la guía y .audio lista los estilos; .mp3 sigue siendo de YouTube', async () => {
  const dichos = []
  const ctx = args => ({ args, prefijo: '.', jid: 'x@s.whatsapp.net', numero: '1', responder: t => dichos.push(t) })
  await audio.ejecutar({}, { message: { conversation: '.audio' }, key: {} }, ctx([]))
  assert.match(dichos.at(-1), /🎶/); assert.match(dichos.at(-1), /Responde a un sticker/)
  await audio.ejecutar({}, { message: { conversation: '.audio lista' }, key: {} }, ctx(['lista']))
  assert.match(dichos.at(-1), /🎼/); assert.match(dichos.at(-1), /\.audio kawaii/)
  assert.ok(ytmp3.alias.includes('mp3')); assert.ok(!ytmp3.alias.includes('audio'))
})

test('WebP animado: se lee la duración, se repite y se marca sin mezcla (ffmpeg real)', async t => {
  if (!(await hayFfmpeg())) return t.skip('sin ffmpeg')
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'yui-a-'))
  const f = path.join(dir, 'a.webp')
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc2=s=128x128:r=10:d=2', '-loop', '0', '-c:v', 'libwebp', '-q:v', '40', f])
  const w = fs.readFileSync(f)
  const i = infoAnimacion(w); assert.equal(i.animado, true); assert.equal(i.cuadros, 20); assert.equal(i.ms, 2000)
  const r = repetirAnimacion(w, 3); assert.deepEqual({ ...infoAnimacion(r) }, { animado: true, ms: 6000, cuadros: 60 })
  assert.equal(repetirAnimacion(w, 1), w)
  assert.equal(infoAnimacion(sinMezcla(r)).cuadros, 60)
  const fijo = path.join(dir, 'f.webp')
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc2=s=128x128', '-frames:v', '1', fijo])
  assert.equal(infoAnimacion(fs.readFileSync(fijo)).animado, false)
})

test('sticker fijo → animación que baila al ritmo, liviana y válida (ffmpeg real)', async t => {
  if (!(await hayFfmpeg())) return t.skip('sin ffmpeg')
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'yui-b-'))
  const fijo = path.join(dir, 'f.webp')
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=red:s=512x512', '-frames:v', '1', fijo])
  const w = sinMezcla(await latidoDeSticker(await aPng(fs.readFileSync(fijo)), 3, 100))
  const i = infoAnimacion(w)
  assert.equal(i.animado, true); assert.ok(i.ms >= 2500 && i.ms <= 3200, `${i.ms} ms`); assert.ok(w.length < 950 * 1024)
})

test('opciones de .audio: tramo, cancelar y segundos', () => {
  const o = leerOpcionesAudio(['5-12', 'rapido', '20']); assert.equal(o.desde, 5); assert.equal(o.hasta, 12); assert.equal(o.tempo, 1.25); assert.equal(o.segundos, 20)
  assert.equal(leerOpcionesAudio(['cancelar']).cancelar, true)
})

test('planDeDuracion con audio propio cubre todo el audio (redondea hacia arriba) sin pasar del peso', () => {
  assert.equal(planDeDuracion({ animado: true, ms: 2000, bytes: 100 * 1024 }, 5, { cubrir: true }).vueltas, 3)
  assert.equal(planDeDuracion({ animado: true, ms: 2000, bytes: 100 * 1024 }, 5).vueltas, 3) // redondeo normal: 2.5 → 3
  assert.equal(planDeDuracion({ animado: true, ms: 2000, bytes: 100 * 1024 }, 4.2, { cubrir: true }).vueltas, 3)
  assert.equal(planDeDuracion({ animado: true, ms: 2000, bytes: 480 * 1024 }, 20, { cubrir: true }).vueltas, 1) // pesa casi el límite: no se repite
  assert.equal(planDeDuracion({ animado: false }, 1, { cubrir: true }).segundos, 2) // mínimo 2 s
})

test('esAudioPropio: solo el audio/nota de voz/video del propio mensaje continúa la espera', () => {
  const key = { remoteJid: 'g@g.us', id: 'A1', participant: '51111@s.whatsapp.net' }
  assert.equal(esAudioPropio({ key, message: { audioMessage: { mimetype: 'audio/ogg' } } }), true)
  assert.equal(esAudioPropio({ key, message: { videoMessage: { mimetype: 'video/mp4' } } }), true)
  assert.equal(esAudioPropio({ key, message: { conversation: 'hola' } }), false)
  assert.equal(esAudioPropio({ key, message: { imageMessage: {} } }), false)
  // Un texto que RESPONDE a un audio no cuenta.
  assert.equal(esAudioPropio({ key, message: { extendedTextMessage: { text: 'x', contextInfo: { stanzaId: 'Z', quotedMessage: { audioMessage: {} } } } } }), false)
})

test('varios usuarios a la vez: cada audio completa SU sticker y no se cruzan; otro bot no lo toma', async () => {
  _vaciarEsperas()
  const enviados = []
  const sock = { user: { id: '51000:1@s.whatsapp.net' }, sendMessage: async (j, c) => { enviados.push(c); return { key: { id: 'B' + enviados.length } } } }
  const otro = { user: { id: '51222:1@s.whatsapp.net' }, sendMessage: async () => ({ key: { id: 'x' } }) }
  const msg = (quien, id, extra) => ({ key: { remoteJid: 'grupo@g.us', participant: `${quien}@s.whatsapp.net`, id }, message: extra })
  const recibidos = []
  const dejar = (quien, nombre) => esperar(sock, msg(quien, 'cmd' + quien, { conversation: '.audio' }), { sticker: nombre, acepta: esAudioPropio, alRecibir: async c => { recibidos.push({ de: c.numero, sticker: nombre }) } })
  dejar('51111', 'sticker-de-Ana'); dejar('51333', 'sticker-de-Luis')
  const audio = (quien, id) => msg(quien, id, { audioMessage: { mimetype: 'audio/ogg', seconds: 5 } })
  // Un tercero que no pidió nada: su audio se ignora (nadie responde).
  assert.equal(esperaDe(sock, audio('51555', 'a0')), null)
  // Luis manda su audio primero, luego Ana, y también a la vez.
  await Promise.all([procesar(sock, { type: 'notify', messages: [audio('51333', 'a1')] }), procesar(sock, { type: 'notify', messages: [audio('51111', 'a2')] })])
  assert.deepEqual(recibidos.sort((a, b) => a.de.localeCompare(b.de)), [{ de: '51111', sticker: 'sticker-de-Ana' }, { de: '51333', sticker: 'sticker-de-Luis' }])
  // Ya se usaron: un segundo audio no repite nada.
  await procesar(sock, { type: 'notify', messages: [audio('51111', 'a3')] })
  assert.equal(recibidos.length, 2)
  // Otro bot (sub-bot) no toma la espera de este.
  dejar('51111', 'otra'); assert.equal(esperaDe(otro, audio('51111', 'a4')), null)
  // Vencida: no se usa.
  esperar(sock, msg('51999', 'c', { conversation: '.audio' }), { sticker: 'x', acepta: esAudioPropio, alRecibir: async () => recibidos.push('mal') }, -1)
  assert.equal(esperaDe(sock, audio('51999', 'a5')), null)
  _vaciarEsperas()
})

test('.audio exige estar registrado (con sticker citado)', async () => {
  const dichos = []
  const u = usuario('51777'); u.registrado = false
  const m = { key: { remoteJid: 'x@s.whatsapp.net', id: 'S1' }, message: { extendedTextMessage: { text: '.audio', contextInfo: { stanzaId: 'ST', quotedMessage: { stickerMessage: { mimetype: 'image/webp' } } } } } }
  await audio.ejecutar({}, m, { args: [], prefijo: '.', jid: 'x@s.whatsapp.net', numero: '51777', usuario: u, responder: t => dichos.push(t) })
  assert.match(dichos.at(-1), /registrar/i)
})

test('el audio se ajusta justo a la duración del sticker, con entrada y salida suaves (ffmpeg real)', async t => {
  if (!(await hayFfmpeg())) return t.skip('sin ffmpeg')
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'yui-c-'))
  const f = path.join(dir, 'a.ogg')
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=f=440:d=3', '-c:a', 'libopus', f])
  const corto = await aOpus(fs.readFileSync(f), 6, 48, { volumen: true, fundido: 0.2, ajustar: true }) // el audio dura 3 s y el sticker 6: se rellena
  assert.ok(Math.abs((await duracion(corto)) - 6) < 0.15, 'rellena con silencio hasta 6 s')
  const largo = await aOpus(fs.readFileSync(f), 2, 48, { volumen: true, fundido: 0.2, ajustar: true }) // el sticker dura menos: se recorta
  assert.ok(Math.abs((await duracion(largo)) - 2) < 0.15, 'recorta a 2 s')
})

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
import audio, { guiaAudio, leerOpcionesAudio, listaEstilos, planDeDuracion } from '../habilidades/stickers/audio.js'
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
  assert.deepEqual(leerOpcionesAudio([]), { estilo: null, segundos: null, tempo: 1, lista: false, nombrePack: '' })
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

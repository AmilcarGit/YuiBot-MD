// Código Oficial de YuiBot-MD.by AmilcarGit
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { aWebp, aOpus, hayFfmpeg, esWebp, partirTexto, solicitanteDe, firmaSticker, duracion } from '../nucleo/stickers.js'
import { leerOpciones } from '../habilidades/stickers/saudio.js'

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'yui-o-'))
const ff = (...a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a])
const video = () => { const f = path.join(dir, 'v.mp4'); ff('-f', 'lavfi', '-i', 'testsrc=s=640x480:r=25', '-f', 'lavfi', '-i', 'sine=f=440:d=6', '-t', '6', '-pix_fmt', 'yuv420p', '-af', 'volume=0.02', f); return fs.readFileSync(f) }
const sinAudio = () => { const f = path.join(dir, 'm.mp4'); ff('-f', 'lavfi', '-i', 'testsrc=s=320x240:r=25', '-t', '2', '-pix_fmt', 'yuv420p', f); return fs.readFileSync(f) }
const nivel = buf => { const f = path.join(dir, 'a.ogg'); fs.writeFileSync(f, buf); const r = spawnSync('ffmpeg', ['-i', f, '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' }); return Number(/max_volume: (-?[\d.]+) dB/.exec(r.stderr)?.[1]) }

test('leerOpciones: texto, tramo, velocidad, rebote, hd y nombre de pack', () => {
  const o = leerOpciones(['hd', '"hola', 'mundo"', '3-10', 'rapido', 'rebote', 'Mi', 'pack'])
  assert.equal(o.texto, 'hola mundo')
  assert.deepEqual([o.desde, o.hasta, o.velocidad, o.rebote, o.hd, o.completo], [3, 10, 1.5, true, true, false])
  assert.equal(o.nombrePack, 'Mi pack')
  assert.equal(leerOpciones(['lento']).velocidad, 0.5)
  assert.match(leerOpciones(['10-5']).error, /menor a mayor/)
  assert.equal(leerOpciones(['Mi', 'pack']).nombrePack, 'Mi pack')
})

test('partirTexto: líneas cortas y máximo 4', () => {
  assert.deepEqual(partirTexto('hola'), ['hola'])
  assert.ok(partirTexto('una frase bastante larga para un sticker cuadrado de whatsapp muy largo de verdad').length <= 4)
  assert.ok(partirTexto('una frase bastante larga para un sticker').every(l => l.length <= 20))
})

test('solicitanteDe: nombre registrado, nombre de WhatsApp o número', () => {
  assert.equal(solicitanteDe({ usuario: { nombre: 'Ana' }, numero: '519' }, { pushName: 'X' }), 'Ana')
  assert.equal(solicitanteDe({ usuario: {}, numero: '51912345678' }, { pushName: 'Luis' }), 'Luis')
  assert.equal(solicitanteDe({ usuario: {}, numero: '51912345678' }, {}), '+51912345678')
  assert.equal(solicitanteDe({}, {}), 'Usuario')
})

test('firmaSticker con pack propio muestra quién lo pidió', () => {
  const f = firmaSticker({ bot: 'Yui', solicitante: 'Luis', pack: 'Mi pack' })
  assert.match(f.autor, /Luis/)
})

test('texto, velocidad, tramo y rebote producen WebP válidos', async t => {
  if (!(await hayFfmpeg())) return t.skip('sin ffmpeg')
  const v = video()
  for (const extra of [{ texto: 'hola: "mundo" 100%' }, { velocidad: 1.5, desde: 1 }, { velocidad: 0.5 }, { rebote: true }, { rebote: true, texto: 'ida y vuelta', calidad: 'hd' }]) {
    const info = {}
    const w = await aWebp(v, { animado: true, modo: 'recorte', segundos: 4, info, ...extra })
    assert.ok(esWebp(w), JSON.stringify(extra))
    assert.ok(info.segundos > 0, JSON.stringify(extra))
  }
})

test('el texto realmente se dibuja (cambia la imagen)', async t => {
  if (!(await hayFfmpeg())) return t.skip('sin ffmpeg')
  const v = video()
  const sin = await aWebp(v, { animado: true, segundos: 2 })
  const con = await aWebp(v, { animado: true, segundos: 2, texto: 'HOLA MUNDO' })
  assert.notDeepEqual(sin, con)
})

test('el audio sale al máximo volumen aunque el original suene muy bajito', async t => {
  if (!(await hayFfmpeg())) return t.skip('sin ffmpeg')
  const v = video()
  const normal = await aOpus(v, 5, 48, { volumen: false })
  const fuerte = await aOpus(v, 5, 48)
  assert.ok(nivel(fuerte) > nivel(normal) + 10, `${nivel(normal)} → ${nivel(fuerte)}`)
  assert.ok(nivel(fuerte) <= 0, 'sin pasar de 0 dB (no distorsiona)')
})

test('audio con rebote dura el doble que su mitad y un video sin audio avisa claro', async t => {
  if (!(await hayFfmpeg())) return t.skip('sin ffmpeg')
  const rebote = await aOpus(video(), 4, 48, { rebote: true })
  const d = await duracion(rebote)
  assert.ok(d > 3 && d <= 4.3, `dura ${d}`)
  await assert.rejects(aOpus(sinAudio(), 2), /No encontré audio/)
})

test('guía de .saudio: usa el estilo del tema, muestra los extras y los segundos reales', async () => {
  const { guiaSaudio } = await import('../habilidades/stickers/saudio.js')
  const { SEG_SONIDO, SEG_HD } = await import('../nucleo/stickers.js')
  const g = guiaSaudio('.')
  for (const t of [/Sticker con sonido/, /\.saudio hd/, /"tu texto"/, /5-12/, /rebote/, /MiPack/, /máximo/]) assert.match(g, t)
  assert.match(g, new RegExp(`Hasta ${SEG_SONIDO} s`))
  assert.match(g, new RegExp(`${SEG_HD} s en hd`))
  assert.doesNotMatch(g, /15 segundos/)
})

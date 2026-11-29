// Código Oficial de YuiBot-MD.by AmilcarGit
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { aWebp, hayFfmpeg, esWebp } from '../nucleo/stickers.js'

// Video de ruido: el peor caso para el peso del sticker.
const ruido = seg => {
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'yui-r-')), 'r.mp4')
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', `nullsrc=s=480x854:r=25,geq=random(1)*255:128:128`, '-t', String(seg), '-pix_fmt', 'yuv420p', '-b:v', '1500k', f])
  return fs.readFileSync(f)
}

test('un video pesado nunca falla: se acorta y avisa la duración usada', async t => {
  if (!(await hayFfmpeg())) return t.skip('sin ffmpeg')
  const info = {}
  const w = await aWebp(ruido(15), { animado: true, modo: 'recorte', segundos: 15, info })
  assert.ok(esWebp(w))
  assert.ok(w.length <= 950 * 1024, `pesa ${w.length}`)
  assert.ok(info.segundos > 0 && info.segundos <= 15)
})

test('un video liviano mantiene toda su duración y el modo hd también funciona', async t => {
  if (!(await hayFfmpeg())) return t.skip('sin ffmpeg')
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'yui-r-')), 'v.mp4')
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc=s=640x480:r=25', '-t', '4', '-pix_fmt', 'yuv420p', f])
  const video = fs.readFileSync(f)
  const normal = {}; const alta = {}
  const a = await aWebp(video, { animado: true, segundos: 4, info: normal })
  const b = await aWebp(video, { animado: true, segundos: 4, calidad: 'hd', info: alta })
  assert.equal(normal.segundos, 4)
  assert.equal(alta.segundos, 4)
  assert.ok(b.length >= a.length * 0.9, 'hd usa igual o más calidad')
})

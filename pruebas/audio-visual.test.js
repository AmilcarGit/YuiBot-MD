// Código Oficial de YuiBot-MD.by AmilcarGit
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { ondaDeAudio, elegirEstilo, analizarAudio, hayFfmpeg, esWebp, PALETAS, ESTILOS_AUDIO } from '../nucleo/stickers.js'

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'yui-v-'))
const audio = (nombre, expr) => { const f = path.join(dir, nombre); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', expr, '-c:a', 'libopus', f]); return fs.readFileSync(f) }
const grave = () => audio('g.ogg', "aevalsrc='0.5*sin(2*PI*90*t)*exp(-5*mod(t,0.5))':d=4")
const agudo = () => audio('a.ogg', "aevalsrc='0.4*sin(2*PI*3000*t)':d=4")

test('elegirEstilo: graves y ruido → ecualizador; medios → onda; agudos → relleno', () => {
  assert.ok(['barras', 'espejo'].includes(elegirEstilo({ centroide: 200, planicie: 0 }, 0).estilo))
  assert.ok(['barras', 'espejo'].includes(elegirEstilo({ centroide: 1200, planicie: 0.2 }, 3).estilo))
  assert.ok(['onda', 'relleno', 'espejo'].includes(elegirEstilo({ centroide: 1000, planicie: 0 }, 1).estilo))
  assert.equal(elegirEstilo({ centroide: 4000, planicie: 0 }, 0).estilo, 'relleno')
  assert.ok(ESTILOS_AUDIO.includes(elegirEstilo({}, 7).estilo))
})

test('distintos audios dan estilos y colores distintos (no todos iguales)', () => {
  const vistos = new Set()
  for (let azar = 0; azar < 400; azar += 7) { const e = elegirEstilo({ centroide: 1000 }, azar); vistos.add(`${e.estilo}/${e.paleta.nombre}`) }
  assert.ok(vistos.size >= 12, `solo ${vistos.size} combinaciones`)
  assert.equal(PALETAS.length, 8)
})

test('analizarAudio distingue un grave de un agudo', async t => {
  if (!(await hayFfmpeg())) return t.skip('sin ffmpeg')
  const g = await analizarAudio(grave()); const a = await analizarAudio(agudo())
  assert.ok(g.centroide < a.centroide, `${g.centroide} vs ${a.centroide}`)
})

test('cada estilo se codifica a un WebP válido y liviano', async t => {
  if (!(await hayFfmpeg())) return t.skip('sin ffmpeg')
  const { grafoAudio } = await import('../nucleo/stickers.js')
  const { aWebp } = await import('../nucleo/stickers.js')
  const a = grave()
  for (const estilo of ESTILOS_AUDIO) {
    const w = await aWebp(a, { animado: true, filtro: grafoAudio(estilo, PALETAS[1]), segundos: 3 })
    assert.ok(esWebp(w), estilo)
    assert.ok(w.length < 950 * 1024, `${estilo} pesa ${w.length}`)
  }
})

test('ondaDeAudio con audios distintos produce resultados distintos', async t => {
  if (!(await hayFfmpeg())) return t.skip('sin ffmpeg')
  const i1 = {}; const i2 = {}
  const w1 = await ondaDeAudio(grave(), 3, { info: i1 })
  const w2 = await ondaDeAudio(agudo(), 3, { info: i2 })
  assert.ok(esWebp(w1) && esWebp(w2))
  assert.ok(i1.estilo && i2.estilo)
  assert.notDeepEqual(w1, w2)
})

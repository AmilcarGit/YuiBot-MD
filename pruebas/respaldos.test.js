// Código Oficial de YuiBot-MD.by AmilcarGit
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { reaccionGif } from '../nucleo/delirius.js'
import { gifAMp4, hayFfmpeg } from '../nucleo/stickers.js'
import { ytaudioLocal, hayYtdlp } from '../nucleo/descargas.js'

const respuesta = (cuerpo, estado = 200) => new Response(JSON.stringify(cuerpo), { status: estado, headers: { 'content-type': 'application/json' } })
const conFetch = async (falso, fn) => { const original = globalThis.fetch; globalThis.fetch = falso; try { return await fn() } finally { globalThis.fetch = original } }

test('reaccionGif: usa Delirius si responde', async () => {
  const url = await conFetch(async () => respuesta({ status: true, data: { url: 'https://x.test/a.mp4' } }), () => reaccionGif('hug'))
  assert.equal(url, 'https://x.test/a.mp4')
})
test('reaccionGif: si Delirius da 404 usa nekos.best y luego waifu.pics', async () => {
  const llamadas = []
  const falso = async u => {
    llamadas.push(String(u))
    if (String(u).includes('delirius')) return respuesta({ status: false, message: 'no' }, 404)
    if (String(u).includes('nekos.best')) return respuesta({ results: [{ url: 'https://n.test/kiss.gif' }] })
    return respuesta({ url: 'https://w.test/kill.gif' })
  }
  assert.equal(await conFetch(falso, () => reaccionGif('kiss')), 'https://n.test/kiss.gif')
  const sinNekos = async u => (String(u).includes('waifu') ? respuesta({ url: 'https://w.test/lick.gif' }) : respuesta({}, 404))
  assert.equal(await conFetch(sinNekos, () => reaccionGif('lick')), 'https://w.test/lick.gif') // lick no existe en nekos.best
})
test('reaccionGif: si nadie responde, falla con el motivo de Delirius', async () => {
  await assert.rejects(conFetch(async () => respuesta({}, 404), () => reaccionGif('kill')), /404/)
})
test('gifAMp4 produce un MP4 real', async t => {
  if (!(await hayFfmpeg())) return t.skip('sin ffmpeg')
  const gif = execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'testsrc=s=101x75:d=1:r=10', '-f', 'gif', '-'], { maxBuffer: 1 << 24 })
  const mp4 = await gifAMp4(gif)
  assert.equal(mp4.subarray(4, 8).toString(), 'ftyp')
})
test('ytaudioLocal devuelve null si yt-dlp no está instalado', async t => {
  if (await hayYtdlp()) return t.skip('yt-dlp instalado')
  assert.equal(await ytaudioLocal('https://youtu.be/dQw4w9WgXcQ'), null)
})

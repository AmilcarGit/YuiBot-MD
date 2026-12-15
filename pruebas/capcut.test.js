// Código Oficial de YuiBot-MD.by AmilcarGit
import test from 'node:test'
import assert from 'node:assert/strict'
import ajustes from '../ajustes.js'
import { capcutZorvyn, esEnlaceCapcut } from '../nucleo/descargas.js'

test('capcut: reconoce enlaces y lee la respuesta de Zorvyn', async () => {
  assert.ok(esEnlaceCapcut('https://www.capcut.com/template-detail/2024-recap/7452310979846622517'))
  assert.ok(!esEnlaceCapcut('https://tiktok.com/x'))
  const real = globalThis.fetch; const url0 = ajustes.descargas.zorvyn.url; ajustes.descargas.zorvyn.url = 'https://z.example'
  globalThis.fetch = async () => new Response(JSON.stringify({ status: true, data: { url: 'https://v16.capcut.com/v.mp4', title: '#2024recap', author: 'JUNLAR', durationMs: 18000, quality: '1080p HD (No Watermark)' } }))
  try {
    const r = await capcutZorvyn('https://www.capcut.com/template-detail/7452310979846622517')
    assert.equal(r.autor, 'JUNLAR'); assert.equal(r.segundos, 18); assert.match(r.calidad, /1080p/)
    globalThis.fetch = async () => new Response(JSON.stringify({ status: false }), { status: 400 })
    await assert.rejects(capcutZorvyn('https://www.capcut.com/x'), /CapCut/)
  } finally { globalThis.fetch = real; ajustes.descargas.zorvyn.url = url0 }
})

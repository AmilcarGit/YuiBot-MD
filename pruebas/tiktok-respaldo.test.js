// Código Oficial de YuiBot-MD.by AmilcarGit
import test from 'node:test'
import assert from 'node:assert/strict'
import { descargarRed } from '../nucleo/delirius.js'

const respuesta = (cuerpo, status = 200) => new Response(JSON.stringify(cuerpo), { status, headers: { 'content-type': 'application/json' } })
const conRed = async (rutas, fn) => {
  const original = globalThis.fetch; const pedidos = []
  globalThis.fetch = async url => { const u = String(url); pedidos.push(u); for (const [parte, r] of rutas) if (u.includes(parte)) return typeof r === 'function' ? r(u) : r; throw new Error('sin ruta ' + u) }
  try { return await fn(pedidos) } finally { globalThis.fetch = original }
}
const ENLACE = 'https://vm.tiktok.com/ZMabc123/'

test('TikTok: baja el video en HD con TikWM aunque Delirius esté caído (500)', async () => {
  await conRed([['tikwm.com', respuesta({ code: 0, data: { title: 'Mi baile', author: { nickname: 'Ana' }, play: 'https://cdn/sd.mp4', hdplay: 'https://cdn/hd.mp4' } })], ['delirius', respuesta({ status: false }, 500)]], async pedidos => {
    const r = await descargarRed('tiktok', ENLACE)
    assert.deepEqual(r.medios, [{ tipo: 'video', url: 'https://cdn/hd.mp4' }]); assert.equal(r.autor, 'Ana'); assert.equal(r.titulo, 'Mi baile')
    assert.ok(!pedidos.some(p => p.includes('delirius')), 'no hace falta Delirius si TikWM responde')
  })
})

test('TikTok: una publicación de fotos devuelve las imágenes; las rutas relativas se completan', async () => {
  await conRed([['tikwm.com', respuesta({ code: 0, data: { title: '', author: { unique_id: 'luis' }, images: ['https://cdn/1.jpg', '/img/2.jpg'], play: '/video/x.mp4' } })]], async () => {
    const r = await descargarRed('tiktok', ENLACE)
    assert.deepEqual(r.medios, [{ tipo: 'image', url: 'https://cdn/1.jpg' }, { tipo: 'image', url: 'https://www.tikwm.com/img/2.jpg' }]); assert.equal(r.autor, 'luis')
  })
  await conRed([['tikwm.com', respuesta({ code: 0, data: { play: '/video/media/play/1.mp4' } })]], async () => {
    assert.equal((await descargarRed('tiktok', ENLACE)).medios[0].url, 'https://www.tikwm.com/video/media/play/1.mp4')
  })
})

test('TikTok: si TikWM falla se usa Delirius como respaldo', async () => {
  await conRed([['tikwm.com', respuesta({ code: -1, msg: 'Url parsing is failed' })], ['delirius', respuesta({ status: true, data: { title: 'Respaldo', author: { nickname: 'Zoe' }, meta: { media: [{ type: 'video', hd: 'https://cdn/d.mp4' }] } } })]], async () => {
    const r = await descargarRed('tiktok', ENLACE)
    assert.equal(r.medios[0].url, 'https://cdn/d.mp4'); assert.equal(r.titulo, 'Respaldo')
  })
})

test('TikTok: si fallan los dos, el error dice por qué', async () => {
  await conRed([['tikwm.com', respuesta({ code: -1, msg: 'Video privado' })], ['delirius', respuesta({ status: false }, 500)]], async () => {
    await assert.rejects(descargarRed('tiktok', ENLACE), /TikTok: /)
  })
})

test('Instagram y los demás siguen usando solo Delirius', async () => {
  await conRed([['delirius', respuesta({ status: true, data: { caption: 'x', url: 'https://cdn/i.mp4' } })]], async pedidos => {
    const r = await descargarRed('instagram', 'https://www.instagram.com/reel/abc/'); assert.ok(r.medios.length)
    assert.ok(!pedidos.some(p => p.includes('tikwm')))
  })
})

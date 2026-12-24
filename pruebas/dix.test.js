import test from 'node:test'
import assert from 'node:assert/strict'
import ajustes from '../ajustes.js'
import { buscarYoutube, reiniciarDix } from '../nucleo/descargas.js'

const resultado = (extra = {}) => ({ titulo: 'Kevin Kaarl - San Lucas', canal: 'Kevin Kaarl ', duracion: '4:07', vistas: 5, miniatura: 'm', url: 'https://youtube.com/watch?v=7-Ikexq03O0', ...extra })
const falsa = (dix, otro) => { const urls = []; globalThis.fetch = async (u, op = {}) => { u = String(u); urls.push(u); if (u.includes('dixhub')) return dix(op); return otro(u) }; return urls }

test('Dix va primero y sus resultados se limpian', async () => {
  const real = globalThis.fetch; reiniciarDix()
  const urls = falsa(async op => ({ ok: true, status: 200, json: async () => ({ success: true, data: { results: [resultado(), resultado({ duracion: '', url: 'https://youtube.com/watch?v=x' })] } }), op }), () => { throw new Error('no debía llamarse') })
  try {
    const r = await buscarYoutube('san lucas', 5)
    assert.deepEqual(r, [{ url: 'https://youtube.com/watch?v=7-Ikexq03O0', titulo: 'Kevin Kaarl - San Lucas', duracion: '4:07', canal: 'Kevin Kaarl', vistas: 5, miniatura: 'm' }])
    assert.equal(urls.length, 1); assert.match(urls[0], /dixhub\.one\/v1\/sh\/ytsearch\?/); assert.match(urls[0], /dix_/)
  } finally { globalThis.fetch = real }
})

test('si Dix falla o no tiene cuota, usa las demás; sin cuota no vuelve a gastar peticiones', async () => {
  const real = globalThis.fetch; reiniciarDix()
  const zor = ajustes.descargas.zorvyn.url; ajustes.descargas.zorvyn.url = ''
  const nexora = { status: true, data: [{ type: 'video', url: 'https://youtu.be/n', title: 'N', duration: '1:00', author: { name: 'X' } }] }
  const resto = u => { if (/yuiapi|yosoyyo/.test(u)) throw new Error('caída'); return { ok: true, status: 200, json: async () => nexora } }
  let dixLlamadas = 0
  const urls = falsa(async () => { dixLlamadas++; return { ok: false, status: 429, json: async () => ({ message: 'Rate limit exceeded' }) } }, resto)
  try {
    assert.equal((await buscarYoutube('x'))[0].titulo, 'N')
    assert.equal((await buscarYoutube('x'))[0].titulo, 'N')
    assert.equal(dixLlamadas, 1, 'tras agotarse no se vuelve a llamar')
    reiniciarDix()
    falsa(async () => { throw new Error('red') }, resto)
    assert.equal((await buscarYoutube('x'))[0].titulo, 'N')
    assert.ok(urls.length)
  } finally { globalThis.fetch = real; ajustes.descargas.zorvyn.url = zor; reiniciarDix() }
})

test('stickerly: Dix filtra animados/fijos y sin paquetes de pago; si falla usa Delirius', async () => {
  const { buscarStickerly } = await import('../nucleo/delirius.js')
  const real = globalThis.fetch; reiniciarDix()
  const pack = (name, isAnimated, isPaid = false) => ({ name, author: 'a', stickerCount: 9, isAnimated, isPaid, thumbnailUrl: 'https://t', url: `https://sticker.ly/s/${name}` })
  const urls = []
  globalThis.fetch = async u => { u = String(u); urls.push(u); return u.includes('dixhub') ? { ok: true, status: 200, json: async () => ({ success: true, data: { packs: [pack('A', false), pack('B', true), pack('C', true, true), pack('D', true)] } }) } : { ok: true, status: 200, json: async () => ({ data: [{ name: 'Del', url: 'https://sticker.ly/s/Del', isAnimated: false }] }) } }
  try {
    assert.deepEqual((await buscarStickerly('gatitos', 10, true)).map(x => x.nombre), ['B', 'D'])
    assert.deepEqual((await buscarStickerly('gatitos', 10, false)).map(x => x.nombre), ['A'])
    assert.equal((await buscarStickerly('gatitos', 10))[0].cantidad, 9)
    assert.match(urls[0], /dixhub\.one\/v1\/stickerly\?/)
    reiniciarDix()
    globalThis.fetch = async u => String(u).includes('dixhub') ? { ok: false, status: 500, json: async () => ({}) } : { ok: true, status: 200, json: async () => ({ data: [{ name: 'Del', url: 'https://sticker.ly/s/Del', isAnimated: false }] }) }
    const err = console.error; console.error = () => {}
    try { assert.equal((await buscarStickerly('gatitos', 10))[0].nombre, 'Del') } finally { console.error = err }
  } finally { globalThis.fetch = real; reiniciarDix() }
})

test('.stickerly gatitos animados pide solo animados y ofrece filtros', async () => {
  const { default: stickerly } = await import('../habilidades/stickers/stickerly.js')
  const real = globalThis.fetch; reiniciarDix()
  globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => ({ success: true, data: { packs: [{ name: 'A', author: 'x', stickerCount: 3, isAnimated: false, url: 'https://sticker.ly/s/A' }, { name: 'B', author: 'x', stickerCount: 3, isAnimated: true, url: 'https://sticker.ly/s/B' }] } }) })
  const bot = []; const ctx = { numero: 'n', prefijo: '.', args: ['gatitos', 'animados'], usuario: {}, responder: async () => {}, enviar: async () => {}, botones: async (t, l) => bot.push(l), botonesActivos: true }
  try {
    await stickerly.ejecutar({}, {}, ctx)
    const secs = bot[0][0].secciones
    assert.deepEqual(secs[0].filas.map(f => f.cmd), ['stickerly https://sticker.ly/s/B'])
    assert.equal(secs[1].filas[1].cmd, 'stickerly gatitos fijos')
  } finally { globalThis.fetch = real; reiniciarDix() }
})

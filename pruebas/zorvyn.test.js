// Código Oficial de YuiBot-MD.by AmilcarGit
import test from 'node:test'
import assert from 'node:assert/strict'
import ajustes from '../ajustes.js'
import { zorvynYoutube } from '../nucleo/descargas.js'

test('zorvyn pide la API, baja el archivo firmado y devuelve buffer y título', async () => {
  const real = globalThis.fetch; const pedidos = []
  globalThis.fetch = async (u) => {
    pedidos.push(String(u))
    if (String(u).includes('/api/youtube')) return new Response(JSON.stringify({ status: true, data: { filename: 'Canción X.mp4', url: 'https://firmado.example/token/1' } }))
    return new Response(Buffer.from('datos'), { headers: { 'content-length': '5' } })
  }
  try {
    const r = await zorvynYoutube('https://youtu.be/abc', 'video', { calidad: '720p' })
    assert.equal(r.buffer.toString(), 'datos'); assert.equal(r.titulo, 'Canción X')
    assert.match(pedidos[0], /type=video/); assert.match(pedidos[0], /quality=720p/)
    globalThis.fetch = async () => new Response(JSON.stringify({ status: false }))
    await assert.rejects(zorvynYoutube('https://youtu.be/abc'), /sin enlace/)
  } finally { globalThis.fetch = real }
})

test('zorvyn yts y tiktok se leen con su formato', async () => {
  const real = globalThis.fetch; const urlOriginal = ajustes.descargas.zorvyn.url; ajustes.descargas.zorvyn.url = 'https://z.example'
  const video = { type: 'video', url: 'https://youtube.com/watch?v=a', title: 'San Lucas', seconds: 229, timestamp: '3:49', views: 5, author: { name: 'Canal\n  X' }, thumbnail: 'https://i.ytimg.com/a.jpg' }
  globalThis.fetch = async u => String(u).includes('/api/yts')
    ? new Response(JSON.stringify({ status: true, data: [video, { ...video, type: 'channel' }] }))
    : new Response(JSON.stringify({ status: true, data: { title: 'hola', author: { nickname: 'yo' }, video: 'https://cdn.example/v.mp4' } }))
  try {
    const { buscarYoutube } = await import('../nucleo/descargas.js')
    const { tiktokZorvyn } = await import('../nucleo/delirius.js')
    const lista = await buscarYoutube('San Lucas', 5)
    assert.equal(lista.length, 1); assert.equal(lista[0].duracion, '3:49'); assert.equal(lista[0].canal, 'Canal X')
    const t = await tiktokZorvyn('https://www.tiktok.com/@a/video/1', 'https://z.example')
    assert.equal(t.titulo, 'hola'); assert.equal(t.autor, 'yo'); assert.ok(t.medios.some(m => m.url === 'https://cdn.example/v.mp4'))
  } finally { globalThis.fetch = real; ajustes.descargas.zorvyn.url = urlOriginal }
})

test('la IA usa Zorvyn gpt-pro primero', async () => {
  const real = globalThis.fetch; const url0 = ajustes.descargas.zorvyn.url; ajustes.descargas.zorvyn.url = 'https://z.example'
  const pedidos = []
  globalThis.fetch = async u => { pedidos.push(String(u)); return { ok: true, status: 200, text: async () => JSON.stringify({ status: true, data: { message: 'Hola! ¿En qué puedo ayudarte hoy?' } }) } }
  try {
    const { preguntarIA } = await import('../nucleo/utilidades.js')
    assert.equal(await preguntarIA('Hola mi'), 'Hola! ¿En qué puedo ayudarte hoy?')
    assert.equal(pedidos.length, 1); assert.match(pedidos[0], /\/api\/gpt-pro\?q=/); assert.match(decodeURIComponent(pedidos[0].replace(/\+/g, " ")), /MENSAJE DEL USUARIO\]: Hola mi$/)
  } finally { globalThis.fetch = real; ajustes.descargas.zorvyn.url = url0 }
})

test('si Zorvyn dice ser GPT se descarta y responde el siguiente motor', async () => {
  const real = globalThis.fetch; const url0 = ajustes.descargas.zorvyn.url; ajustes.descargas.zorvyn.url = 'https://z.example'
  globalThis.fetch = async u => String(u).includes('zorvyn') || String(u).includes('z.example')
    ? { ok: true, status: 200, text: async () => JSON.stringify({ status: true, data: { message: 'Soy GPT-6 Luna, ¿en qué te ayudo?' } }) }
    : { ok: true, status: 200, text: async () => 'Hola, soy Yui 🎀', json: async () => ({}) }
  try {
    const { preguntarIA } = await import('../nucleo/utilidades.js')
    assert.match(await preguntarIA('hola'), /soy Yui/)
  } finally { globalThis.fetch = real; ajustes.descargas.zorvyn.url = url0 }
})

test('zorvynArchivo baja a disco, por nombre o enlace, y baja la calidad si pesa de más', async () => {
  const fs = await import('node:fs'); const { zorvynArchivo } = await import('../nucleo/descargas.js')
  const real = globalThis.fetch; const url0 = ajustes.descargas.zorvyn.url; ajustes.descargas.zorvyn.url = 'https://z.example'
  const pedidos = []
  globalThis.fetch = async u => {
    pedidos.push(String(u))
    if (String(u).includes('/api/video')) return new Response(JSON.stringify({ status: true, data: { filename: 'Get Lucky.mp4', size: String(u).includes('quality=720p') ? '700.0 MB' : '30.0 MB', url: 'https://firmado.example/t' } }))
    return new Response(Buffer.from('video'), { headers: { 'content-length': '5' } })
  }
  try {
    const r = await zorvynArchivo({ consulta: 'Daft Punk Get Lucky' })
    assert.equal(fs.readFileSync(r.archivo, 'utf8'), 'video'); assert.equal(r.titulo, 'Get Lucky'); assert.equal(r.bytes, 5)
    assert.match(pedidos[0], /\/api\/video\?q=Daft\+Punk\+Get\+Lucky/); assert.match(pedidos[1], /quality=480p/)
    fs.rmSync(r.archivo)
    await assert.rejects(zorvynArchivo({ consulta: 'x', maxBytes: 4 }), /pesa demasiado/)
  } finally { globalThis.fetch = real; ajustes.descargas.zorvyn.url = url0 }
})

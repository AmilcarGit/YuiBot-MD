// Código Oficial de YuiBot-MD.by AmilcarGit
import test from 'node:test'
import assert from 'node:assert/strict'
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

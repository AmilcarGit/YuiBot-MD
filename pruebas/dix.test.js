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

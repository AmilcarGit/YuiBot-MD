// Código Oficial de YuiBot-MD.by AmilcarGit
import test from 'node:test'
import assert from 'node:assert/strict'
import { anotar, resumen } from '../nucleo/estadisticas.js'
import { decidirAcceso } from '../nucleo/restricciones.js'

test('estadísticas: cuenta usos y fallos y los ordena', () => {
  const g = {}
  for (let i = 0; i < 3; i++) anotar(g, 'play', true)
  anotar(g, 'play', false); anotar(g, 'menu', true); anotar(g, 'tiktok', false)
  const r = resumen(g)
  assert.equal(r.total, 6)
  assert.equal(r.usados[0].nombre, 'play')
  assert.equal(r.fallan[0].nombre, 'tiktok')
  assert.deepEqual(r.fallan.map(e => e.nombre), ['tiktok', 'play'])
})

test('anti-privado ignora privados salvo al dueño y no toca grupos', () => {
  const base = { esAdmin: false, usuario: {}, chat: {}, numero: '1', esComando: true }
  assert.equal(decidirAcceso({ ...base, esDueno: false, grupo: false, antiprivado: true }).accion, 'ignorar')
  assert.equal(decidirAcceso({ ...base, esDueno: true, grupo: false, antiprivado: true }).accion, 'seguir')
  assert.equal(decidirAcceso({ ...base, esDueno: false, grupo: true, antiprivado: true }).accion, 'seguir')
  assert.equal(decidirAcceso({ ...base, esDueno: false, grupo: false }).accion, 'seguir')
})

test('evogb: pide con la clave, devuelve el archivo y rechaza tags de menores', async () => {
  const { evogb, tagPermitido } = await import('../nucleo/evogb.js')
  const real = globalThis.fetch; let pedido
  globalThis.fetch = async (u, o) => { pedido = { u: String(u), clave: o.headers['x-api-key'] }; return new Response(Buffer.from('img'), { headers: { 'content-type': 'image/webp' } }) }
  try {
    const r = await evogb('/anime/waifu')
    assert.equal(r.buffer.toString(), 'img'); assert.equal(r.tipo, 'image/webp')
    assert.equal(pedido.u, 'https://api.evogb.org/anime/waifu'); assert.ok(pedido.clave)
    await assert.rejects(evogb('/anime/waifu', { tag: 'loli' }), /no está permitido/)
    for (const t of ['loli', 'Shota', 'teen', 'child']) assert.equal(tagPermitido(t), false)
    assert.equal(tagPermitido('maid'), true)
  } finally { globalThis.fetch = real }
})

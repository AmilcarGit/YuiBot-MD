// Código Oficial de YuiBot-MD.by AmilcarGit
import test from 'node:test'
import assert from 'node:assert/strict'
import { encolar } from '../nucleo/cola.js'

const medir = async (clave) => { const t = Date.now(); await encolar(clave, async () => {}); return Date.now() - t }

test('cola: la primera respuesta de un chat en reposo sale rápido y las seguidas esperan más', async () => {
  const clave = `chat-${Math.random()}`
  const primera = await medir(clave)
  assert.ok(primera < 700, `primera ${primera} ms`)
  const segunda = await medir(clave)
  assert.ok(segunda >= 780, `segunda ${segunda} ms`)
})

test('cola: respeta el orden dentro del mismo chat', async () => {
  const orden = []
  const clave = `orden-${Math.random()}`
  await Promise.all([1, 2, 3].map(n => encolar(clave, async () => { orden.push(n) })))
  assert.deepEqual(orden, [1, 2, 3])
})

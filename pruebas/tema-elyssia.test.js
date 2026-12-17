// Código Oficial de YuiBot-MD.by AmilcarGit
import test from 'node:test'
import assert from 'node:assert/strict'
import { temas } from '../estilo/temas.js'

test('los temas elyssia y flor son completos y no se activan solos (sin fechas)', () => {
  const n = temas.normal
  for (const t of [temas.elyssia, temas.flor]) {
  assert.equal(t.fechas, undefined)
  for (const clave of ['fuente', 'emojis', 'iconos', 'marco', 'nieve', 'adornos', 'firma']) assert.ok(t[clave], clave)
  assert.deepEqual(Object.keys(t.emojis).sort(), Object.keys(n.emojis).sort())
  assert.deepEqual(Object.keys(t.iconos).sort(), Object.keys(n.iconos).sort())
  }
})

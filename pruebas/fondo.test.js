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

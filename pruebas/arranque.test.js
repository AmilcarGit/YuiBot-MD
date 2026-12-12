import test from 'node:test'
import assert from 'node:assert/strict'
import { cuadroInicio, esperaReinicio } from '../nucleo/arranque.js'

test('esperaReinicio: corta si vivió, crece si se cae al instante y tiene tope', () => {
  assert.equal(esperaReinicio(120000, 0), 2000)
  assert.deepEqual([1, 2, 3, 4].map(n => esperaReinicio(500, n)), [2000, 4000, 8000, 16000])
  assert.equal(esperaReinicio(500, 20), 30000)
})

test('cuadroInicio: trae los datos reales', () => {
  const t = cuadroInicio({ nombre: 'Yui', version: '1.2.3', host: { plataforma: 'Railway', commit: 'abc1234' }, mem: { usada: 1048576, total: 1073741824, origen: 'contenedor' }, node: 'v22' })
  assert.equal(t.split('\n').length, 7)
  assert.match(t, /Yui v1\.2\.3/); assert.match(t, /Railway · commit abc1234/); assert.match(t, /Node v22/)
})

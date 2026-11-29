// Código Oficial de YuiBot-MD.by AmilcarGit
import test from 'node:test'
import assert from 'node:assert/strict'
import { decidirResponsable, _reiniciarReclamos } from '../nucleo/responsable.js'

const bot = (esPrincipal, prefijos = ['.']) => (clave, texto) => decidirResponsable({ clave, esPrincipal, prefijos, texto, espera: 20 })

test('principal + dos sub-bots en el mismo grupo: responde solo el principal', async () => {
  _reiniciarReclamos()
  const [p, a, b] = [bot(true), bot(false), bot(false)]
  const r = await Promise.all([a('g:1', '.menu'), b('g:1', '.menu'), p('g:1', '.menu')])
  assert.deepEqual(r, ['ignorar', 'ignorar', 'responsable'])
})

test('sin principal en el grupo: responde un solo sub-bot', async () => {
  _reiniciarReclamos()
  const r = await Promise.all([bot(false)('g:2', '.menu'), bot(false)('g:2', '.menu'), bot(false)('g:2', '.menu')])
  assert.equal(r.filter(x => x === 'responsable').length, 1)
  assert.equal(r.filter(x => x === 'ignorar').length, 2)
})

test('cada mensaje se decide por separado', async () => {
  _reiniciarReclamos()
  assert.equal(await bot(true)('g:3', '.a'), 'responsable')
  assert.equal(await bot(true)('g:4', '.a'), 'responsable')
})

test('si el responsable usa otro prefijo, el bot que sí lo reconoce atiende solo el comando (una vez)', async () => {
  _reiniciarReclamos()
  const principal = bot(true, ['.'])
  const sub1 = bot(false, ['!'])
  const sub2 = bot(false, ['!'])
  const r = await Promise.all([principal('g:5', '!menu'), sub1('g:5', '!menu'), sub2('g:5', '!menu')])
  assert.deepEqual(r, ['responsable', 'comando', 'ignorar'])
})

test('un mensaje sin comando lo atiende solo el responsable (XP/moderación una vez)', async () => {
  _reiniciarReclamos()
  const r = await Promise.all([bot(true)('g:6', 'hola'), bot(false)('g:6', 'hola'), bot(false, ['!'])('g:6', 'hola')])
  assert.deepEqual(r, ['responsable', 'ignorar', 'ignorar'])
})

test('un mensaje sin id no se bloquea', async () => {
  assert.equal(await decidirResponsable({ clave: '', esPrincipal: true, prefijos: ['.'], texto: '.a' }), 'responsable')
})

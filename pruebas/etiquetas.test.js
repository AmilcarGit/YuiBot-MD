// Código Oficial de YuiBot-MD.by AmilcarGit
import test from 'node:test'
import assert from 'node:assert/strict'
import { limpiarEtiqueta, guardarEtiqueta, ponerEtiqueta, puedePonerEtiqueta, MAX_ETIQUETA } from '../nucleo/etiquetas.js'
import { chat } from '../nucleo/memoria.js'
import etiqueta from '../habilidades/grupo/etiqueta.js'
import etiquetas from '../habilidades/grupo/etiquetas.js'

test('limpiarEtiqueta: espacios, control y largo máximo sin partir emojis', () => {
  assert.equal(limpiarEtiqueta('  Hola\n\tmundo  '), 'Hola mundo')
  const l = limpiarEtiqueta('😀'.repeat(40)); assert.ok(l.length <= MAX_ETIQUETA && [...l].every(x => x === '😀'))
  assert.equal(limpiarEtiqueta('a'.repeat(50)).length, MAX_ETIQUETA)
})
test('guardarEtiqueta: guarda, actualiza y borra con etiqueta vacía', () => {
  const g = `g${Math.random()}@g.us`
  guardarEtiqueta({ groupId: g, participant: '123@lid', participantAlt: '51999@s.whatsapp.net', label: 'Admin ⭐', messageTimestamp: 5 })
  assert.equal(chat(g).etiquetas['51999'].etiqueta, 'Admin ⭐')
  guardarEtiqueta([{ groupId: g, participant: '51999@s.whatsapp.net', label: '' }])
  assert.equal(chat(g).etiquetas['51999'], undefined)
  guardarEtiqueta({}); guardarEtiqueta(null)
})
test('ponerEtiqueta: usa la librería y avisa si no la tiene', async () => {
  assert.equal(puedePonerEtiqueta({}), false)
  await assert.rejects(ponerEtiqueta({}, 'g@g.us', 'x'), /todavía no permite/)
  const llamadas = []; await ponerEtiqueta({ updateMemberLabel: async (...a) => llamadas.push(a) }, 'g@g.us', '  Bot  ')
  assert.deepEqual(llamadas, [['g@g.us', 'Bot']])
})
const ctxDe = (args, extra = {}) => { const r = []; return { r, args, prefijo: '.', jid: 'g@g.us', chat: { etiquetas: {} }, responder: async t => r.push(t), enviar: async c => r.push(c.text), ...extra } }
test('.etiqueta: guía, poner, borrar y error claro', async () => {
  let c = ctxDe([]); await etiqueta.ejecutar({}, {}, c); assert.match(c.r[0], /etiqueta Asistente/)
  c = ctxDe(['Asistente']); await etiqueta.ejecutar({}, {}, c); assert.match(c.r[0], /todavía no permite/)
  const usadas = []; const sock = { updateMemberLabel: async (...a) => usadas.push(a) }
  c = ctxDe(['Asistente', 'Yui']); await etiqueta.ejecutar(sock, {}, c); assert.deepEqual(usadas[0], ['g@g.us', 'Asistente Yui'])
  c = ctxDe(['borrar']); await etiqueta.ejecutar(sock, {}, c); assert.deepEqual(usadas[1], ['g@g.us', '']); assert.match(c.r[0], /eliminada/)
  c = ctxDe(['x']); await etiqueta.ejecutar({ updateMemberLabel: async () => { throw new Error('boom') } }, {}, c); assert.match(c.r[0], /No pude/)
})
test('.etiquetas: lista lo guardado o explica que no hay', async () => {
  let c = ctxDe([]); await etiquetas.ejecutar({}, {}, c); assert.match(c.r[0], /Aún no he visto/)
  c = ctxDe([], { chat: { etiquetas: { 51999: { etiqueta: 'Dueño', fecha: 1 } } } }); await etiquetas.ejecutar({}, {}, c); assert.match(c.r[0], /@51999 → Dueño/)
})

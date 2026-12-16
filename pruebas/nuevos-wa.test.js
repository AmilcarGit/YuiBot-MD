// Código Oficial de YuiBot-MD.by AmilcarGit
import test from 'node:test'
import assert from 'node:assert/strict'
import { leerEncuesta } from '../habilidades/herramientas/encuesta.js'
import encuesta from '../habilidades/herramientas/encuesta.js'
import evento from '../habilidades/grupo/evento.js'
import { leerFecha } from '../nucleo/fechas.js'
import { transcribir, conGroq } from '../nucleo/transcribir.js'

test('encuesta: lee pregunta, opciones, duplicados, límites y --multiple', () => {
  const e = leerEncuesta('¿Pizza o hamburguesa? | Pizza | Hamburguesa | pizza | Pizza')
  assert.equal(e.nombre, '¿Pizza o hamburguesa?'); assert.deepEqual(e.opciones, ['Pizza', 'Hamburguesa', 'pizza']); assert.equal(e.multiple, false)
  assert.equal(leerEncuesta('a | b | c --multiple').multiple, true)
  assert.equal(leerEncuesta('solo pregunta').error, 'falta'); assert.equal(leerEncuesta('q | una').error, 'falta')
  assert.equal(leerEncuesta(`q | ${Array.from({ length: 13 }, (_, i) => `o${i}`).join(' | ')}`).error, 'muchas')
})

test('encuesta: manda una encuesta nativa y si falla cae a texto', async () => {
  const enviados = []; const dichos = []
  const ctx = { args: '¿A o B? | A | B'.split(' '), prefijo: '.', enviar: async c => enviados.push(c), responder: async t => dichos.push(t) }
  await encuesta.ejecutar({}, {}, ctx)
  assert.deepEqual(enviados[0].poll, { name: '¿A o B?', values: ['A', 'B'], selectableCount: 1 })
  await encuesta.ejecutar({}, {}, { ...ctx, enviar: async () => { throw new Error('no') } })
  assert.match(dichos[0], /1\. A/)
})

test('fechas: entiende día, hora y 25/12 en la zona de Lima', () => {
  const ahora = new Date('2026-12-16T11:00:00Z') // miércoles 06:00 en Lima
  const v = leerFecha('viernes 8pm', ahora, 'America/Lima')
  assert.equal(v.fecha.toISOString(), '2026-12-19T01:00:00.000Z') // viernes 18 dic 20:00 Lima
  assert.equal(leerFecha('mañana 20:30', ahora, 'America/Lima').fecha.toISOString(), '2026-12-18T01:30:00.000Z')
  assert.equal(leerFecha('25/12 6pm', ahora, 'America/Lima').fecha.toISOString(), '2026-12-25T23:00:00.000Z')
  assert.equal(leerFecha('hoy 9am', ahora, 'America/Lima').fecha.toISOString(), '2026-12-16T14:00:00.000Z')
  assert.equal(leerFecha('cuando se pueda', ahora), null)
})

test('evento: crea el evento del grupo, y rechaza fuera de grupos o sin fecha', async () => {
  const enviados = []; const dichos = []
  const base = { jid: '1@g.us', prefijo: '.', enviar: async c => enviados.push(c), responder: async t => dichos.push(t) }
  await evento.ejecutar({}, {}, { ...base, args: 'Reunión | mañana 8pm | Mi casa'.split(' ') })
  assert.equal(enviados[0].event.name, 'Reunión'); assert.ok(enviados[0].event.startDate instanceof Date); assert.match(enviados[0].event.description, /Mi casa/)
  await evento.ejecutar({}, {}, { ...base, args: 'Reunión | nunca'.split(' ') })
  await evento.ejecutar({}, {}, { ...base, jid: '1@s.whatsapp.net', args: ['x'] })
  assert.equal(enviados.length, 1); assert.equal(dichos.length, 2)
})

test('transcribir: prueba cada servicio y devuelve el primero con texto', async () => {
  const falla = async () => { throw new Error('caído') }
  const ok = async () => 'hola mundo'
  assert.equal(await transcribir(Buffer.from('x'), [falla, ok]), 'hola mundo')
  await assert.rejects(transcribir(Buffer.from('x'), [falla]), /caído/)
  await assert.rejects(conGroq(Buffer.from('x'), { clave: '' }), /GROQ_API_KEY/)
  const k = process.env.GROQ_API_KEY; delete process.env.GROQ_API_KEY
  try { await assert.rejects(transcribir(Buffer.from('x')), /Falta configurar GROQ_API_KEY/) } finally { if (k) process.env.GROQ_API_KEY = k }
  const real = globalThis.fetch
  globalThis.fetch = async (u, o) => { assert.match(String(u), /groq\.com/); assert.match(o.headers.Authorization, /Bearer k/); return new Response(JSON.stringify({ text: ' hola   a todos ' })) }
  try { assert.equal(await conGroq(Buffer.from('x'), { clave: 'k' }), 'hola a todos') } finally { globalThis.fetch = real }
})

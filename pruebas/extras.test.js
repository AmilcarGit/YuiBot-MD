import test from 'node:test'
import assert from 'node:assert/strict'
import { advertir, perdonar, fijarMaximo, maximo, lista, MAX_POR_DEFECTO } from '../nucleo/advertencias.js'
import { barra, textoProgreso, iniciarProgreso } from '../nucleo/progreso.js'
import { paqueteDe } from '../nucleo/stickers.js'
import paquete from '../habilidades/stickers/paquete.js'
import warn from '../habilidades/grupo/warn.js'
import maxwarn from '../habilidades/grupo/maxwarn.js'

test('advertencias: suma, llega al máximo del grupo y perdona', () => {
  const chat = {}
  assert.equal(maximo(chat), MAX_POR_DEFECTO)
  assert.equal(advertir(chat, '51', 'spam', 'a').llegoAlMaximo, false)
  advertir(chat, '51', '', 'a')
  const r = advertir(chat, '51', 'otra', 'a')
  assert.deepEqual([r.total, r.max, r.llegoAlMaximo], [3, 3, true])
  assert.equal(lista(chat, '51')[1].motivo, 'sin motivo')
  fijarMaximo(chat, 5)
  assert.equal(advertir(chat, '51', 'x', 'a').llegoAlMaximo, false)
  assert.equal(perdonar(chat, '51'), 3)
  assert.equal(perdonar(chat, '51', true), 0)
  assert.equal(perdonar(chat, '51'), null)
  assert.equal(chat.advertencias['51'], undefined)
})

test('fijarMaximo rechaza valores fuera de 1 a 10', () => {
  for (const mala of ['0', '11', 'x', '-2']) assert.throws(() => fijarMaximo({}, mala), /1 a 10/)
  assert.equal(fijarMaximo({}, '4'), 4)
})

test('.maxwarn y .warn son de admins de grupo', async () => {
  for (const h of [warn, maxwarn]) { assert.equal(h.soloAdmin, true); assert.equal(h.soloGrupo, true); assert.ok(h.ayuda.length <= 72) }
  const dichos = []
  const ctx = { args: ['7'], chat: {}, prefijo: '.', responder: async t => dichos.push(t) }
  await maxwarn.ejecutar(null, {}, ctx)
  assert.equal(ctx.chat.maxAdvertencias, 7)
  ctx.args = ['99']; await maxwarn.ejecutar(null, {}, ctx)
  assert.match(dichos.at(-1), /1 a 10/)
})

test('barra de carga se llena sin pasarse', () => {
  assert.equal(barra(2, 5), '▬▬▭▭▭')
  assert.equal(barra(9, 5), '▬▬▬▬▬')
  assert.match(textoProgreso('Buscando', 3), /^⌛ Buscando\n▬▬▬▭▭▭▭$/)
})

test('iniciarProgreso edita el mismo mensaje y lo borra al terminar', async () => {
  const llamadas = []
  const ctx = {
    jid: 'g@g.us', m: {}, sock: { sendMessage: async (jid, c) => { llamadas.push(c); return {} } },
    enviar: async c => { llamadas.push(c); return { key: { id: 'K' } } }
  }
  const p = await iniciarProgreso(ctx, 'Buscando', { cada: 10, total: 4 })
  await new Promise(r => setTimeout(r, 60))
  await p.fin()
  assert.ok(llamadas[0].text.includes('Buscando'))
  const ediciones = llamadas.filter(c => c.edit)
  assert.equal(ediciones.length, 2) // pasos 2 y 3 de 4: nunca llena la barra
  assert.deepEqual(llamadas.at(-1), { delete: { id: 'K' } })
  // si enviar falla, no rompe el comando
  assert.ok(await iniciarProgreso({ ...ctx, enviar: async () => { throw new Error('x') } }, 'a'))
})

test('.paquete guarda, muestra y borra; los stickers lo leen', async () => {
  const dichos = []
  const ctx = { args: 'Mi pack | Yo'.split(' '), usuario: {}, prefijo: '.', responder: async t => dichos.push(t) }
  await paquete.ejecutar(null, {}, ctx)
  assert.deepEqual(ctx.usuario.paquete, { pack: 'Mi pack', autor: 'Yo' })
  assert.deepEqual(paqueteDe(ctx), { pack: 'Mi pack', autor: 'Yo' })
  assert.deepEqual(paqueteDe({ usuario: {} }), { pack: '', autor: '' })
  ctx.args = ['borrar']; await paquete.ejecutar(null, {}, ctx)
  assert.equal(ctx.usuario.paquete, undefined)
})

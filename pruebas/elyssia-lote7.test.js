import test from 'node:test'
import assert from 'node:assert/strict'
import gachadiario, { girar, PREMIOS } from '../habilidades/economia/gachadiario.js'
import topgacha, { rankingGacha, resumen } from '../habilidades/economia/topgacha.js'
import autoadmin from '../habilidades/grupo/autoadmin.js'
import getcanal, { codigoDeCanal } from '../habilidades/dueno/getcanal.js'
import revisar, { problemasDe } from '../habilidades/dueno/revisar.js'
import gacha from '../habilidades/economia/gacha.js'
import { catalogo } from '../nucleo/gacha.js'
import { usuario } from '../nucleo/memoria.js'

const nuevoUsuario = (extra = {}) => ({ nombre: 'Ana', monedas: 0, xp: 0, nivel: 1, veces: {}, inventario: {}, logros: [], coleccion: {}, ultimoGachaDiario: 0, boletos: 0, vipHasta: 0, ...extra })
const ctxDe = (u, extra = {}) => { const dicho = []; return { usuario: u, numero: '51911111111', jid: '1@g.us', args: [], prefijo: '.', esDueno: false, responder: async t => dicho.push(t), dicho, ...extra } }

test('girar: premios válidos y el más raro es el jackpot', () => {
  assert.equal(girar(() => 0).id, PREMIOS[0].id)
  assert.equal(girar(() => 0.9999).id, 'jackpot')
  for (let i = 0; i < 300; i++) { const r = girar(); assert.ok(r.cantidad >= r.rango[0] && r.cantidad <= r.rango[1]) }
})

test('gachadiario: da premio una vez al día y VIP suma un boleto', async () => {
  const u = nuevoUsuario(); const c = ctxDe(u)
  await gachadiario.ejecutar({}, {}, c)
  assert.ok(u.ultimoGachaDiario > 0)
  assert.ok(u.monedas > 0 || u.xp > 0 || u.boletos > 0)
  const otra = ctxDe(u); await gachadiario.ejecutar({}, {}, otra)
  assert.match(otra.dicho[0], /Vuelve en/)
  const v = nuevoUsuario({ vipHasta: Date.now() + 86400000 }); await gachadiario.ejecutar({}, {}, ctxDe(v))
  assert.ok(v.boletos >= 1)
})

test('un boleto paga una tirada de gacha sin gastar monedas', async () => {
  const u = nuevoUsuario({ boletos: 1, monedas: 0 })
  const c = ctxDe(u, { web: true, enviar: async () => {} })
  await gacha.ejecutar({}, {}, c)
  assert.equal(u.boletos, 0); assert.equal(u.monedas, 0)
  assert.equal(Object.values(u.coleccion).reduce((a, b) => a + b, 0), 1)
  const sin = ctxDe(nuevoUsuario({ monedas: 0 }), { web: true }); await gacha.ejecutar({}, {}, sin)
  assert.match(sin.dicho[0], /\S/) // sin boleto ni monedas no tira
})

test('topgacha: ordena por personajes distintos y desempata por rareza', () => {
  const [leg, epi] = [catalogo().find(c => c.rareza === 'Legendaria').nombre, catalogo().find(c => c.rareza === 'Épica').nombre]
  const comunes = catalogo().filter(c => c.rareza === 'Común').slice(0, 2).map(c => c.nombre)
  const lista = rankingGacha({
    a: { nombre: 'A', coleccion: { [comunes[0]]: 3, [comunes[1]]: 1 } },
    b: { nombre: 'B', coleccion: { [leg]: 1, [comunes[0]]: 1 } },
    c: { nombre: 'C', coleccion: { [epi]: 1, [comunes[0]]: 1 } },
    d: { nombre: 'D', coleccion: {} }
  })
  assert.deepEqual(lista.map(x => x.numero), ['b', 'c', 'a']) // d no entra; b gana por legendario, c por épico
  assert.deepEqual(resumen({ coleccion: { [leg]: 2 } }), { distintos: 1, legendarios: 1, epicos: 0 })
})

test('topgacha responde con y sin jugadores', async () => {
  const c = ctxDe(nuevoUsuario()); await topgacha.ejecutar({}, {}, c)
  assert.match(c.dicho[0], /\S/)
})

test('autoadmin: solo dueño y grupo, promueve o avisa', async () => {
  assert.equal(autoadmin.soloDueno, true); assert.equal(autoadmin.soloGrupo, true)
  const llamadas = []
  const meta = { participants: [{ id: '51900000000@s.whatsapp.net', admin: 'admin' }, { id: '51911111111@s.whatsapp.net' }] }
  const sock = { user: { id: '51900000000:1@s.whatsapp.net' }, groupMetadata: async () => meta, groupParticipantsUpdate: async (...a) => llamadas.push(a) }
  const c = ctxDe(nuevoUsuario(), { esDueno: true }); await autoadmin.ejecutar(sock, {}, c)
  assert.deepEqual(llamadas[0].slice(1), [['51911111111@s.whatsapp.net'], 'promote'])
  meta.participants[1].admin = 'admin'
  const ya = ctxDe(nuevoUsuario(), { esDueno: true }); await autoadmin.ejecutar(sock, {}, ya)
  assert.match(ya.dicho[0], /Ya eres admin/); assert.equal(llamadas.length, 1)
  const sinBot = ctxDe(nuevoUsuario()); await autoadmin.ejecutar({ ...sock, user: { id: '51933333333:1@s.whatsapp.net' } }, {}, sinBot)
  assert.match(sinBot.dicho[0], /admin/); assert.equal(llamadas.length, 1)
})

test('getcanal entiende enlaces y lee los datos del canal', async () => {
  assert.equal(codigoDeCanal('https://whatsapp.com/channel/0029VbCv5KCAe5Vpc1nH6u1Y'), '0029VbCv5KCAe5Vpc1nH6u1Y')
  assert.equal(codigoDeCanal('hola'), '')
  const c = ctxDe(nuevoUsuario(), { args: ['https://whatsapp.com/channel/0029VbCv5KCAe5Vpc1nH6u1Y'] })
  await getcanal.ejecutar({ newsletterMetadata: async (tipo, k) => ({ id: '120@newsletter', name: 'Canal', subscribers: 1500, k }) }, {}, c)
  assert.match(c.dicho[0], /120@newsletter/); assert.match(c.dicho[0], /Canal/)
  const mal = ctxDe(nuevoUsuario(), { args: ['x'] }); await getcanal.ejecutar({}, {}, mal); assert.match(mal.dicho[0], /enlace/)
  const roto = ctxDe(nuevoUsuario(), { args: ['0029VbCv5KCAe5Vpc1nH6u1Y'] })
  await getcanal.ejecutar({ newsletterMetadata: async () => { throw new Error('boom') } }, {}, roto); assert.match(roto.dicho[0], /boom/)
})

test('revisar detecta ayudas largas, falta de ícono y categoría', () => {
  assert.deepEqual(problemasDe({ nombre: 'ping', categoria: 'general', ayuda: 'ok' }), [])
  const p = problemasDe({ nombre: 'inventado', ayuda: 'x'.repeat(80) })
  assert.equal(p.length, 3)
})

test('revisar responde y los comandos nuevos tienen ayuda corta', async () => {
  const c = ctxDe(nuevoUsuario(), { esDueno: true }); await revisar.ejecutar({}, {}, c)
  assert.match(c.dicho[0], /comandos cargados/)
  for (const h of [gachadiario, topgacha, autoadmin, getcanal, revisar]) assert.ok(h.ayuda.length <= 72, h.nombre)
  assert.equal(typeof usuario, 'function')
})

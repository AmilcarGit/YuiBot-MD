import test from 'node:test'
import assert from 'node:assert/strict'
import { GARANTIA, VALOR, aceptarOferta, buscar, catalogo, crearOferta, faltanParaGarantia, ofertaPara, progreso, rechazarOferta, tirarDiez, tirarUna, vender, venderRepetidos } from '../nucleo/gacha.js'
import gacha from '../habilidades/economia/gacha.js'
import harem from '../habilidades/economia/harem.js'
import vend from '../habilidades/economia/vender.js'
import intercambiar from '../habilidades/economia/intercambiar.js'
import aceptar from '../habilidades/economia/aceptar.js'

const jugador = (extra = {}) => ({ registrado: true, nombre: 'J', monedas: 0, coleccion: {}, inventario: {}, logros: [], ...extra })
const azarFijo = (...v) => { let i = 0; return () => v[i++ % v.length] }

test('buscar ignora tildes y mayúsculas, acepta el comienzo y avisa si es ambiguo', () => {
  assert.equal(buscar('espadachin carmesi').nombre, 'Espadachín Carmesí')
  assert.equal(buscar('yui').nombre, 'Yui, Guardiana del Alma')
  assert.equal(buscar('reina').nombre, 'Reina de las Estrellas')
  const amb = buscar('a', ['Aprendiz', 'Arquero'])
  assert.equal(amb.nombre, null); assert.equal(amb.opciones.length, 2)
  assert.equal(buscar('zzz').nombre, null)
})

test('tirarUna: la garantía da Épica o mejor tras GARANTIA tiradas sin ella y se reinicia', () => {
  const u = jugador({ garantia: GARANTIA - 1 })
  const t = tirarUna(u, { azar: azarFijo(0.0, 0.0) }) // azar mínimo daría Común sin garantía
  assert.ok(['Épica', 'Legendaria'].includes(t.rareza)); assert.equal(t.garantizada, true)
  assert.equal(u.garantia, 0)
  const c = tirarUna(u, { azar: azarFijo(0.0, 0.0) })
  assert.equal(c.rareza, 'Común'); assert.equal(u.garantia, 1)
  assert.equal(faltanParaGarantia(u), GARANTIA - 1)
})

test('tirarUna marca nuevos y cuenta repetidos', () => {
  const u = jugador()
  assert.equal(tirarUna(u, { azar: azarFijo(0, 0) }).nuevo, true)
  assert.equal(tirarUna(u, { azar: azarFijo(0, 0) }).nuevo, false)
  assert.equal(u.coleccion.Aprendiz, 2)
})

test('tirarDiez siempre trae al menos una Rara o mejor', () => {
  for (let i = 0; i < 50; i++) {
    const lista = tirarDiez(jugador(), { azar: i < 25 ? azarFijo(0, 0) : Math.random })
    assert.equal(lista.length, 10)
    assert.ok(lista.some(t => t.rareza !== 'Común'))
  }
})

test('vender deja siempre una copia y paga según la rareza', () => {
  const u = jugador({ coleccion: { Aprendiz: 3, Hechicera: 1, 'Caballera de Luz': 2 } })
  assert.throws(() => vender(u, 'Hechicera'), /siempre te quedas/)
  const r = vender(u, 'Aprendiz', 9)
  assert.equal(r.vendidos, 2); assert.equal(u.coleccion.Aprendiz, 1); assert.equal(u.monedas, 2 * VALOR.Común)
  const todo = venderRepetidos(u) // la Épica repetida no se vende sola
  assert.equal(todo.vendidos, 0); assert.equal(u.coleccion['Caballera de Luz'], 2)
  u.coleccion.Bardo = 4
  assert.equal(venderRepetidos(u).monedas, 3 * VALOR.Rara)
})

test('progreso cuenta lo descubierto', () => {
  const p = progreso(jugador({ coleccion: { Aprendiz: 2, 'Reina de las Estrellas': 1 } }))
  assert.equal(p.tengo, 2); assert.equal(p.total, catalogo().length)
})

test('intercambio: crea, valida, acepta y mueve los personajes', () => {
  const a = jugador({ nombre: 'A', coleccion: { Aprendiz: 1, Guardia: 2 } })
  const b = jugador({ nombre: 'B', coleccion: { Hechicera: 1 } })
  const usuarios = { 1: a, 2: b }
  assert.throws(() => crearOferta({ de: '1', a: '1', doy: 'Aprendiz', pido: 'Aprendiz', usuarios }), /contigo/)
  assert.throws(() => crearOferta({ de: '1', a: '2', doy: 'Bardo', pido: 'Hechicera', usuarios }), /No tienes/)
  assert.throws(() => crearOferta({ de: '1', a: '2', doy: 'Aprendiz', pido: 'Bardo', usuarios }), /no tiene/)
  crearOferta({ de: '1', a: '2', doy: 'Aprendiz', pido: 'Hechicera', usuarios })
  assert.equal(ofertaPara('2').doy, 'Aprendiz')
  aceptarOferta('2', usuarios)
  assert.deepEqual(a.coleccion, { Guardia: 2, Hechicera: 1 })
  assert.deepEqual(b.coleccion, { Aprendiz: 1 })
  assert.throws(() => aceptarOferta('2', usuarios), /ninguna oferta/)
})

test('intercambio: vence, se rechaza y no se cierra si alguien ya no tiene el personaje', () => {
  const a = jugador({ coleccion: { Aprendiz: 1 } }), b = jugador({ coleccion: { Hechicera: 1 } })
  const usuarios = { 1: a, 2: b }
  crearOferta({ de: '1', a: '2', doy: 'Aprendiz', pido: 'Hechicera', usuarios, ahora: 1000 })
  assert.throws(() => aceptarOferta('2', usuarios, 1000 + 999999), /ninguna oferta/)
  crearOferta({ de: '1', a: '2', doy: 'Aprendiz', pido: 'Hechicera', usuarios })
  assert.equal(rechazarOferta('2'), true); assert.equal(ofertaPara('2'), null)
  crearOferta({ de: '1', a: '2', doy: 'Aprendiz', pido: 'Hechicera', usuarios })
  delete a.coleccion.Aprendiz
  assert.throws(() => aceptarOferta('2', usuarios), /ya no es posible/)
  assert.deepEqual(b.coleccion, { Hechicera: 1 })
})

test('.gacha cobra, .gacha 10 cobra 1800 y sin monedas avisa; .harem y .vender responden', async () => {
  const dichos = []
  const mk = (u, args = []) => ({ usuario: u, args, prefijo: '.', numero: '1', botonesActivos: false, responder: async t => dichos.push(t), enviar: async c => dichos.push(c.text || c.caption || c), botones: async t => dichos.push(t) })
  const u = jugador({ monedas: 2000 })
  await gacha.ejecutar(null, {}, mk(u))
  assert.equal(u.monedas, 1800); assert.equal(Object.values(u.coleccion).reduce((a, b) => a + b, 0), 1)
  await gacha.ejecutar(null, {}, mk(u, ['10']))
  assert.equal(u.monedas, 0); assert.equal(Object.values(u.coleccion).reduce((a, b) => a + b, 0), 11)
  await gacha.ejecutar(null, {}, mk(u))
  assert.match(dichos.at(-1), /200|moneda/i)
  await harem.ejecutar(null, {}, mk(u))
  assert.match(dichos.at(-1), /\d+\/19 \(/)
  u.coleccion = { Aprendiz: 3 }
  await vend.ejecutar(null, {}, mk(u, ['apren', '1']))
  assert.equal(u.coleccion.Aprendiz, 2)
  for (const h of [gacha, harem, vend, intercambiar, aceptar]) assert.ok(h.ayuda.length <= 72 && h.registro)
})

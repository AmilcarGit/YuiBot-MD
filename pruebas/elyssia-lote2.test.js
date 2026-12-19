import test from 'node:test'
import assert from 'node:assert/strict'
import { esVip, darVip, quitarVip, vipDe, premio, espera, apuestaMax, DIA } from '../nucleo/vip.js'
import minar, { picar, MINERALES } from '../habilidades/economia/minar.js'
import cofre, { abrirCofre } from '../habilidades/economia/cofre.js'
import vip from '../habilidades/economia/vip.js'
import darvip from '../habilidades/dueno/darvip.js'
import quitarvip from '../habilidades/dueno/quitarvip.js'
import mayormenor, { multiplicador, resolver } from '../habilidades/juegos/mayormenor.js'
import numero, { recompensa } from '../habilidades/juegos/numero.js'
import ahorcado, { limpiar, nuevaPartida, gano, mostrar, PALABRAS } from '../habilidades/juegos/ahorcado.js'

let contador = 0
const jugador = (monedas = 1000, extra = {}) => ({ usuario: { nombre: 'Ana', monedas, xp: 0, nivel: 1, veces: {}, inventario: {}, logros: [], ultimoMinar: 0, ultimoCofre: 0, vipHasta: 0, ...extra }, numero: `519${++contador}`, jid: `g${contador}@g.us` })
function ctxDe(j, args = [], extra = {}) {
  const dicho = []
  return { ...j, args, prefijo: '.', esDueno: false, esAdmin: false, responder: async t => dicho.push(t), dicho, ...extra }
}

test('vip: dar días, sumar, quitar y el dueño siempre cuenta', () => {
  const u = { vipHasta: 0 }
  assert.equal(esVip(u, 1000), false)
  darVip(u, 30, 1000); assert.equal(u.vipHasta, 1000 + 30 * DIA); assert.equal(esVip(u, 2000), true)
  darVip(u, 5, 2000); assert.equal(u.vipHasta, 1000 + 35 * DIA) // suma al final del VIP vigente
  assert.equal(esVip(u, 1000 + 36 * DIA), false)
  assert.equal(quitarVip(u, 2000), true); assert.equal(quitarVip(u, 2000), false)
  assert.equal(vipDe({ esDueno: true, usuario: { vipHasta: 0 } }), true)
  assert.equal(premio(true, 100), 125); assert.equal(premio(false, 100), 100)
  assert.equal(espera(true, 1000), 700); assert.ok(apuestaMax(true) > apuestaMax(false))
})

test('darvip y quitarvip piden dueño y validan los días', async () => {
  assert.equal(darvip.soloDueno, true); assert.equal(quitarvip.soloDueno, true)
  const c = ctxDe(jugador(), ['abc'])
  await darvip.ejecutar({}, { message: {} }, c)
  assert.match(c.dicho[0], /días/)
  const largo = ctxDe(jugador(), ['400', '51999999999'])
  await darvip.ejecutar({}, { message: {} }, largo)
  assert.match(largo.dicho[0], /días/)
})

test('vip muestra el estado y las ventajas', async () => {
  const c = ctxDe(jugador()); await vip.ejecutar({}, {}, c)
  assert.match(c.dicho[0], /No tienes VIP/); assert.match(c.dicho[0], /Ventajas/)
  const v = ctxDe(jugador(0, { vipHasta: Date.now() + DIA })); await vip.ejecutar({}, {}, v)
  assert.match(v.dicho[0], /VIP activo/)
  const d = ctxDe(jugador(), [], { esDueno: true }); await vip.ejecutar({}, {}, d)
  assert.match(d.dicho[0], /dueño/)
})

test('minar: picar da mineral o piedras y respeta la espera', async () => {
  assert.equal(picar(() => 0.05), null)
  assert.equal(picar(() => 0.6).mineral.nombre, MINERALES[1].nombre)
  for (let i = 0; i < 200; i++) { const r = picar(); if (r) assert.ok(r.base >= r.mineral.pago[0] && r.base <= r.mineral.pago[1]) }
  const j = jugador(0)
  const c = ctxDe(j); await minar.ejecutar({}, {}, c)
  assert.ok(j.usuario.ultimoMinar > 0 && j.usuario.xp === 20)
  const otra = ctxDe(j); await minar.ejecutar({}, {}, otra)
  assert.match(otra.dicho[0], /Vuelve en/)
})

test('cofre: VIP se queda con la mejor de dos tiradas y hay espera de 6 h', async () => {
  const valores = [0.99, 0.5, 0.0, 0.0] // 1ª: épico sin tocar suelo; 2ª: común mínimo
  let i = 0
  const r = abrirCofre(true, () => valores[i++ % valores.length])
  assert.ok(r.monedas >= 800)
  const j = jugador(0); const c = ctxDe(j); await cofre.ejecutar({}, {}, c)
  assert.ok(j.usuario.monedas >= 100)
  const otra = ctxDe(j); await cofre.ejecutar({}, {}, otra)
  assert.match(otra.dicho[0], /próximo cofre/)
})

test('mayormenor: pagos justos (nunca ganas de más), empate y opción imposible', () => {
  assert.equal(multiplicador(13, 'mayor'), null); assert.equal(multiplicador(1, 'menor'), null)
  for (let n = 1; n <= 13; n++) for (const e of ['mayor', 'menor']) {
    const mult = multiplicador(n, e, false); const multVip = multiplicador(n, e, true); if (!mult) continue
    assert.ok(((e === 'mayor' ? 13 - n : n - 1) / 13) * multVip < 1)
    const aciertos = e === 'mayor' ? 13 - n : n - 1
    const ev = (aciertos / 13) * mult
    assert.ok(ev < 1, `${n} ${e} EV ${ev}`)
  }
  assert.equal(resolver(5, 5, 'mayor'), 'empate'); assert.equal(resolver(5, 9, 'mayor'), 'gana'); assert.equal(resolver(5, 9, 'menor'), 'pierde')
})

test('mayormenor: apostar descuenta, retirar devuelve y hay límites', async () => {
  const j = jugador(500)
  let c = ctxDe(j, ['5']); await mayormenor.ejecutar({}, {}, c)
  assert.match(c.dicho[0], /apuesta mínima/)
  c = ctxDe(j, ['9999']); await mayormenor.ejecutar({}, {}, c)
  assert.match(c.dicho[0], /máxima|tantas/)
  c = ctxDe(j, ['100']); await mayormenor.ejecutar({}, {}, c)
  assert.equal(j.usuario.monedas, 400)
  c = ctxDe(j, ['retirar']); await mayormenor.ejecutar({}, {}, c)
  assert.equal(j.usuario.monedas, 500)
})

test('mayormenor: elegir termina bien o mal sin dejar monedas de más', async () => {
  const j = jugador(1000)
  await mayormenor.ejecutar({}, {}, ctxDe(j, ['100']))
  let c
  for (let i = 0; i < 12; i++) { c = ctxDe(j, ['mayor']); await mayormenor.ejecutar({}, {}, c); if (/Fallaste|aciertos seguidos|no hay carta/.test(c.dicho[0]) && !/no hay carta/.test(c.dicho[0])) break }
  const c2 = ctxDe(j, ['retirar']); await mayormenor.ejecutar({}, {}, c2)
  assert.ok(Number.isFinite(j.usuario.monedas) && j.usuario.monedas >= 0)
})

test('numero: pistas, premio y rendirse', async () => {
  assert.equal(recompensa(7), 260)
  const j = jugador(0)
  let c = ctxDe(j, ['50']); await numero.ejecutar({}, {}, c); assert.match(c.dicho[0], /No tienes partida/)
  c = ctxDe(j); await numero.ejecutar({}, {}, c); assert.match(c.dicho[0], /1 al 100/)
  let gano = false
  for (let n = 1; n <= 100 && !gano; n++) { c = ctxDe(j, [String(n)]); await numero.ejecutar({}, {}, c); gano = /Era el/.test(c.dicho[0]) && /🎉/.test(c.dicho[0]); if (/Se acabaron/.test(c.dicho[0])) break }
  assert.ok(j.usuario.monedas >= 0)
  c = ctxDe(j, ['abc']); await numero.ejecutar({}, {}, c)
  c = ctxDe(j); await numero.ejecutar({}, {}, c)
  c = ctxDe(j, ['rendirse']); await numero.ejecutar({}, {}, c); assert.match(c.dicho[0], /Era el/)
})

test('ahorcado: letras, tablero, victoria y palabras válidas', async () => {
  assert.equal(limpiar('Canción'), 'cancion'); assert.equal(limpiar(' A! '), 'a')
  for (const lista of Object.values(PALABRAS)) for (const w of lista) assert.match(w, /^[a-z]+$/)
  const p = nuevaPartida(() => 0)
  assert.equal(p.palabra, PALABRAS.Animal[0]); assert.equal(mostrar(p).replace(/ /g, ''), '_'.repeat(p.palabra.length))
  for (const l of p.palabra) p.aciertos.add(l)
  assert.equal(gano(p), true)

  const j = jugador(0)
  let c = ctxDe(j); await ahorcado.ejecutar({}, {}, c); assert.match(c.dicho[0], /Categoría/)
  c = ctxDe(j, ['pista']); await ahorcado.ejecutar({}, {}, c)
  assert.match(c.dicho[0], /cuesta 100/) // sin VIP y sin monedas
  c = ctxDe(j, ['1']); await ahorcado.ejecutar({}, {}, c); assert.match(c.dicho[0], /letra o la palabra/)
  c = ctxDe(j, ['rendirse']); await ahorcado.ejecutar({}, {}, c); assert.match(c.dicho[0], /Espera un minuto/)
  c = ctxDe(j, ['rendirse'], { esAdmin: true }); await ahorcado.ejecutar({}, {}, c); assert.match(c.dicho[0], /La palabra era/)
})

test('ahorcado: VIP tiene 3 pistas gratis y puede completar la palabra', async () => {
  const j = jugador(0, { vipHasta: Date.now() + DIA })
  await ahorcado.ejecutar({}, {}, ctxDe(j))
  const salidas = []
  for (let i = 0; i < 4; i++) { const c = ctxDe(j, ['pista']); await ahorcado.ejecutar({}, {}, c); salidas.push(c.dicho[0]) }
  assert.ok(salidas.slice(0, 3).every(s => !/Ya usaste/.test(s)) || salidas.some(s => /Palabra completa/.test(s)))
  assert.equal(j.usuario.monedas >= 0, true)
})

test('los comandos nuevos tienen ayuda corta', () => {
  for (const h of [vip, darvip, quitarvip, minar, cofre, mayormenor, numero, ahorcado]) assert.ok(h.ayuda.length <= 72, h.nombre)
})

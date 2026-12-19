import test from 'node:test'
import assert from 'node:assert/strict'
import pokemon, { RAREZAS, elegirRareza, obtener } from '../habilidades/juegos/pokemon.js'
import pokedex from '../habilidades/juegos/pokedex.js'

const falso = { id: 25, name: 'pikachu', types: [{ type: { name: 'electric' } }], stats: [{ base_stat: 35, stat: { name: 'hp' } }, { base_stat: 55, stat: { name: 'attack' } }], sprites: { other: { 'official-artwork': { front_default: 'https://img/25.png' } } } }
const pedirOk = async () => ({ ok: true, json: async () => falso })
const ctxDe = u => { const dicho = []; return { usuario: u, numero: '5', jid: '1@g.us', args: [], prefijo: '.', responder: async t => dicho.push(t), enviar: async t => dicho.push(t), botones: async t => dicho.push(t), botonesActivos: true, dicho } }
const nuevo = () => ({ nombre: 'Ana', monedas: 0, xp: 0, nivel: 1, ultimoPokemon: 0, pokedex: {}, vipHasta: 0 })

test('elegirRareza respeta probabilidades', () => {
  assert.equal(elegirRareza(() => 0).nombre, 'Común')
  assert.equal(elegirRareza(() => 0.999).nombre, 'Legendaria')
  assert.equal(RAREZAS.reduce((a, r) => a + r.prob, 0).toFixed(2), '1.00')
})

test('obtener transforma la respuesta de PokeAPI', async () => {
  const p = await obtener(25, pedirOk)
  assert.deepEqual([p.nombre, p.tipos, p.vida, p.ataque, p.imagen], ['Pikachu', 'electric', 35, 55, 'https://img/25.png'])
  await assert.rejects(obtener(1, async () => ({ ok: false, status: 500 })))
})

test('pokemon: captura, guarda en la pokédex y respeta la espera', async () => {
  const real = globalThis.fetch; globalThis.fetch = pedirOk
  try {
    const u = nuevo(); const c = ctxDe(u)
    await pokemon.ejecutar({}, {}, c)
    assert.ok(u.monedas > 0 && u.ultimoPokemon > 0)
    assert.equal(u.pokedex[25].veces, 1)
    const otra = ctxDe(u); await pokemon.ejecutar({}, {}, otra)
    assert.match(otra.dicho[0], /Espera/)
    const d = ctxDe(u); await pokedex.ejecutar({}, {}, d)
    assert.match(d.dicho[0], /Pikachu/)
  } finally { globalThis.fetch = real }
})

test('pokemon: si la API falla avisa sin cobrar ni gastar la espera', async () => {
  const real = globalThis.fetch; globalThis.fetch = async () => { throw new Error('red') }
  const err = console.error; console.error = () => {}
  try {
    const u = nuevo(); const c = ctxDe(u)
    await pokemon.ejecutar({}, {}, c)
    assert.match(c.dicho[0], /No pude contactar/)
    assert.equal(u.monedas, 0); assert.equal(u.ultimoPokemon, 0)
  } finally { globalThis.fetch = real; console.error = err }
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { elegirMejor, puntaje, segundos } from '../nucleo/eleccion.js'

const v = (titulo, duracion = '3:30', canal = '') => ({ titulo, duracion, canal, url: `https://youtu.be/${titulo.length}${duracion}` })

test('segundos entiende m:ss y h:mm:ss', () => {
  assert.equal(segundos('3:30'), 210); assert.equal(segundos('1:02:03'), 3723); assert.equal(segundos('x'), null)
})

test('prefiere el original sobre remix, cover o en vivo aunque salgan primero', () => {
  const lista = [v('Despacito (Remix)'), v('Despacito cover acústico'), v('Luis Fonsi - Despacito ft. Daddy Yankee (Official Video)', '4:41', 'Luis Fonsi'), v('Despacito en vivo concierto')]
  const { mejor, otros } = elegirMejor('despacito luis fonsi', lista)
  assert.match(mejor.titulo, /Official Video/); assert.equal(otros.length, 3)
})

test('si la persona pide el remix o el cover, no lo penaliza', () => {
  const lista = [v('Bad Bunny - Tití Me Preguntó'), v('Tití Me Preguntó (Remix) Bad Bunny')]
  assert.match(elegirMejor('titi me pregunto remix', lista).mejor.titulo, /Remix/)
})

test('prefiere el que contiene las palabras pedidas y evita compilaciones largas', () => {
  const lista = [v('Las mejores canciones 2026 mix completo', '1:02:00'), v('Shakira - Acróstico', '3:20', 'Shakira')]
  assert.match(elegirMejor('shakira acrostico', lista).mejor.titulo, /Acróstico/)
  assert.ok(puntaje('mix 2026', lista[0]) > puntaje('canción', lista[0]))
})

test('con empate, gana el orden original del buscador', () => {
  const a = v('Canción X'), b = v('Canción X', '3:31')
  assert.equal(elegirMejor('cancion x', [a, b]).mejor, a)
  assert.equal(elegirMejor('x', []).mejor, null)
})

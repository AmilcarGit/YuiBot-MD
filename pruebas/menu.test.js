// Código Oficial de YuiBot-MD.by AmilcarGit
import test from 'node:test'
import assert from 'node:assert/strict'
import { menuCompacto } from '../habilidades/general/menu.js'
import { temaPara } from '../estilo/index.js'

test('la cabecera del menú es una tarjeta corta con los datos de quien lo pidió', () => {
  const nombres = n => Array.from({ length: n }, (_, i) => `cmd${i}`)
  const texto = menuCompacto({
    tema: temaPara('navidad'), nombre: 'Anali', prefijo: '.', total: 38, usuario: { nivel: 3, xp: 45, monedas: 1250, racha: 4 }, ahora: new Date('2026-11-27T10:56:00Z')
  })
  assert.match(texto, /Anali/); assert.match(texto, /Prefijo \*\.\*/); assert.match(texto, /Buenas madrugadas|Buenos días|Buenas tardes|Buenas noches/); assert.match(texto, /Aprendiz/); assert.match(texto, /Prueba:/); assert.match(texto, /yuibot-datos\.vercel\.app\/yui/); assert.doesNotMatch(texto, /General 6/); assert.match(texto, /Nivel \*3\*/); assert.match(texto, /▰+▱+ \d+%/); assert.match(texto, /1[.,]250/); assert.match(texto, /Racha 4/); assert.doesNotMatch(texto, /cmd0/); assert.match(texto, /Toca \*Leer más\*/)
  assert.ok(texto.split('\n').length <= 12)
})

test('el menú completo es un solo mensaje: cabecera, "Leer más" invisible y un comando por línea', async () => {
  const { LEER_MAS, bloqueCategoria } = await import('../habilidades/general/menu.js')
  assert.equal(LEER_MAS.length, 4001); assert.match(LEER_MAS, /^\u200e+$/)
  const b = bloqueCategoria({ clave: 'juegos', comandos: [{ nombre: 'dado', ayuda: 'Tira un dado: .dado' }, { nombre: 'ahorcado', ayuda: 'Adivina la palabra' }], tema: temaPara('navidad'), prefijo: '.' })
  assert.match(b, /\.ahorcado › Adivina la palabra/); assert.match(b, /\.dado › Tira un dado/)
  assert.ok(b.indexOf('.ahorcado') < b.indexOf('.dado'))
})

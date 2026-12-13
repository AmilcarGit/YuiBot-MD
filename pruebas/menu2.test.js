// Código Oficial de YuiBot-MD.by AmilcarGit
import test from 'node:test'
import assert from 'node:assert/strict'
import { resolverCategoria, desplegableCategorias, desplegableComandos } from '../habilidades/general/menu.js'
import { temaPara } from '../estilo/index.js'

const claves = ['general', 'economia', 'juegos', 'descargas', 'herramientas', 'stickers', 'grupo', 'subbots', 'dueno']
test('resolverCategoria acepta tildes, singulares y prefijos', () => {
  assert.equal(resolverCategoria('Economía', claves), 'economia')
  assert.equal(resolverCategoria('sticker', claves), 'stickers')
  assert.equal(resolverCategoria('dueño', claves), 'dueno')
  assert.equal(resolverCategoria('sub', claves), 'subbots')
  assert.equal(resolverCategoria('xyz', claves), null)
  assert.equal(resolverCategoria('', claves), null)
})
test('el primer nivel cabe en una sola sección y el segundo no pierde comandos', () => {
  const tema = temaPara('navidad')
  const porCategoria = new Map(claves.map(c => [c, [{ nombre: c }]]))
  const d = desplegableCategorias({ claves, porCategoria, tema })
  assert.equal(d.secciones.length, 1); assert.equal(d.secciones[0].filas.length, 9)
  const comandos = Array.from({ length: 34 }, (_, i) => ({ nombre: `c${i}`, ayuda: 'x' }))
  const c = desplegableComandos({ clave: 'grupo', comandos, tema, prefijo: '.' })
  assert.ok(c.secciones.length <= 10); assert.equal(c.secciones.flatMap(s => s.filas).length, 34)
  assert.ok(c.secciones.every(s => s.filas.length <= 10))
})

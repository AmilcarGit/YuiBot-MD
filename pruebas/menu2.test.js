// Código Oficial de YuiBot-MD.by AmilcarGit
import test from 'node:test'
import assert from 'node:assert/strict'
import { resolverCategoria } from '../habilidades/general/menu.js'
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

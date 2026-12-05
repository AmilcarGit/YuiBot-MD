// Código Oficial de YuiBot-MD.by AmilcarGit
import test from 'node:test'
import assert from 'node:assert/strict'
import { limpiarTextoSticker, tamanoTexto, grafoTexto, textoASticker, esWebp, ESTILOS_TEXTO, COLORES_TEXTO } from '../nucleo/stickers.js'
import stexto, { leerOpciones, textoCitado } from '../habilidades/stickers/stexto.js'

test('limpiarTextoSticker quita emojis y deja tildes', () => {
  assert.equal(limpiarTextoSticker('Hola 😀 niño ❤️'), 'Hola niño')
  assert.equal(limpiarTextoSticker('😀😀'), '')
})
test('tamanoTexto: más letras o líneas, letra más pequeña y siempre dentro de límites', () => {
  assert.ok(tamanoTexto(['hi']) > tamanoTexto(['holaholaholaho']))
  assert.ok(tamanoTexto(['a', 'b', 'c', 'd']) < tamanoTexto(['a']))
  assert.ok(tamanoTexto(['x'.repeat(40)]) >= 26)
})
test('leerOpciones: estilo y color en cualquier orden, el resto es el texto', () => {
  assert.deepEqual(leerOpciones(['neon', 'rosa', 'te', 'quiero']), { estilo: 'neon', color: 'rosa', texto: 'te quiero' })
  assert.deepEqual(leerOpciones(['Azul', 'Pop', 'neon']), { estilo: 'pop', color: 'azul', texto: 'neon' })
  assert.deepEqual(leerOpciones(['hola', 'neon']), { estilo: '', color: '', texto: 'hola neon' })
})
test('textoCitado lee el texto del mensaje respondido', () => {
  assert.equal(textoCitado({ message: { extendedTextMessage: { text: '.stexto', contextInfo: { quotedMessage: { conversation: 'hola' } } } } }), 'hola')
  assert.equal(textoCitado({ message: { conversation: 'x' } }), '')
})
test('cada estilo genera un WebP real y liviano', async () => {
  for (const e of ESTILOS_TEXTO) {
    const w = await textoASticker('Hola Yui', { estilo: e, color: COLORES_TEXTO.rosa })
    assert.ok(esWebp(w) && w.length < 300 * 1024, e)
  }
  await assert.rejects(textoASticker('😀'), /no tiene letras/)
  assert.equal(grafoTexto({ archivos: ['a'], fuente: '/f.ttf', tam: 50, estilo: 'pop', color: 'fff' }).includes('text_align'), false)
  assert.match(grafoTexto({ archivos: ['a:b.txt', 'c.txt'], fuente: '/f.ttf', tam: 50, estilo: 'neon', color: 'fff' }), /gblur/)
})
test('.stexto: guía sin texto, rechaza largos y envía un sticker', async () => {
  const r = []; const base = { prefijo: '.', numero: '51', usuario: {}, responder: async t => r.push(t), enviar: async c => r.push(c) }
  await stexto.ejecutar({}, { message: {} }, { ...base, args: [] }); assert.match(r[0], /stexto neon rosa/)
  await stexto.ejecutar({}, { message: {} }, { ...base, args: ['a'.repeat(80)] }); assert.match(r[1], /muy largo/)
  await stexto.ejecutar({}, { message: {} }, { ...base, args: ['neon', 'hola'] }); assert.ok(esWebp(r[2].sticker))
})

// Código Oficial de YuiBot-MD.by AmilcarGit
import test from 'node:test'
import assert from 'node:assert/strict'
import ajustes from '../ajustes.js'
import { MAX_POR_DEFECTO } from '../nucleo/advertencias.js'

test('ajustes ordenados: identidad, dueños, canal, advertencias y APIs sin claves en el código (salvo evogb, a pedido del dueño)', () => {
  assert.equal(ajustes.nombre, 'YuiBot-MD'); assert.ok(ajustes.packname && ajustes.autor && ajustes.moneda)
  assert.ok(ajustes.duenos.every(([numero, nombre]) => /^\d{8,}$/.test(numero) && nombre))
  assert.match(ajustes.canal.id, /@newsletter$/); assert.match(ajustes.canal.enlace, /^https:\/\/whatsapp\.com\/channel\//)
  assert.equal(MAX_POR_DEFECTO, ajustes.maxAdvertencias)
  for (const [nombre, a] of Object.entries(ajustes.apis)) { assert.match(a.url, /^https:\/\/[^/]+$/, nombre); if (nombre !== 'evogb') assert.equal(a.clave, null, `${nombre} no debe traer clave en el código`) }
})

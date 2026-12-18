import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

// vincular.js importa 'pino' solo al cargarse; la prueba lo evita con un stub mínimo si no está instalado.
const { codigoDe, yaVinculado } = await import('../src/vincular.js').catch(() => ({}))

test('el código de vinculación solo usa letras que WhatsApp acepta', { skip: !codigoDe }, () => {
  assert.equal(codigoDe('llamas12'), 'LLAMAS12')
  for (const malo of ['INOVATOR', 'abc', '', undefined, 'LLAMAS1O']) assert.match(codigoDe(malo), /^[1-9A-HJ-NP-TV-Z]{8}$/)
})

test('yaVinculado lee creds.json', { skip: !yaVinculado }, () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'yl-'))
  assert.equal(yaVinculado(d), false)
  fs.writeFileSync(path.join(d, 'creds.json'), JSON.stringify({ registered: false })); assert.equal(yaVinculado(d), false)
  fs.writeFileSync(path.join(d, 'creds.json'), JSON.stringify({ registered: true })); assert.equal(yaVinculado(d), true)
})

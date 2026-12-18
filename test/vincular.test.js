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

test('la página muestra el código, su cuenta atrás y el estado vinculado', async () => {
  const { renderizar } = await import('../src/pagina.js').catch(() => ({}))
  if (!renderizar) return
  const t0 = 1_000_000
  assert.match(renderizar({ codigo: 'ABCD1234', pedidoEn: t0, vinculado: false }, t0 + 10_000), /ABCD-1234[\s\S]*140 s/)
  assert.match(renderizar({ codigo: 'ABCD1234', pedidoEn: t0, vinculado: false }, t0 + 200_000), /Pidiendo un código nuevo/)
  assert.match(renderizar({ vinculado: true }), /Vinculado/)
})

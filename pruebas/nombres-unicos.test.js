import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const raiz = path.join(import.meta.dirname, '..', 'habilidades')
const archivos = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? archivos(path.join(d, e.name)) : [path.join(d, e.name)])

test('ningún comando ni alias se repite (el último cargado taparía al otro, p. ej. .kick)', async () => {
  const vistos = new Map(); const repetidos = []
  for (const f of archivos(raiz).filter(f => f.endsWith('.js') && !path.basename(f).startsWith('_'))) {
    const h = (await import(pathToFileURL(f).href)).default
    if (!h?.ejecutar) continue
    for (const n of [h.nombre, ...(h.alias || [])]) vistos.has(n) ? repetidos.push(`"${n}": ${path.basename(vistos.get(n))} y ${path.basename(f)}`) : vistos.set(n, f)
  }
  assert.deepEqual(repetidos, [])
})

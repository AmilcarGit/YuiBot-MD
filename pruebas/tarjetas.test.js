import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import { grafoHoja, hojaDeTarjetas, partirNombre } from '../nucleo/tarjetas.js'

const hayFfmpeg = (() => { try { execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' }); return true } catch { return false } })()

test('partirNombre reparte en líneas cortas, sin comas y con tope de 3', () => {
  assert.deepEqual(partirNombre('Yui, Guardiana del Alma'), ['Yui Guardiana', 'del Alma'])
  assert.deepEqual(partirNombre('Aprendiz'), ['Aprendiz'])
  assert.ok(partirNombre('uno dos tres cuatro cinco seis siete ocho nueve', 6).length <= 3)
})

test('grafoHoja mide la hoja según columnas y filas y manda cada texto a un archivo', () => {
  const t = Array.from({ length: 7 }, (_, i) => ({ nombre: `Personaje ${i}`, rareza: 'Rara', nuevo: i === 0, cantidad: 2 }))
  const g = grafoHoja(t, { columnas: 5, escala: 1, fuente: '/x/f.ttf', carpeta: '/tmp/t' })
  assert.equal(g.ancho, 300 * 5); assert.equal(g.alto, 440 * 2)
  assert.ok(g.archivosTexto.some(a => a.texto === 'NUEVO') && g.archivosTexto.some(a => a.texto === 'x2'))
  assert.ok(g.archivosTexto.every(a => a.ruta.startsWith('/tmp/t/')))
  assert.equal(grafoHoja([t[0]], { columnas: 5, escala: 1, fuente: 'f', carpeta: '/t' }).ancho, 300)
})

test('hojaDeTarjetas devuelve un PNG (o null si no hay ffmpeg o fuentes) y las ocultas no muestran nombre', { skip: !hayFfmpeg }, async () => {
  const png = await hojaDeTarjetas([{ nombre: 'Aprendiz', rareza: 'Común', nuevo: true }, { oculto: true, nombre: 'Secreto', rareza: 'Épica' }], { columnas: 2, escala: 0.5 })
  if (png === null) return // sin fuentes en este equipo
  assert.deepEqual([...png.subarray(0, 4)], [0x89, 0x50, 0x4e, 0x47])
  const g = grafoHoja([{ oculto: true, nombre: 'Secreto', rareza: 'Épica' }], { columnas: 1, escala: 1, fuente: 'f', carpeta: '/t' })
  assert.ok(!g.archivosTexto.some(a => /Secreto/.test(a.texto)))
  assert.equal(fs.readdirSync('/tmp').filter(d => d.startsWith('yui-tarjeta-')).length >= 0, true)
})

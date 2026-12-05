// Código Oficial de YuiBot-MD.by AmilcarGit
import test from 'node:test'
import assert from 'node:assert/strict'
import { alojamiento, bytes, duracion, memoria, cpus } from '../nucleo/sistema.js'
import { textoInfo } from '../habilidades/general/infobot.js'

test('alojamiento: reconoce Railway con sus datos reales', () => {
  const h = alojamiento({ RAILWAY_PROJECT_ID: 'x', RAILWAY_PROJECT_NAME: 'YuiBot', RAILWAY_SERVICE_NAME: 'MD', RAILWAY_REPLICA_REGION: 'us-east4', RAILWAY_GIT_COMMIT_SHA: '48f83ee9999' }, () => false)
  assert.equal(h.plataforma, 'Railway')
  assert.equal(h.commit, '48f83ee')
  assert.ok(h.detalle.includes('Región: us-east4'))
})
test('alojamiento: Termux, Docker y servidor propio', () => {
  assert.equal(alojamiento({ PREFIX: '/data/data/com.termux/files/usr' }, () => false).plataforma, 'Termux (Android)')
  assert.equal(alojamiento({}, p => p === '/.dockerenv').plataforma, 'Docker')
})
test('formatos', () => {
  assert.equal(bytes(1536), '1.5 KB')
  assert.equal(duracion(90061), '1 d 1 h 1 min')
})
test('memoria y cpu salen del sistema real', () => {
  const m = memoria(); assert.ok(m.total > 0 && m.usada > 0)
  assert.ok(cpus().nucleos >= 1)
})
test('textoInfo no inventa: sin disco ni ffmpeg lo dice', () => {
  const t = textoInfo({ host: { plataforma: 'Railway', detalle: [] }, so: 'Debian', arq: 'linux/x64', cpu: cpus(), mem: memoria(), proceso: process.memoryUsage(), disco: null, ffmpeg: null, red: null, activoBot: 5, activoEquipo: 9, node: process.version }, { nombre: 'Yui', version: '1', ms: 3, conexion: 'x', comandos: 1, usuarios: 0, subbots: 0, prefijos: '.' })
  assert.match(t, /no instalado/); assert.match(t, /sin respuesta/); assert.match(t, /Railway/)
})

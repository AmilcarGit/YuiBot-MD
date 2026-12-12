import test from 'node:test'
import assert from 'node:assert/strict'
import { commitLocal, commitsRemotos, revisar, puedeActualizarse, instalar } from '../nucleo/actualizar.js'
import { argsCookies } from '../nucleo/descargas.js'
import update from '../habilidades/dueno/update.js'

const sha = n => String(n).repeat(40).slice(0, 40)
const api = shas => async () => ({ ok: true, json: async () => shas.map((s, i) => ({ sha: s, commit: { message: `cambio ${i}\ncuerpo`, committer: { date: '2026-12-01T00:00:00Z' } } })) })
const sinGit = { existe: () => false }

test('commitLocal usa git y, sin .git, la variable de la plataforma', async () => {
  assert.equal(await commitLocal({ existe: () => true, run: async () => 'abc' }), 'abc')
  assert.equal(await commitLocal({ existe: () => false, env: { RAILWAY_GIT_COMMIT_SHA: 'def' } }), 'def')
  assert.equal(await commitLocal({ existe: () => false, env: {} }), '')
})

test('commitsRemotos toma el título y falla con mensaje claro', async () => {
  const r = await commitsRemotos({ buscar: api([sha(1)]) })
  assert.equal(r[0].titulo, 'cambio 0')
  await assert.rejects(commitsRemotos({ buscar: async () => ({ ok: false, status: 403 }) }), /limitó/)
})

test('revisar: al día, atrasado, desconocido y muy viejo', async () => {
  const buscar = api([sha(3), sha(2), sha(1)])
  const dep = c => ({ buscar, existe: () => true, run: async () => c })
  assert.equal((await revisar(dep(sha(3)))).alDia, true)
  const atras = await revisar(dep(sha(1)))
  assert.equal(atras.nuevos.length, 2); assert.equal(atras.alDia, false)
  assert.equal((await revisar({ buscar, existe: () => false, env: {} })).desconocido, true)
  const viejo = await revisar(dep(sha(9)))
  assert.equal(viejo.muchos, true)
})

test('puedeActualizarse: no en contenedores ni sin .git', () => {
  assert.equal(puedeActualizarse({ existe: () => true, aloja: { plataforma: 'Railway', contenedor: true } }).ok, false)
  assert.equal(puedeActualizarse({ existe: () => false, aloja: { plataforma: 'Termux', contenedor: false } }).ok, false)
  assert.equal(puedeActualizarse({ existe: () => true, aloja: { plataforma: 'Termux', contenedor: false } }).ok, true)
})

test('instalar: reinstala dependencias solo si cambió package.json y rechaza cambios locales', async () => {
  const llamadas = []
  const run = (cambios, estado = '') => async (cmd, args) => {
    llamadas.push([cmd, ...args].join(' '))
    if (args[0] === 'rev-parse') return llamadas.filter(l => l.includes('rev-parse')).length === 1 ? 'a1' : 'b2'
    if (args[0] === 'status') return estado
    if (args[0] === 'diff') return cambios
    return ''
  }
  assert.equal((await instalar({ run: run('habilidades/x.js') })).npm, false)
  llamadas.length = 0
  assert.equal((await instalar({ run: run('package.json\nyui.js') })).npm, true)
  assert.ok(llamadas.some(l => l.startsWith('npm install')))
  await assert.rejects(instalar({ run: run('', ' M yui.js') }), /modificados/)
})

test('argsCookies usa YT_COOKIES o data/cookies.txt si existen', () => {
  assert.deepEqual(argsCookies({ YT_COOKIES: '/x/c.txt' }, r => r === '/x/c.txt'), ['--cookies', '/x/c.txt'])
  assert.deepEqual(argsCookies({}, () => false), [])
  assert.equal(argsCookies({ DATA_DIR: '/vol/data' }, r => r.endsWith('cookies.txt'))[1], '/vol/data/cookies.txt')
})

test('.update es solo del dueño y cabe en el menú', () => {
  assert.equal(update.soloDueno, true)
  assert.ok(update.ayuda.length <= 72)
})

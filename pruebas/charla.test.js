// Código Oficial de YuiBot-MD.by AmilcarGit
import test from 'node:test'
import assert from 'node:assert/strict'
import { charlaLibre, REGLAS_IA, SISTEMA_IA, MAX_DIARIO, estado, separarAccion, instruccionesAcciones } from '../nucleo/charla.js'

const crear = (extra = {}) => {
  const salidas = []
  const ctx = { numero: `n${Math.random()}`, grupo: false, texto: 'hola', usuario: {}, prefijo: '.',
    responder: async c => { salidas.push(c) }, botones: async (c, l) => { salidas.push({ c, l }) }, ...extra }
  return { ctx, salidas }
}

test('sin aceptar: muestra términos con botones y no llama a la IA', async () => {
  const { ctx, salidas } = crear()
  let llamadas = 0
  assert.equal(await charlaLibre(ctx, { ia: async () => { llamadas++; return 'x' } }), true)
  assert.equal(llamadas, 0)
  assert.match(salidas[0].c, /Términos y reglas/)
  assert.deepEqual(salidas[0].l.map(b => b.cmd), ['iaacepto', 'iareglas', 'iaoff'])
  // el aviso no se repite enseguida
  await charlaLibre(ctx, { ia: async () => 'x' })
  assert.equal(salidas.length, 1)
})

test('aceptado: responde con la IA, con reglas en el sistema e historial', async () => {
  const { ctx, salidas } = crear()
  estado(ctx.usuario).acepto = 1
  let visto
  const ia = async (t, o) => { visto = o; return 'respuesta' }
  await charlaLibre(ctx, { ia, ahora: 1e12 })
  assert.equal(salidas[0], '🎀 respuesta')
  assert.equal(visto.sistema, SISTEMA_IA)
  assert.match(SISTEMA_IA, /REGLAS OBLIGATORIAS/)
  ctx.texto = 'otra'
  await charlaLibre(ctx, { ia, ahora: 1e12 + 7000 })
  assert.equal(visto.historial.length, 2)
})

test('desactivada, grupos y texto vacío: no hace nada', async () => {
  const a = crear(); estado(a.ctx.usuario).activa = false
  assert.equal(await charlaLibre(a.ctx), false)
  assert.equal(await charlaLibre(crear({ grupo: true }).ctx), false)
  assert.equal(await charlaLibre(crear({ texto: '  ' }).ctx), false)
})

test('límites: espera entre mensajes, largo y tope diario', async () => {
  const { ctx, salidas } = crear()
  estado(ctx.usuario).acepto = 1
  const ia = async () => 'ok'
  await charlaLibre(ctx, { ia, ahora: 5e12 })
  await charlaLibre(ctx, { ia, ahora: 5e12 + 1000 })
  assert.match(salidas[1], /momentito/)
  ctx.texto = 'a'.repeat(700)
  await charlaLibre(ctx, { ia, ahora: 5e12 + 20000 })
  assert.match(salidas[2], /muy largo/)
  ctx.texto = 'hola'
  estado(ctx.usuario).usos = MAX_DIARIO
  await charlaLibre(ctx, { ia, ahora: 5e12 + 40000 })
  assert.match(salidas[3], /límite/)
})

test('si la IA falla avisa y no gasta cupo', async () => {
  const { ctx, salidas } = crear()
  estado(ctx.usuario).acepto = 1
  await charlaLibre(ctx, { ia: async () => { throw new Error('x') }, ahora: 6e12 })
  assert.match(salidas[0], /no responde/)
  assert.equal(estado(ctx.usuario).usos, 0)
})

test('las reglas cubren lo esencial', () => {
  for (const t of [/ilegal/, /menores/, /contraseñas/, /por día/, /iaborrar/]) assert.match(REGLAS_IA, t)
})

test('sub-bots: la IA y las reglas usan el nombre propio del bot y cada bot guarda su charla', async () => {
  const { sistemaDe, reglasDe, conNombre } = await import('../nucleo/charla.js')
  assert.match(sistemaDe('Nube'), /Eres Nube/)
  assert.doesNotMatch(reglasDe('Nube'), /\bYui\b/)
  assert.equal(conNombre('Hola Yui', undefined), 'Hola Yui')
  const { ctx } = crear({ nombreBot: 'Nube' })
  estado(ctx.usuario).acepto = 1
  let visto
  await charlaLibre(ctx, { ia: async (t, o) => { visto = o; return 'ok' }, ahora: 8e12 })
  assert.match(visto.sistema, /Eres Nube/)
  // otro bot (nombre distinto) con el mismo usuario no hereda el historial
  const otro = crear({ nombreBot: 'Yui', numero: ctx.numero, usuario: ctx.usuario })
  await charlaLibre(otro.ctx, { ia: async (t, o) => { visto = o; return 'ok2' }, ahora: 8e12 + 9000 })
  assert.equal(visto.historial.length, 0)
})

test('sub-bots no tienen IA: ni charla automática ni comandos de IA', async () => {
  const { ctx, salidas } = crear({ esSubbot: true })
  estado(ctx.usuario).acepto = 1
  let llamadas = 0
  assert.equal(await charlaLibre(ctx, { ia: async () => { llamadas++; return 'x' }, ahora: 9e12 }), false)
  assert.equal(llamadas, 0)
  assert.equal(salidas.length, 0)
  for (const f of ['ia', 'iareglas', 'iaacepto', 'iaoff', 'iaborrar']) {
    const h = (await import(`../habilidades/herramientas/${f}.js`)).default
    assert.equal(h.soloPrincipal, true, f)
  }
})

test('separarAccion: saca la marca [[cmd: ...]] y deja el texto', () => {
  assert.deepEqual(separarAccion('Claro, busco el clima ☀️ [[cmd: clima  Lima Perú]]'), { texto: 'Claro, busco el clima ☀️', accion: { nombre: 'clima', args: 'Lima Perú' } })
  assert.deepEqual(separarAccion('Hola'), { texto: 'Hola', accion: null })
  assert.equal(separarAccion('[[CMD: ping]]').accion.nombre, 'ping')
})

test('instruccionesAcciones: lista los comandos o queda vacía', () => {
  assert.equal(instruccionesAcciones([]), '')
  assert.match(instruccionesAcciones([{ nombre: 'clima', ayuda: 'Clima de una ciudad' }]), /clima: Clima de una ciudad/)
})

test('la IA ejecuta el comando que pide y dice su frase', async () => {
  const hechos = []
  const { ctx, salidas } = crear({ acciones: () => [{ nombre: 'clima', ayuda: 'Clima' }], ejecutarComando: async (n, a) => { hechos.push([n, a]); return true } })
  estado(ctx.usuario).acepto = 1
  let sistema
  await charlaLibre(ctx, { ahora: 1e12, ia: async (t, o) => { sistema = o.sistema; return 'Voy 🌤️ [[cmd: clima Lima]]' } })
  assert.deepEqual(hechos, [['clima', ['Lima']]])
  assert.deepEqual(salidas, ['🎀 Voy 🌤️'])
  assert.match(sistema, /PUEDES EJECUTAR COMANDOS/)
})

test('si el comando pedido no existe y no hay texto, avisa en vez de callar', async () => {
  const { ctx, salidas } = crear({ acciones: () => [], ejecutarComando: async () => false })
  estado(ctx.usuario).acepto = 1
  await charlaLibre(ctx, { ahora: 1e12, ia: async () => '[[cmd: inventado]]' })
  assert.match(salidas[0], /No supe cómo ayudarte/)
})

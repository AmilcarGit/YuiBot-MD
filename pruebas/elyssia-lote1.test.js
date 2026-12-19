import test from 'node:test'
import assert from 'node:assert/strict'
import cerrar, { duracion, cancelarCierre } from '../habilidades/grupo/cerrar.js'
import abrir from '../habilidades/grupo/abrir.js'
import admins, { separarAdmins } from '../habilidades/grupo/admins.js'
import link from '../habilidades/grupo/link.js'
import resetlink from '../habilidades/grupo/resetlink.js'
import setname from '../habilidades/grupo/setname.js'
import setdesc from '../habilidades/grupo/setdesc.js'
import chiste, { CHISTES } from '../habilidades/juegos/chiste.js'
import dato, { DATOS } from '../habilidades/juegos/dato.js'

const botAdmin = { user: { id: '51900000000:1@s.whatsapp.net' } }
const grupo = { subject: 'Grupo', participants: [{ id: '51900000000@s.whatsapp.net', admin: 'admin' }, { id: '51911111111@s.whatsapp.net', admin: 'superadmin' }, { id: '51922222222@s.whatsapp.net' }] }

function simular(extra = {}) {
  const dicho = []; const ajustes = []
  const sock = { ...botAdmin, groupMetadata: async () => grupo, groupSettingUpdate: async (j, v) => ajustes.push(v), groupInviteCode: async () => 'ABC123', groupRevokeInvite: async () => 'NEW456', groupUpdateSubject: async (j, v) => ajustes.push(['n', v]), groupUpdateDescription: async (j, v) => ajustes.push(['d', v]), ...extra }
  const ctx = { jid: '1@g.us', prefijo: '.', args: [], responder: async t => dicho.push(t), enviar: async c => dicho.push(c.text ?? c) }
  return { sock, ctx, dicho, ajustes }
}

test('duracion entiende segundos, minutos y horas y rechaza lo raro', () => {
  assert.equal(duracion('30s'), 30000); assert.equal(duracion('10m'), 600000); assert.equal(duracion('2 horas'), 7200000); assert.equal(duracion('5 minutos'), 300000)
  for (const malo of ['', 'x', '0m', '25h', '-5m', '10']) assert.equal(duracion(malo), null)
})

test('los comandos de grupo piden admin y tienen ayuda corta', () => {
  for (const h of [cerrar, abrir, link, resetlink, setname, setdesc]) { assert.equal(h.soloGrupo, true); assert.equal(h.soloAdmin, true); assert.ok(h.ayuda.length <= 72, h.nombre) }
  assert.equal(admins.soloGrupo, true)
})

test('cerrar sin tiempo cierra y abrir lo deja abierto', async () => {
  const { sock, ctx, ajustes } = simular()
  await cerrar.ejecutar(sock, {}, ctx)
  await abrir.ejecutar(sock, {}, ctx)
  assert.deepEqual(ajustes, ['announcement', 'not_announcement'])
})

test('cerrar con tiempo programa la reapertura y abrir la cancela', async () => {
  const { sock, ctx, ajustes } = simular()
  ctx.args = ['1h']
  await cerrar.ejecutar(sock, {}, ctx)
  assert.deepEqual(ajustes, ['announcement'])
  cancelarCierre(ctx.jid)
})

test('cerrar con tiempo inválido no toca el grupo', async () => {
  const { sock, ctx, ajustes, dicho } = simular()
  ctx.args = ['mucho']
  await cerrar.ejecutar(sock, {}, ctx)
  assert.deepEqual(ajustes, []); assert.match(dicho[0], /Tiempo no válido/)
})

test('si el bot no es admin no cambia nada', async () => {
  const { sock, ctx, ajustes, dicho } = simular({ user: { id: '51933333333:1@s.whatsapp.net' } })
  await abrir.ejecutar(sock, {}, ctx)
  assert.deepEqual(ajustes, []); assert.match(dicho[0], /admin/)
})

test('link, resetlink, setname y setdesc', async () => {
  let t = simular(); await link.ejecutar(t.sock, {}, t.ctx); assert.match(t.dicho[0], /chat\.whatsapp\.com\/ABC123/)
  t = simular(); await resetlink.ejecutar(t.sock, {}, t.ctx); assert.match(t.dicho[0], /NEW456/)
  t = simular(); t.ctx.args = ['Mi', 'grupo']; await setname.ejecutar(t.sock, {}, t.ctx); assert.deepEqual(t.ajustes, [['n', 'Mi grupo']])
  t = simular(); t.ctx.args = []; await setname.ejecutar(t.sock, {}, t.ctx); assert.deepEqual(t.ajustes, [])
  t = simular(); t.ctx.args = ['x'.repeat(101)]; await setname.ejecutar(t.sock, {}, t.ctx); assert.deepEqual(t.ajustes, [])
  t = simular(); t.ctx.args = ['Reglas']; await setdesc.ejecutar(t.sock, {}, t.ctx); assert.deepEqual(t.ajustes, [['d', 'Reglas']])
})

test('admins separa creador y admins y los menciona', async () => {
  const { creadores, admins: lista } = separarAdmins(grupo.participants)
  assert.equal(creadores.length, 1); assert.equal(lista.length, 1)
  const enviados = []
  const { sock, ctx } = simular()
  ctx.enviar = async c => enviados.push(c)
  await admins.ejecutar(sock, {}, ctx)
  assert.equal(enviados[0].mentions.length, 2); assert.match(enviados[0].text, /@51911111111/)
})

test('chiste y dato responden con contenido', async () => {
  assert.ok(CHISTES.every(([a, b]) => a && b) && DATOS.every(Boolean))
  for (const h of [chiste, dato]) { const { sock, ctx, dicho } = simular(); await h.ejecutar(sock, {}, ctx); assert.ok(dicho[0].length > 10); assert.ok(h.ayuda.length <= 72) }
})

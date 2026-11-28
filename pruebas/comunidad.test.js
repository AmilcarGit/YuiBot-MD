// Código Oficial de YuiBot-MD.by AmilcarGit
import test from 'node:test'
import assert from 'node:assert/strict'
import { codigoInvitacion, enviarAComunidad } from '../nucleo/comunidad.js'

test('extrae el código del enlace de invitación', () => {
  assert.equal(codigoInvitacion('https://chat.whatsapp.com/LjTsGqvm9tH0LlueVTytq7'), 'LjTsGqvm9tH0LlueVTytq7')
  assert.equal(codigoInvitacion('https://chat.whatsapp.com/invite/LjTsGqvm9tH0LlueVTytq7?x=1'), 'LjTsGqvm9tH0LlueVTytq7')
  assert.equal(codigoInvitacion('nada'), '')
})

test('envía a la comunidad una vez resuelta, no repite en la misma y no lanza errores', async () => {
  const llamadas = { info: 0, entrar: 0, relay: 0 }
  const sock = {
    groupGetInviteInfo: async () => { llamadas.info++; return { id: '120363@g.us' } },
    groupAcceptInvite: async () => { llamadas.entrar++ },
    waUploadToServer: async () => ({}),
    relayMessage: async () => { llamadas.relay++ },
    sendMessage: async () => { llamadas.relay++ }
  }
  const ok1 = await enviarAComunidad(sock, '5190@s.whatsapp.net', Buffer.from('x'), Buffer.from('y'), 3)
  assert.equal(ok1, true)
  assert.ok(llamadas.relay >= 1)
  assert.equal(await enviarAComunidad(sock, '120363@g.us', Buffer.from('x'), Buffer.from('y'), 3), false, 'no se reenvía a la misma comunidad')
  const roto = { groupGetInviteInfo: async () => { throw new Error('boom') } }
  const antes = console.error; console.error = () => {}
  assert.equal(await enviarAComunidad(roto, 'a', Buffer.from('x'), Buffer.from('y'), 3), false)
  console.error = antes
})

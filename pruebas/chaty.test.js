// Código Oficial de YuiBot-MD.by AmilcarGit
import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { cargarLibreria, esChaty } from '../nucleo/libreria.js'
import { adaptarContenido, adaptarSocketChaty, aFotoLiviana, aStickerLiviano, MAX_IMAGEN } from '../nucleo/chaty.js'
import { hayFfmpeg } from '../nucleo/stickers.js'

const conPlataforma = async (valor, fn) => { const previo = process.env.PLATAFORMA; if (valor == null) delete process.env.PLATAFORMA; else process.env.PLATAFORMA = valor; try { return await fn() } finally { if (previo == null) delete process.env.PLATAFORMA; else process.env.PLATAFORMA = previo } }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'yui-ch-'))
const ff = (...a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a])

test('PLATAFORMA=chaty activa el modo Chaty y carga la librería de Chaty', async () => {
  assert.equal(await conPlataforma(null, () => esChaty()), false)
  assert.equal(await conPlataforma('chaty', () => esChaty()), true)
  const lib = await conPlataforma('chaty', cargarLibreria)
  assert.equal(typeof lib.makeWASocket, 'function'); assert.equal(typeof lib.useMultiFileAuthState, 'function')
  assert.equal(lib.isChatyBails, true); assert.equal(lib.DisconnectReason.loggedOut, 401)
})

test('adaptarContenido: quita botones y cambia video/audio/archivos por un aviso', async () => {
  const a = await adaptarContenido({ text: 'hola', footer: 'pie', buttons: [{}], buttonsFormat: 'buttons' })
  assert.deepEqual(a, { text: 'hola' })
  for (const [campo, palabra] of [['video', /video/], ['audio', /audio/], ['document', /archivos/]]) {
    const r = await adaptarContenido({ [campo]: Buffer.from('x'), caption: 'mira' })
    assert.match(r.text, /Chaty todavía no admite/); assert.match(r.text, palabra); assert.match(r.text, /^mira/)
  }
  const reaccion = { react: { text: '👍', key: {} } }; assert.equal(await adaptarContenido(reaccion), reaccion)
})

test('fotos y stickers se comprimen para entrar en el tope de Chaty (ffmpeg real)', async t => {
  if (!(await hayFfmpeg())) return t.skip('sin ffmpeg')
  ff('-f', 'lavfi', '-i', 'testsrc2=s=1600x1200', '-frames:v', '1', path.join(tmp, 'g.png'))
  const grande = fs.readFileSync(path.join(tmp, 'g.png'))
  assert.ok(grande.length > MAX_IMAGEN)
  const foto = await aFotoLiviana(grande); assert.ok(foto.length <= MAX_IMAGEN); assert.equal(foto[0], 0xFF) // JPG
  const chica = fs.readFileSync(path.join(tmp, 'g.png')).subarray(0, 10); assert.ok(chica.length)
  const r = await adaptarContenido({ image: grande, caption: 'x' }); assert.ok(r.image.length <= MAX_IMAGEN); assert.equal(r.caption, 'x')
  ff('-f', 'lavfi', '-i', 'testsrc2=s=512x512', '-frames:v', '1', '-c:v', 'libwebp', '-q:v', '100', path.join(tmp, 's.webp'))
  const sticker = fs.readFileSync(path.join(tmp, 's.webp'))
  const s = await aStickerLiviano(sticker); assert.ok(s.length <= MAX_IMAGEN); assert.equal(s.subarray(8, 12).toString(), 'WEBP')
  ff('-f', 'lavfi', '-i', 'testsrc2=s=512x512:r=10:d=3', '-loop', '0', '-c:v', 'libwebp', '-q:v', '95', path.join(tmp, 'a.webp'))
  const animado = fs.readFileSync(path.join(tmp, 'a.webp'))
  if (animado.length > MAX_IMAGEN) await assert.rejects(aStickerLiviano(animado), /animado pesa demasiado/)
})

test('adaptarSocketChaty: si un archivo no se puede adaptar, avisa en texto en vez de fallar', async () => {
  const enviados = []
  const sock = { sendMessage: async (jid, c, o) => { enviados.push(c); return { key: { id: '1' } } } }
  adaptarSocketChaty(sock); adaptarSocketChaty(sock) // dos veces no envuelve dos veces
  await sock.sendMessage('x@s.whatsapp.net', { text: 'hola', buttons: [{}] })
  assert.deepEqual(enviados.at(-1), { text: 'hola' })
  await sock.sendMessage('x@s.whatsapp.net', { image: { url: 'no-existe-12345.png' } })
  assert.match(enviados.at(-1).text, /⚠️/)
  await sock.sendMessage('x@s.whatsapp.net', { audio: Buffer.from('x') })
  assert.match(enviados.at(-1).text, /audio/)
})

// Servidor de Chaty mínimo (el mismo protocolo que api-server de chaty-baileys) para probar el bot completo de punta a punta.
function servidorChaty() {
  const cola = []; const salida = []; let aprobado = false
  const srv = http.createServer(async (req, res) => {
    let cuerpo = ''; for await (const c of req) cuerpo += c
    const b = JSON.parse(cuerpo || '{}'); const out = x => { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(x)) }
    if (b.a === 'bot_pair') return out({ ok: true, pid: 'P1' })
    if (b.a === 'bot_pair_status') return out(aprobado ? { status: 'approved', token: 'T', me: { id: '50412345678', name: 'Yui' }, last: 0 } : { status: 'pending' })
    if (b.a === 'bot_me') return out({ id: '50412345678', name: 'Yui' })
    if (b.a === 'bot_poll') { const eventos = cola.splice(0); return out({ events: eventos, last: eventos.at(-1)?.i || 0 }) }
    if (b.a === 'bot_send') { salida.push(b); return out({ ok: true, msg: { i: salida.length, x: b.text, t: 1 }, chat: b.chat || b.to }) }
    out({ ok: true })
  })
  return { srv, cola, salida, aprobar: () => { aprobado = true } }
}

test('de punta a punta: el bot se vincula a Chaty, responde comandos y adapta fotos, audio y botones', async t => {
  if (!(await hayFfmpeg())) return t.skip('sin ffmpeg')
  const previo = { p: process.env.PLATAFORMA, s: process.env.CHATY_BAILS_SERVER }
  const chaty = servidorChaty(); await new Promise(r => chaty.srv.listen(0, r))
  process.env.PLATAFORMA = 'chaty'; process.env.CHATY_BAILS_SERVER = `http://localhost:${chaty.srv.address().port}`
  const { conectar } = await import('../nucleo/enlace.js'); const { habilidades } = await import('../nucleo/cargador.js')
  ff('-f', 'lavfi', '-i', 'testsrc2=s=1600x1200', '-frames:v', '1', path.join(tmp, 'f.png'))
  habilidades.set('pingch', { nombre: 'pingch', categoria: 'general', ayuda: 'x', ejecutar: (s, m, ctx) => ctx.responder('pong chaty') })
  habilidades.set('fotoch', { nombre: 'fotoch', categoria: 'general', ayuda: 'x', ejecutar: (s, m, ctx) => ctx.enviar({ image: fs.readFileSync(path.join(tmp, 'f.png')) }) })
  habilidades.set('audioch', { nombre: 'audioch', categoria: 'general', ayuda: 'x', ejecutar: (s, m, ctx) => ctx.enviar({ audio: Buffer.from('x') }) })
  habilidades.set('menuch', { nombre: 'menuch', categoria: 'general', ayuda: 'x', ejecutar: (s, m, ctx) => ctx.botones('Menú', [{ texto: 'Ping', cmd: 'pingch' }]) })
  const espera = async (f, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (f()) return true; await new Promise(r => setTimeout(r, 50)) } return false }
  let sock
  try {
    let codigo = null; let abierto = false
    sock = await conectar({ carpeta: path.join(tmp, 'sesion'), numero: '50412345678', alCodigo: c => { codigo = c }, alAbrir: () => { abierto = true } })
    assert.ok(await espera(() => codigo), 'no pidió código'); assert.equal(codigo, 'CHATBOTS')
    chaty.aprobar(); assert.ok(await espera(() => abierto), 'no conectó')
    const evento = (i, text) => ({ i, chat: '50498765432', from: '50498765432', name: 'Ana', text, t: 1, g: false })
    chaty.cola.push(evento(1, '.pingch'), evento(2, '.fotoch'), evento(3, '.audioch'), evento(4, '.menuch'))
    assert.ok(await espera(() => chaty.salida.length >= 4), `solo ${chaty.salida.length} respuestas`)
    const textos = chaty.salida.map(x => x.text)
    assert.ok(textos.includes('pong chaty'))
    const foto = textos.find(x => x.startsWith('data:image/')); assert.ok(foto && foto.length < 185000, 'la foto debe caber en Chaty')
    assert.ok(textos.some(x => /Chaty todavía no admite audio/.test(x)))
    assert.ok(textos.some(x => /Menú/.test(x) && /\.pingch/.test(x)), 'los botones se vuelven texto con atajos')
  } finally {
    sock?.end?.(); chaty.srv.closeAllConnections(); await new Promise(r => chaty.srv.close(r))
    for (const k of ['pingch', 'fotoch', 'audioch', 'menuch']) habilidades.delete(k)
    if (previo.p == null) delete process.env.PLATAFORMA; else process.env.PLATAFORMA = previo.p
    if (previo.s == null) delete process.env.CHATY_BAILS_SERVER; else process.env.CHATY_BAILS_SERVER = previo.s
  }
})

test('partirTexto: un texto largo se parte en trozos que caben en Chaty y no pierde líneas', async () => {
  const { partirTexto, MAX_TEXTO } = await import('../nucleo/chaty.js')
  const lineas = Array.from({ length: 200 }, (_, i) => `• .comando${i} — descripción de ejemplo ${i}`)
  const partes = partirTexto(lineas.join('\n'))
  assert.ok(partes.length > 1)
  assert.ok(partes.every(p => p.length <= MAX_TEXTO && p.trim()))
  assert.equal(partes.join('\n'), lineas.join('\n'))
  assert.deepEqual(partirTexto('hola'), ['hola'])
  const enorme = partirTexto('a '.repeat(3000))
  assert.ok(enorme.every(p => p.length <= MAX_TEXTO))
})

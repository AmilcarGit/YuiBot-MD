'use strict';
const EventEmitter = require('events');
const { DEFAULT_SERVER, DEFAULT_PAIRING_CODE, POLL_WAIT_S } = require('./constants');
const U = require('./utils');

const silentLogger = { level: 'silent', trace() {}, debug() {}, info() {}, warn() {}, error() {}, fatal() {}, child() { return silentLogger; } };

class Boom extends Error {
  constructor(msg, status) { super(msg); this.isBoom = true; this.output = { statusCode: status, payload: { statusCode: status, message: msg } }; this.data = undefined; }
}

function makeWASocket(config = {}) {
  const { auth } = config;
  if (!auth || !auth.creds) throw new Error('makeWASocket: falta "auth" (usa useMultiFileAuthState)');
  const creds = auth.creds;
  const logger = config.logger || silentLogger;
  const server = String(config.server || process.env.CHATY_BAILS_SERVER || creds.server || DEFAULT_SERVER).replace(/\/$/, '');
  const ev = new EventEmitter(); ev.setMaxListeners(50);
  // API de eventos igual a la de Baileys
  ev.process = handler => { const names = ['connection.update', 'creds.update', 'messages.upsert', 'messages.update', 'presence.update', 'groups.update', 'contacts.update', 'chats.update']; names.forEach(n => ev.on(n, d => handler({ [n]: d }))); };
  ev.removeAllListeners = EventEmitter.prototype.removeAllListeners.bind(ev);
  ev.off = ev.removeListener.bind(ev);

  let closed = false, polling = false, pairTimer = null, state = 'connecting', abort = new AbortController();
  const emit = (n, d) => { try { ev.emit(n, d); } catch (e) { logger.error(e); } };
  const update = u => emit('connection.update', u);

  /* ---------- HTTP hacia la API Baileys ---------- */
  async function call(a, body = {}, { timeout = 15000, auth = true } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (auth) { if (!creds.token) throw new Boom('Sin sesión', 401); headers.Authorization = 'Bearer ' + creds.token; }
    let res;
    try {
      res = await fetch(server + '/api', { method: 'POST', headers, body: JSON.stringify({ a, ...body }), signal: AbortSignal.any([abort.signal, AbortSignal.timeout(timeout)]) });
    } catch (e) { throw new Boom('Sin conexión con ' + server + ': ' + (e.cause && e.cause.code || e.message), 408); }
    let j = {}; try { j = await res.json(); } catch (e) {}
    if (!res.ok) throw new Boom(j.err || 'Error ' + res.status, res.status);
    return j;
  }

  /* ---------- cierre ---------- */
  function close(err) {
    if (closed) return; closed = true; state = 'close';
    clearTimeout(pairTimer); abort.abort();
    update({ connection: 'close', lastDisconnect: { error: err || new Boom('Connection Closed', U.DisconnectReason.connectionClosed), date: new Date() } });
  }

  /* ---------- vinculación (código de 8 caracteres) ---------- */
  async function requestPairingCode(phoneNumber, customPairingCode) {
    if (creds.registered) throw new Boom('Ya está vinculado', 400);
    const phone = String(phoneNumber || '').replace(/\D/g, '');
    if (!phone) throw new Boom('Número inválido: usa solo dígitos con código de país, ej. 50499999999', 400);
    const code = String(customPairingCode || DEFAULT_PAIRING_CODE).toUpperCase();
    if (!/^[A-Z0-9]{8}$/.test(code)) throw new Boom('El código de vinculación debe tener 8 letras o números', 400);
    const r = await call('bot_pair', { phone, code, device: (config.browser || ['Chaty', 'Chrome', '1'])[0] }, { auth: false });
    creds.pairingCode = code; creds.pairingId = r.pid; creds.pairingPhone = phone;
    emit('creds.update', { pairingCode: code, pairingId: r.pid });
    waitForApproval(r.pid);
    return code;
  }
  function waitForApproval(pid) {
    const t0 = Date.now();
    const tick = async () => {
      if (closed) return;
      try {
        const r = await call('bot_pair_status', { pid }, { auth: false });
        if (r.status === 'approved') {
          creds.token = r.token; creds.me = { id: r.me.id + '@s.whatsapp.net', name: r.me.name }; creds.registered = true; creds.server = server; creds.lastId = r.last || 0;
          delete creds.pairingId; emit('creds.update', { registered: true, me: creds.me });
          return open();
        }
        if (r.status === 'rejected' || r.status === 'expired' || Date.now() - t0 > 5 * 60000)
          return close(new Boom('Vinculación ' + (r.status || 'expirada'), U.DisconnectReason.loggedOut));
      } catch (e) { logger.warn(e.message); }
      pairTimer = setTimeout(tick, 2000);
    };
    pairTimer = setTimeout(tick, 1500);
  }

  /* ---------- abrir sesión y escuchar mensajes ---------- */
  async function open() {
    if (closed || state === 'open') return;
    try { const me = await call('bot_me'); creds.me = { id: me.id + '@s.whatsapp.net', name: me.name }; }
    catch (e) { return close(e.output.statusCode === 401 ? new Boom('Sesión cerrada', U.DisconnectReason.loggedOut) : e); }
    state = 'open'; sock.user = creds.me;
    update({ connection: 'open', receivedPendingNotifications: true, isNewLogin: false });
    poll();
  }
  async function poll() {
    if (polling) return; polling = true; let fails = 0;
    while (!closed) {
      try {
        const r = await call('bot_poll', { since: creds.lastId || 0, wait: POLL_WAIT_S }, { timeout: (POLL_WAIT_S + 12) * 1000 });
        fails = 0;
        for (const e of r.events || []) {
          if (e.i <= (creds.lastId || 0) && e.kind !== 'update') continue;
          try { dispatch(e); } catch (x) { logger.error(x); }
        }
        if (r.last > (creds.lastId || 0)) { creds.lastId = r.last; emit('creds.update', { lastId: r.last }); }
      } catch (e) {
        if (closed) break;
        const c = e.output && e.output.statusCode;
        if (c === 401) return close(new Boom('Sesión cerrada', U.DisconnectReason.loggedOut));
        if (++fails >= 3) return close(new Boom('Conexión perdida', U.DisconnectReason.connectionLost));
        await U.delay(1500 * fails);
      }
    }
  }
  function toWAMessage(e) {
    const group = !!e.g, remoteJid = group ? e.chat + '@g.us' : e.from + '@s.whatsapp.net';
    const q = e.q ? { stanzaId: String(e.q.i), participant: e.q.f + '@s.whatsapp.net', quotedMessage: U.toBaileysContent(e.q.x) } : undefined;
    const msg = {
      key: { remoteJid, fromMe: false, id: String(e.mid != null ? e.mid : e.i), ...(group ? { participant: e.from + '@s.whatsapp.net' } : {}) },
      message: U.toBaileysContent(e.text, q),
      messageTimestamp: e.t, pushName: e.name || e.from, broadcast: false, _chat: e.chat
    };
    chats.set(remoteJid, e.chat);
    return msg;
  }
  function dispatch(e) {
    if (e.kind === 'update') {   // edición o borrado de un mensaje
      const m = toWAMessage(e);
      return emit('messages.update', [{ key: m.key, update: e.deleted ? { messageStubType: 1, message: null } : { message: m.message, edited: true } }]);
    }
    emit('messages.upsert', { messages: [toWAMessage(e)], type: 'notify' });
  }
  const chats = new Map();   // jid -> id de chat en Chaty
  const chatId = jid => chats.get(jid) || (U.isJidGroup(jid) ? jid.slice(0, jid.indexOf('@')) : U.phoneOf(jid));
  const target = jid => {
    if (chats.has(jid)) return { chat: chats.get(jid) };
    if (U.isJidGroup(jid)) return { chat: jid.slice(0, jid.indexOf('@')) };
    return { to: U.phoneOf(jid) };
  };

  /* ---------- API estilo Baileys ---------- */
  const sock = {
    type: 'md', ev, authState: auth, user: creds.me, server, logger,
    ws: { close: () => close(), on() {}, once() {}, get isOpen() { return state === 'open'; } },
    requestPairingCode,
    async sendMessage(jid, content, options = {}) {
      if (state !== 'open') throw new Boom('Connection Closed', U.DisconnectReason.connectionClosed);
      if (content.delete) { const k = content.delete; await call('bot_del', { chat: chatId(k.remoteJid), id: +k.id, mode: 'all' }); return { key: k }; }
      if (content.react) return undefined;   // Chaty no tiene reacciones: se ignoran sin romper el bot
      if (content.edit) { const k = content.edit; await call('bot_edit', { chat: chatId(k.remoteJid), id: +k.id, text: String(content.text || '') }); return { key: k }; }
      let text = U.fromBaileysContent(content);
      if (content.image && content.caption) text = U.fromBaileysContent({ text: content.caption }); // Chaty no tiene pie de foto: se manda la foto y luego el texto
      const q = options.quoted && options.quoted.key ? { reply: +options.quoted.key.id } : {};
      const r = await call('bot_send', { ...target(jid), text: U.fromBaileysContent(content.image ? { image: content.image, mimetype: content.mimetype } : content), ...q }, { timeout: 30000 });
      if (content.image && content.caption) await call('bot_send', { ...target(jid), text }, { timeout: 30000 });
      const out = { key: { remoteJid: jid, fromMe: true, id: String(r.msg.i) }, message: U.toBaileysContent(r.msg.x), messageTimestamp: r.msg.t, status: 1 };
      if (r.chat) chats.set(jid, r.chat);
      return out;
    },
    async sendPresenceUpdate(type, jid) { if (state === 'open' && jid && type === 'composing') await call('bot_typing', target(jid)).catch(() => {}); },
    async presenceSubscribe() {},
    async readMessages(keys) { const seen = new Set(); for (const k of keys || []) { const t = target(k.remoteJid), s = JSON.stringify(t); if (!seen.has(s)) { seen.add(s); await call('bot_read', t).catch(() => {}); } } },
    async groupMetadata(jid) {
      const g = await call('bot_group', { chat: chatId(jid) });
      return { id: jid, subject: g.name, owner: g.admin ? g.admin + '@s.whatsapp.net' : undefined, creation: g.created, size: g.members.length, desc: '',
        participants: g.members.map(m => ({ id: m.id + '@s.whatsapp.net', admin: m.admin ? 'admin' : null, name: m.name })) };
    },
    async onWhatsApp(...jids) { return jids.flat().map(j => ({ exists: true, jid: U.jidNormalizedUser(j.includes('@') ? j : j.replace(/\D/g, '') + '@s.whatsapp.net') })); },
    async updateProfileName(name) { await call('bot_profile', { name: String(name) }); },
    async updateProfileStatus(status) { await call('bot_profile', { bio: String(status) }); },
    async profilePictureUrl() { return undefined; },
    async fetchStatus() { return undefined; },
    async updateBlockStatus() { throw new Boom('No disponible en Chaty', 501); },
    async groupParticipantsUpdate() { throw new Boom('No disponible en Chaty todavía', 501); },
    async logout(msg) { try { await call('bot_logout'); } catch (e) {} creds.registered = false; creds.token = undefined; emit('creds.update', { registered: false }); close(new Boom(msg || 'Sesión cerrada', U.DisconnectReason.loggedOut)); },
    end(err) { close(err); },
    waitForConnectionUpdate: () => new Promise(r => ev.once('connection.update', r))
  };

  /* ---------- arranque ---------- */
  setImmediate(() => {
    update({ connection: 'connecting', receivedPendingNotifications: false });
    if (config.printQRInTerminal && !creds.registered) console.log('[chaty-bails] Chaty no usa QR: usa sock.requestPairingCode(numero) para vincular.');
    if (creds.registered && creds.token) open();
    else if (creds.pairingId && !creds.registered) waitForApproval(creds.pairingId);
    else update({ qr: undefined, isNewLogin: true });
  });
  return sock;
}

module.exports = { makeWASocket, Boom };

'use strict';
const crypto = require('crypto');

const DisconnectReason = {
  connectionClosed: 428, connectionLost: 408, connectionReplaced: 440, timedOut: 408,
  loggedOut: 401, badSession: 500, restartRequired: 515, multideviceMismatch: 411, forbidden: 403, unavailableService: 503
};
const Browsers = {
  ubuntu: b => ['Ubuntu', b, '22.04.4'], macOS: b => ['Mac OS', b, '14.4.1'],
  windows: b => ['Windows', b, '10.0.22631'], baileys: b => ['Baileys', b, '6.5.0'], appropriate: b => ['Chaty', b, '1.0.0']
};
const S_WHATSAPP_NET = '@s.whatsapp.net';
const delay = ms => new Promise(r => setTimeout(r, ms));
const generateMessageID = () => '3EB0' + crypto.randomBytes(8).toString('hex').toUpperCase();
const unixTimestampSeconds = (d = new Date()) => Math.floor(d.getTime() / 1000);

const jidDecode = jid => {
  if (typeof jid !== 'string') return undefined;
  const i = jid.indexOf('@'); if (i < 0) return undefined;
  const server = jid.slice(i + 1), raw = jid.slice(0, i);
  const user = server === 's.whatsapp.net' ? raw.split(':')[0].split('_')[0] : raw;   // los ids de grupo de Chaty llevan guion bajo
  return { user, server, device: undefined };
};
const jidEncode = (user, server = 's.whatsapp.net') => `${user}@${server}`;
const jidNormalizedUser = jid => { const d = jidDecode(jid); return d ? jidEncode(d.user, d.server === 'c.us' ? 's.whatsapp.net' : d.server) : ''; };
const isJidGroup = jid => typeof jid === 'string' && jid.endsWith('@g.us');
const isJidUser = jid => typeof jid === 'string' && jid.endsWith('@s.whatsapp.net');
const isJidBroadcast = jid => typeof jid === 'string' && jid.endsWith('@broadcast');
const isJidStatusBroadcast = jid => jid === 'status@broadcast';
const areJidsSameUser = (a, b) => (jidDecode(a) || {}).user === (jidDecode(b) || {}).user;
const phoneOf = jid => { const d = jidDecode(jid); return d ? d.user : String(jid || '').replace(/\D/g, ''); };

const DATA_URL = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/;
const STICKER = /^stk\|([^|\n]{0,30})\|([0-9]{0,20})\|(data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+)$/;

/** Texto de Chaty -> estructura tipo proto.IMessage de Baileys */
function toBaileysContent(x, quoted) {
  x = String(x == null ? '' : x);
  let m;
  const ctx = quoted ? { contextInfo: quoted } : {};
  let s;
  if ((s = STICKER.exec(x))) {
    const d = DATA_URL.exec(s[3]);
    m = { stickerMessage: { mimetype: d[1], url: s[3], _b64: d[2], ...ctx } };
  } else if ((s = DATA_URL.exec(x))) {
    m = { imageMessage: { mimetype: s[1], url: x, _b64: s[2], caption: '', ...ctx } };
  } else if (quoted) m = { extendedTextMessage: { text: x, ...ctx } };
  else m = { conversation: x };
  return m;
}
/** Estructura tipo Baileys -> texto de Chaty */
function fromBaileysContent(content) {
  if (content.sticker) return toDataUrl(content.sticker, content.mimetype || 'image/webp', true, content.emoji);
  if (content.image) return toDataUrl(content.image, content.mimetype || 'image/jpeg', false);
  if (content.text != null) return String(content.text);
  if (content.caption != null) return String(content.caption);
  throw new Error('Tipo de mensaje no soportado por Chaty (usa text, image o sticker)');
}
const sniff = b => b[0] === 0x89 && b[1] === 0x50 ? 'image/png' : b[0] === 0xFF && b[1] === 0xD8 ? 'image/jpeg' : b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP' ? 'image/webp' : null;
function toDataUrl(src, mime, sticker, emoji) {
  let b64;
  if (Buffer.isBuffer(src)) { b64 = src.toString('base64'); mime = sniff(src) || mime; }
  else if (src && src.url && /^data:/.test(src.url)) return sticker ? 'stk|' + (emoji || '') + '||' + src.url : src.url;
  else if (typeof src === 'string' && /^data:/.test(src)) return sticker ? 'stk|' + (emoji || '') + '||' + src : src;
  else throw new Error('Envía la imagen como Buffer (fs.readFileSync) o data URL');
  if (b64.length > 185000) throw new Error('La foto pesa demasiado para Chaty (máx. ~135 KB). Comprímela o reduce su tamaño antes de enviarla.');
  const u = `data:${mime};base64,${b64}`;
  return sticker ? 'stk|' + (emoji || '') + '||' + u : u;
}

module.exports = { DisconnectReason, Browsers, S_WHATSAPP_NET, delay, generateMessageID, unixTimestampSeconds, jidDecode, jidEncode, jidNormalizedUser, isJidGroup, isJidUser, isJidBroadcast, isJidStatusBroadcast, areJidsSameUser, phoneOf, toBaileysContent, fromBaileysContent };

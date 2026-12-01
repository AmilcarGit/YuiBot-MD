'use strict';
const { makeWASocket } = require('./lib/socket');
const U = require('./lib/utils');
const A = require('./lib/auth');
const C = require('./lib/constants');

const formatPairingCode = c => String(c || '').replace(/(.{4})(?=.)/g, '$1-');   // CHATBOTS -> CHAT-BOTS
const fetchLatestBaileysVersion = async () => ({ version: C.VERSION, isLatest: true });
const fetchLatestWaWebVersion = fetchLatestBaileysVersion;
const proto = { WebMessageInfo: { fromObject: x => x, create: x => x } };
const getContentType = m => m && Object.keys(m).find(k => k !== 'messageContextInfo' && k !== 'senderKeyDistributionMessage');
const normalizeMessageContent = m => m;
const extractMessageContent = m => m;
const downloadContentFromMessage = async (m) => {
  const b = Buffer.from(m._b64 || String(m.url || '').split(',')[1] || '', 'base64');
  return (async function* () { yield b; })();
};
const downloadMediaMessage = async (msg, type) => {
  const c = msg.message || msg, k = getContentType(c), b = c[k] && (c[k]._b64 || String(c[k].url || '').split(',')[1]);
  if (!b) throw new Error('El mensaje no tiene archivo');
  return type === 'stream' ? (async function* () { yield Buffer.from(b, 'base64'); })() : Buffer.from(b, 'base64');
};
const Mimetype = { png: 'image/png', jpeg: 'image/jpeg', webp: 'image/webp' };

module.exports = makeWASocket;
module.exports.default = makeWASocket;
module.exports.makeWASocket = makeWASocket;
Object.assign(module.exports, U, A, { formatPairingCode, fetchLatestBaileysVersion, fetchLatestWaWebVersion, proto, getContentType, normalizeMessageContent, extractMessageContent, downloadContentFromMessage, downloadMediaMessage, Mimetype, isChatyBails: true, version: '1.0.0' });

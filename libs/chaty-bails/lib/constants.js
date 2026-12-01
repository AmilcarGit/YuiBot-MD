'use strict';
// Dirección del servidor "API Baileys" (la página aparte en Vercel). Cámbiala cuando la subas:
// o con la opción { server } de makeWASocket, o con la variable de entorno CHATY_BAILS_SERVER.
module.exports = {
  DEFAULT_SERVER: 'https://chaty-baileys.vercel.app',
  DEFAULT_PAIRING_CODE: 'CHATBOTS',   // se muestra como CHAT-BOTS
  POLL_WAIT_S: 20,
  VERSION: [2, 3000, 1000000000]
};

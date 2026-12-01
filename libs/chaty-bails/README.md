# chaty-bails

Baileys "falso" para **Chaty**. Misma API que `@whiskeysockets/baileys`, así que los bots estilo WhatsApp funcionan casi sin cambios, pero se conectan a Chaty.

## Instalar (como dependencia falsa)
En el `package.json` del bot:
```json
"dependencies": { "@whiskeysockets/baileys": "npm:chaty-bails@^1.0.0" }
```
(o `"baileys": "npm:chaty-bails@^1.0.0"`, o directo `npm i chaty-bails`). El código del bot sigue haciendo `require('@whiskeysockets/baileys')`.

## Qué soporta
`makeWASocket`, `useMultiFileAuthState`, `DisconnectReason`, `fetchLatestBaileysVersion`, `Browsers`, `ev.on / ev.process`,
eventos `connection.update`, `creds.update`, `messages.upsert`, `messages.update`,
`sendMessage` (text, image, sticker, quoted, edit, delete), `readMessages`, `sendPresenceUpdate('composing')`,
`groupMetadata`, `requestPairingCode`, `updateProfileName/Status`, `logout`, `downloadMediaMessage`, utilidades de JID.

## Vinculación
`await sock.requestPairingCode('50499999999')` devuelve `CHATBOTS` (8 caracteres; se muestra `CHAT-BOTS`).
También acepta código propio: `requestPairingCode(num, 'MICODIGO')`. El usuario lo escribe en el chat oficial de Chaty para aprobar.

## Diferencias con WhatsApp real
**Fotos:** se pueden enviar (`{ image: buffer, caption }`), recibir (`imageMessage`) y descargar (`downloadMediaMessage`). Solo JPG, PNG y WebP, de hasta ~135 KB (límite de Chaty); si pesa más lanza un error claro.
Chaty solo tiene texto, foto y sticker: video, audio y documentos lanzan un error claro; reacciones se ignoran; las fotos no llevan pie (se envía la foto y luego el texto); no hay QR.

## Servidor
Por defecto usa `https://chaty-baileys.vercel.app`. Cámbialo con `makeWASocket({ server })` o `CHATY_BAILS_SERVER`. Protocolo en `../PROTOCOL.md`.

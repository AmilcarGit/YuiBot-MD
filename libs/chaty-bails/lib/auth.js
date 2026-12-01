'use strict';
const fs = require('fs');
const path = require('path');

/** Igual que Baileys: guarda la sesión en una carpeta. Devuelve { state, saveCreds }. */
async function useMultiFileAuthState(folder) {
  fs.mkdirSync(folder, { recursive: true });
  const file = path.join(folder, 'creds.json');
  let creds = { registered: false, me: undefined, token: undefined, server: undefined, pairingCode: undefined, lastId: 0 };
  try { creds = { ...creds, ...JSON.parse(fs.readFileSync(file, 'utf8')) }; } catch (e) {}
  const keys = {
    get: async () => ({}), set: async () => {}
  };
  const saveCreds = async () => {
    const tmp = file + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(creds, null, 2));
    fs.renameSync(tmp, file);
  };
  return { state: { creds, keys }, saveCreds };
}
/** Compatibilidad: en Baileys envuelve las claves en caché. Aquí no hace falta. */
const makeCacheableSignalKeyStore = keys => keys;
const initAuthCreds = () => ({ registered: false });

module.exports = { useMultiFileAuthState, makeCacheableSignalKeyStore, initAuthCreds };

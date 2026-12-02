// Código Oficial de YuiBot-MD.by AmilcarGit
import ajustes from '../ajustes.js'
import { aleatorio, dormir } from './utiles.js'

const colas = new Map()
const ultimoEnvio = new Map() // clave → cuándo se envió lo último; con el chat en reposo se responde casi al instante
const REPOSO_MS = 8000

// Pausa corta si el chat estaba en reposo (la primera respuesta sale rápido); pausa normal en ráfagas, para no parecer spam.
const pausa = clave => (Date.now() - (ultimoEnvio.get(clave) || 0) > REPOSO_MS ? ajustes.retardoRapido : ajustes.retardo)

function marcarEnvio(clave) {
  ultimoEnvio.delete(clave)
  ultimoEnvio.set(clave, Date.now())
  if (ultimoEnvio.size > 5000) ultimoEnvio.delete(ultimoEnvio.keys().next().value)
}

export function encolar(clave, tarea) {
  const previa = colas.get(clave) || Promise.resolve()
  const siguiente = previa.catch(() => {}).then(async () => {
    await dormir(aleatorio(...pausa(clave)))
    try { return await tarea() } finally { marcarEnvio(clave) }
  })
  colas.set(clave, siguiente)
  siguiente
    .catch(() => {})
    .finally(() => {
      if (colas.get(clave) === siguiente) colas.delete(clave)
    })
  return siguiente
}

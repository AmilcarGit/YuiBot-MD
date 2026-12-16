// Código Oficial de YuiBot-MD.by AmilcarGit
// Voz a texto con Groq Whisper (clave gratuita en console.groq.com → variable GROQ_API_KEY).
// Pollinations quedó solo como opción manual: con notas de voz normales responde 413 (archivo demasiado grande).
import { aMp3 } from './stickers.js'

const limpio = t => String(t || '').replace(/\s+/g, ' ').trim()

export async function conGroq(buffer, { clave = process.env.GROQ_API_KEY?.trim(), idioma = 'es' } = {}) {
  if (!clave) throw new Error('sin GROQ_API_KEY')
  const form = new FormData()
  form.append('file', new Blob([buffer], { type: 'audio/ogg' }), 'nota.ogg')
  form.append('model', 'whisper-large-v3-turbo')
  form.append('language', idioma)
  form.append('response_format', 'json')
  const r = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', { method: 'POST', headers: { Authorization: `Bearer ${clave}` }, body: form, signal: AbortSignal.timeout(60000) })
  const d = await r.json().catch(() => null)
  if (!r.ok) throw new Error(`Groq ${r.status}${d?.error?.message ? `: ${String(d.error.message).slice(0, 80)}` : ''}`)
  return limpio(d?.text)
}

export async function conPollinations(buffer, { convertir = aMp3 } = {}) {
  const mp3 = await convertir(buffer)
  const r = await fetch('https://text.pollinations.ai/openai', {
    method: 'POST', signal: AbortSignal.timeout(60000), headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'openai-audio', messages: [{ role: 'user', content: [{ type: 'text', text: 'Transcribe este audio palabra por palabra, en su idioma original. Responde solo con la transcripción.' }, { type: 'input_audio', input_audio: { data: Buffer.from(mp3).toString('base64'), format: 'mp3' } }] }] })
  })
  if (!r.ok) throw new Error(`Pollinations ${r.status}`)
  const d = await r.json()
  return limpio(d?.choices?.[0]?.message?.content)
}

/** Texto de una nota de voz; prueba cada servicio y devuelve el primero que dé algo. */
export async function transcribir(buffer, proveedores = [conGroq]) {
  if (proveedores.includes(conGroq) && !process.env.GROQ_API_KEY?.trim()) throw new Error('Falta configurar GROQ_API_KEY (clave gratis en console.groq.com)')
  const errores = []
  for (const usar of proveedores) {
    try { const t = await usar(buffer); if (t) return t; errores.push(`${usar.name}: sin texto`) } catch (error) { errores.push(`${usar.name}: ${error.message}`) }
  }
  throw new Error(errores.join(' · '))
}

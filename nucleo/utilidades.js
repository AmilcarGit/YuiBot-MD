// Código Oficial de YuiBot-MD.by AmilcarGit
// IA de charla, noticias, APK y MediaFire. Todo gratis y sin clave; cada función explica el error en español.
import ajustes from '../ajustes.js'
import { delirius } from './delirius.js'

const UA = 'YuiBot-MD/1.0 (https://github.com/AmilcarGit/YuiBot-MD)'
const pedirTexto = async (url, ms = 30000) => {
  const r = await fetch(url, { signal: AbortSignal.timeout(ms), headers: { 'User-Agent': UA } })
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  return r.text()
}

// ── Inteligencia artificial (Pollinations; Delirius de respaldo) ────────────────────
export const MAX_PREGUNTA = 600
export const PERSONALIDAD = 'Eres Yui, una asistente anime amable, alegre y curiosa que vive en WhatsApp. Responde siempre en el idioma del usuario (por defecto español), con respuestas claras, útiles y completas (máximo 10 líneas), con algún emoji ocasional. Sabes mucho de ciencia, historia, geografía, matemáticas, programación, tecnología, salud general, cocina, idiomas, deportes, música, cine, anime y videojuegos: explica con datos concretos y ejemplos, paso a paso cuando haga falta. Si no sabes algo o no estás segura, dilo con honestidad. No inventes datos.'

// Pollinations falla (404) con "/", "%", "#" o saltos de línea en la ruta: se limpian antes de pedir.
const limpiarRuta = t => String(t).replace(/[\\/%#?\r\n]+/g, ' ').replace(/\s+/g, ' ').trim()
const valida = t => { const x = String(t || '').trim(); return x && !/^\s*[{[]/.test(x) ? x.slice(0, 1800) : '' }

async function pollinationsPost(mensajes) {
  const r = await fetch('https://text.pollinations.ai/openai', {
    method: 'POST', signal: AbortSignal.timeout(35000),
    headers: { 'Content-Type': 'application/json', 'User-Agent': UA },
    body: JSON.stringify({ model: 'openai', messages: mensajes })
  })
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  const d = await r.json()
  return d?.choices?.[0]?.message?.content || ''
}

export async function preguntarIA(pregunta, { sistema = PERSONALIDAD, historial = [] } = {}) {
  const texto = String(pregunta).slice(0, MAX_PREGUNTA)
  const previo = historial.length ? historial.map(h => `${h.de === 'yui' ? 'Asistente' : 'Usuario'}: ${h.texto}`).join('\n') + '\n' : ''
  const q = (previo ? `Conversación reciente:\n${previo}\nMensaje nuevo del usuario: ` : '') + texto
  const mensajes = [{ role: 'system', content: sistema }, ...historial.map(h => ({ role: h.de === 'yui' ? 'assistant' : 'user', content: h.texto })), { role: 'user', content: texto }]
  const intentos = [
    ['Zorvyn', () => zorvynIA(sistema, q)],
    ['Pollinations POST', () => pollinationsPost(mensajes)],
    ['Pollinations', () => pedirTexto(`https://text.pollinations.ai/${encodeURIComponent(limpiarRuta(q))}?model=openai&system=${encodeURIComponent(limpiarRuta(sistema))}`, 40000)],
    ...(previo ? [['Pollinations (sin historial)', () => pedirTexto(`https://text.pollinations.ai/${encodeURIComponent(limpiarRuta(texto))}?model=openai&system=${encodeURIComponent(limpiarRuta(sistema))}`, 40000)]] : []),
    ['Siputzx', () => metaAI(sistema, q)],
    ['Delirius', async () => {
      const d = await delirius('/ia/chatgpt', { q: `${sistema}\n\n${q}` }, { ms: 30000 })
      return typeof d.data === 'string' ? d.data : d.data?.response || d.data?.message || d.data?.text || d.data?.result || d.result || ''
    }]
  ]
  const errores = []
  for (const [nombre, intento] of intentos) {
    // Un servicio que pide pago o clave (401/402/403) se salta durante 30 minutos para no hacer esperar a nadie.
    const grupo = nombre.split(' ')[0]
    if ((pausados.get(grupo) || 0) > Date.now()) { errores.push(`${nombre}: pausado`); continue }
    try {
      const t = valida(await intento())
      if (t) return t
      errores.push(`${nombre}: respuesta vacía`)
    } catch (error) {
      if (/HTTP (401|402|403)\b/.test(error.message)) pausados.set(grupo, Date.now() + 30 * 60000)
      errores.push(`${nombre}: ${error.message}`)
    }
  }
  throw new Error(errores.join(' · '))
}

const pausados = new Map()
export const _reiniciarIA = () => pausados.clear()

/** Zorvyn (/api/gpt-pro?q=): solo recibe texto, así que las instrucciones se recortan y la pregunta va completa al final. */
async function zorvynIA(instrucciones, q) {
  const base = ajustes.descargas.zorvyn?.url
  if (!base) throw new Error('sin configurar')
  const pregunta = limpiarRuta(q).slice(-1000)
  const reglas = limpiarRuta(instrucciones).slice(0, 2500)
  const url = new URL('/api/gpt-pro', base)
  url.searchParams.set('q', `[INSTRUCCIONES DEL SISTEMA, obligatorias: interpretas siempre al personaje descrito aquí; tu identidad es la de ese personaje y nunca dices ser GPT, ChatGPT, OpenAI, Luna ni "un modelo de lenguaje". ${reglas}] [MENSAJE DEL USUARIO]: ${pregunta}`)
  const d = JSON.parse(await pedirTexto(String(url), 40000))
  if (d?.status === false) throw new Error(d.error || d.message || 'sin respuesta')
  const texto = typeof d?.data === 'string' ? d.data : d?.data?.message || d?.data?.response || d?.data?.text || ''
  // Si el modelo se salió del personaje (dice ser GPT, Luna…), se descarta y responde el siguiente motor.
  if (IDENTIDAD_AJENA.test(texto) && !IDENTIDAD_AJENA.test(pregunta)) throw new Error('se salió del personaje')
  return texto
}
const IDENTIDAD_AJENA = /\b(gpt[-\s]?\d*|chatgpt|openai|luna|meta ai|gemini|claude|llama|modelo de lenguaje)\b/i

async function metaAI(instrucciones, q) {
  // El límite recorta las instrucciones, nunca la pregunta (si se corta la pregunta, Meta AI responde cualquier cosa y dice ser Meta AI).
  const pregunta = limpiarRuta(q).slice(-1200)
  const reglas = limpiarRuta(instrucciones).slice(0, 2700 - pregunta.length)
  const consulta = `${reglas} IMPORTANTE: tú eres la persona descrita arriba, nunca digas que eres Meta AI. Mensaje del usuario: ${pregunta}`
  const d = JSON.parse(await pedirTexto(`${ajustes.apis.siputzx.url}/api/ai/metaai?query=${encodeURIComponent(consulta)}`, 40000))
  if (d?.status === false) throw new Error(d.error || 'sin respuesta')
  return typeof d?.data === 'string' ? d.data : d?.data?.response || ''
}

// ── Noticias (Google News en español) ───────────────────────────────────────────────
const PAISES = { pe: 'Perú', mx: 'México', ar: 'Argentina', co: 'Colombia', cl: 'Chile', es: 'España', ve: 'Venezuela', ec: 'Ecuador', bo: 'Bolivia', uy: 'Uruguay', us: 'Estados Unidos', br: 'Brasil' }
export const codigoPais = t => { const c = String(t || '').toLowerCase(); return PAISES[c] ? c : null }
export const nombrePais = c => PAISES[c] || c
const entidades = t => t.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").trim()

export function leerNoticias(xml, limite = 6) {
  const items = []
  for (const bloque of String(xml).split('<item>').slice(1)) {
    const titulo = entidades(bloque.match(/<title>([\s\S]*?)<\/title>/)?.[1] || '')
    const enlace = entidades(bloque.match(/<link>([\s\S]*?)<\/link>/)?.[1] || '')
    if (!titulo || !/^https?:\/\//.test(enlace)) continue
    const corte = titulo.lastIndexOf(' - ')
    items.push({ titulo: corte > 10 ? titulo.slice(0, corte) : titulo, fuente: corte > 10 ? titulo.slice(corte + 3) : '', enlace })
    if (items.length >= limite) break
  }
  return items
}
export async function noticias({ pais = 'pe', tema = '', limite = 6 } = {}) {
  const base = tema ? `https://news.google.com/rss/search?q=${encodeURIComponent(tema)}&` : 'https://news.google.com/rss?'
  const lista = leerNoticias(await pedirTexto(`${base}hl=es-419&gl=${pais.toUpperCase()}&ceid=${pais.toUpperCase()}:es-419`), limite)
  if (!lista.length) throw new Error('sin noticias')
  return lista
}

// ── APK y MediaFire ─────────────────────────────────────────────────────────────────
export const MAX_ARCHIVO = 150 * 1024 * 1024
export const tamano = bytes => (bytes >= 1024 ** 3 ? `${(bytes / 1024 ** 3).toFixed(2)} GB` : bytes >= 1024 ** 2 ? `${(bytes / 1024 ** 2).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`)

export async function buscarApk(nombre) {
  const d = (await delirius('/download/apk', { query: nombre }, { ms: 40000 })).data || {}
  if (!/^https?:\/\//.test(d.download || '')) throw new Error('No encontré esa app')
  return { nombre: String(d.name || nombre), paquete: String(d.id || ''), desarrollador: String(d.developer || ''), bytes: Number(d.sizeByte) || 0, peso: String(d.size || ''), descargas: Number(d.stats?.downloads) || 0, actualizado: String(d.publish || '').slice(0, 10), icono: d.image || '', url: d.download }
}
export const esEnlaceMediafire = t => /^https?:\/\/(www\.)?mediafire\.com\/(file|view|download)\//i.test(String(t || '').trim())
export async function mediafire(enlace) {
  const d = (await delirius('/download/mediafire', { url: enlace }, { ms: 40000 })).data
  const x = Array.isArray(d) ? d[0] : d || {}
  const url = [x.download, x.link, x.url, x.downloadUrl].find(u => /^https?:\/\//.test(u || ''))
  if (!url) throw new Error('MediaFire no me dio el archivo')
  const nombre = String(x.filename || x.name || x.title || decodeURIComponent(url.split('?')[0].split('/').pop() || 'archivo')).slice(0, 120)
  return { nombre, peso: String(x.size || x.filesize || ''), tipo: String(x.mime || x.mimetype || x.type || ''), url }
}

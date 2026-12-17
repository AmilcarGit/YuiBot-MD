// Código Oficial de YuiBot-MD.by AmilcarGit
import { anotar } from './estadisticas.js'
import { decidirAcceso } from './restricciones.js'
import { protegerEnvio } from './limite.js'
import fs from 'fs'
import path from 'path'
import ajustes from '../ajustes.js'
import { habilidades } from './cargador.js'
import { usuario, chat, moverUsuario, todosUsuarios } from './memoria.js'
import { encolar } from './cola.js'
import { aBotonesWa, textoAlterno } from './botones.js'
import { vigilar } from './guardia.js'
import { esSubbot, nombreDe, prefijosDe } from './subbots.js'
import { decidirResponsable } from './responsable.js'
import { charlaLibre } from './charla.js'
import { accionesDisponibles, habilidadDe } from './acciones.js'
import { esperaDe, quitarEspera } from './esperas.js'
import { esChaty } from './libreria.js'
import { ganarXp } from './juego.js'
import { extraerTexto, soloNumero } from './utiles.js'
import { dice, mal, ok } from '../estilo/index.js'

/** Convierte un enlace o ruta (imagen, GIF o video) en el contenido que entiende sock.sendMessage; null si no hay. */
export function adjuntoDe(medio) {
  if (!medio) return null
  const ref = /^https?:\/\//i.test(medio) ? medio : path.resolve(medio)
  if (!/^https?:\/\//i.test(ref) && !fs.existsSync(ref)) return null
  const ext = ref.split('?')[0].split('.').pop().toLowerCase()
  if (['mp4', 'mov', 'webm', 'gif'].includes(ext)) return { video: { url: ref }, gifPlayback: true }
  if (['jpg', 'jpeg', 'png', 'webp'].includes(ext)) return { image: { url: ref } }
  return null
}

const cacheGrupos = new Map()

async function metadatos(sock, jid) {
  const previo = cacheGrupos.get(jid)
  if (previo && Date.now() - previo.hora < 60000) return previo.datos
  const datos = await sock.groupMetadata(jid)
  cacheGrupos.set(jid, { datos, hora: Date.now() })
  return datos
}

function esAdminDe(meta, identidades) {
  return Boolean(meta?.participants.some(p =>
    p.admin && [p.id, p.lid, p.phoneNumber].some(x => x && identidades.has(soloNumero(x)))
  ))
}

// WhatsApp a veces oculta el teléfono (id LID de 15 dígitos). Se busca el teléfono real en el mensaje,
// en el mapa LID→teléfono de la sesión o en la lista de participantes del grupo.
async function telefonoReal(sock, m, candidatos, meta) {
  const directo = candidatos.find(j => j.endsWith('@s.whatsapp.net'))
  if (directo) return directo
  const lid = candidatos.find(j => j.endsWith('@lid'))
  if (!lid) return undefined
  for (const extra of [m.key.senderPn, m.key.participantPn, m.senderPn]) {
    if (extra) return String(extra).includes('@') ? extra : `${extra}@s.whatsapp.net`
  }
  const participante = meta?.participants.find(p => p.id === lid || p.lid === lid)
  if (participante?.phoneNumber) return participante.phoneNumber
  try {
    const pn = await sock.signalRepository?.lidMapping?.getPNForLID?.(lid)
    if (pn) return pn
  } catch {}
  return undefined
}

// Ids de los mensajes que el propio bot envió, para no contestarse a sí mismo cuando se aceptan mensajes del número vinculado.
const enviadosPorBot = new Set()
function recordarEnvios(sock) {
  if (sock.__yuiEnvios) return
  sock.__yuiEnvios = true
  const original = sock.sendMessage.bind(sock)
  sock.sendMessage = async (...args) => {
    const r = await original(...args)
    if (r?.key?.id) { enviadosPorBot.add(r.key.id); if (enviadosPorBot.size > 1000) enviadosPorBot.delete(enviadosPorBot.values().next().value) }
    return r
  }
}

export async function procesar(sock, { messages, type }) {
  recordarEnvios(sock)
  if (type !== 'notify') return
  await Promise.all(messages.map(m => atender(sock, m).catch(error => console.error(error))))
}

// Ids de mensajes ya atendidos por cada conexión: WhatsApp a veces entrega el mismo mensaje varias veces (reconexiones) y no debe responderse dos veces.
const atendidosPor = new WeakMap()

async function atender(sock, m) {
  if (!m.message) return
  protegerEnvio(sock, nombreDe(sock))
  if (m.key?.id) {
    const clave = `${m.key.remoteJid}:${m.key.id}`
    const vistos = atendidosPor.get(sock) || atendidosPor.set(sock, new Set()).get(sock)
    if (vistos.has(clave)) return
    vistos.add(clave)
    if (vistos.size > 2000) vistos.delete(vistos.values().next().value)
  }
  // El número vinculado también puede usar el bot: lo que escribe desde su teléfono con el prefijo es un comando suyo (y es dueño).
  const propio = Boolean(m.key.fromMe)
  if (propio && (enviadosPorBot.has(m.key.id) || !prefijosDe(sock).some(p => String(extraerTexto(m) || '').trimStart().startsWith(p)))) return

  const jid = m.key.remoteJid
  if (!jid || jid === 'status@broadcast' || jid.endsWith('@newsletter')) return

  const grupo = jid.endsWith('@g.us')
  // Varios bots (principal + sub-bots) en el mismo grupo reciben el mismo mensaje: solo uno responde.
  let soloComando = false
  // Si esta persona dejó una espera en este bot (p. ej. .audio pidió su audio), este mensaje es suyo aunque otro bot sea el responsable del grupo.
  const esperaPropia = !propio ? esperaDe(sock, m) : null
  if (grupo && m.key.id && !esperaPropia) {
    const decision = await decidirResponsable({ clave: `${jid}:${m.key.id}`, esPrincipal: !esSubbot(sock), prefijos: prefijosDe(sock), texto: extraerTexto(m) || '' })
    if (decision === 'ignorar') return
    soloComando = decision === 'comando'
  }
  const origen = propio ? String(sock.user?.id || '').replace(/:\d+(?=@)/, '') : grupo ? m.key.participant : jid
  if (!origen) return

  const candidatos = [origen, m.key.participantAlt, m.key.remoteJidAlt].filter(Boolean)
  const meta = grupo ? await metadatos(sock, jid).catch(() => null) : null
  const pn = (await telefonoReal(sock, m, candidatos, meta)) || origen
  const numero = soloNumero(pn)
  const identidades = new Set([...candidatos, pn].map(soloNumero))
  // Si antes se guardó con el id oculto, el perfil se pasa al teléfono.
  for (const j of candidatos) if (j.endsWith('@lid')) moverUsuario(soloNumero(j), numero)

  const esDueno = propio || ajustes.dueno.some(d => identidades.has(d))
  const esAdmin = grupo ? esAdminDe(meta, identidades) : false

  const texto = extraerTexto(m)
  const u = usuario(numero)
  const c = chat(jid)

  if (!propio && chat('_global').autoleer === true) sock.readMessages([m.key]).catch(() => {})
  const ctx = {
    sock,
    m,
    jid,
    grupo,
    numero,
    texto,
    esDueno,
    esAdmin,
    usuario: u,
    chat: c,
    prefijo: '',
    nombreBot: nombreDe(sock),
    esSubbot: esSubbot(sock),
    args: [],
    responder: contenido => encolar(jid, () => sock.sendMessage(jid, { text: contenido }, { quoted: m })),
    enviar: (contenido, opciones) => encolar(jid, () => sock.sendMessage(jid, contenido, opciones)),
    botonesActivos: ajustes.botones && !esChaty(), // Chaty no tiene botones
    acciones: accionesDisponibles,
    // La IA pide un comando en nombre del usuario: pasa por los mismos permisos que si lo escribiera él.
    ejecutarComando: (nombre, args) => { const h = habilidadDe(nombre); return h ? ejecutarHabilidad(ctx, h, args) : false },
    // Regalo de monedas a otro jugador registrado en este mismo bot.
    regalar: async (destino, cantidad) => {
      if (destino === numero) throw new Error('No puedes regalarte a ti mismo.')
      const otro = todosUsuarios()[destino]
      if (!otro?.registrado) throw new Error('Ese número no está registrado en el bot.')
      if (u.monedas < cantidad) throw new Error('No tienes tantas monedas.')
      u.monedas -= cantidad
      otro.monedas += cantidad
      return { nombre: otro.nombre }
    },
    // Texto con botones; si WhatsApp no los acepta, el mismo texto con los atajos escritos.
    botones: (contenido, lista, { pie, media } = {}) => encolar(jid, async () => {
      if (ajustes.botones && !esChaty()) {
        try {
          // Con imagen, GIF o video: el texto va como pie de la imagen y los botones debajo.
          const adjunto = adjuntoDe(media)
          if (adjunto) {
            try {
              return await sock.sendMessage(jid, { ...adjunto, caption: contenido, footer: pie || ctx.nombreBot, buttonsFormat: ajustes.botonesFormato, buttons: aBotonesWa(lista, ctx.prefijo) }, { quoted: m })
            } catch (error) {
              console.error(`Botones con medio: ${error.message}`)
            }
          }
          return await sock.sendMessage(jid, { text: contenido, footer: pie || ctx.nombreBot, buttonsFormat: ajustes.botonesFormato, buttons: aBotonesWa(lista, ctx.prefijo) }, { quoted: m })
        } catch (error) {
          console.error(`Botones: ${error.message}`)
        }
      }
      return sock.sendMessage(jid, { text: contenido + textoAlterno(lista, ctx.prefijo) }, { quoted: m })
    })
  }

  // Baneos y silencios (el dueño siempre pasa).
  const acceso = decidirAcceso({ esDueno, esAdmin, grupo, usuario: u, chat: c, numero, esComando: prefijosDe(sock).some(p => String(texto || '').trimStart().startsWith(p)), antiprivado: !esSubbot(sock) && chat('_global').antiprivado === true })
  if (acceso.accion === 'borrar') { await sock.sendMessage(jid, { delete: m.key }).catch(() => {}); return }
  if (acceso.accion === 'ignorar') return
  if (acceso.accion === 'avisar') return ctx.responder(mal(`Estás baneado/a y no puedes usar el bot.\n📝 Motivo: ${acceso.motivo}`))

  if (esperaPropia) {
    quitarEspera(m)
    try { await esperaPropia.alRecibir(ctx) } catch (error) { console.error(`espera: ${error.message}`); await ctx.responder(mal(dice('fallo'))) }
    return
  }

  if (!soloComando) {
    u.mensajes++
    if (Date.now() - u.ultimoXp > 10000) {
      u.ultimoXp = Date.now()
      if (ganarXp(u, 6) && u.registrado) {
        await ctx.responder(ok(dice('nivelUp', { nombre: u.nombre, nivel: u.nivel })))
      }
    }

    if (await vigilar(ctx)) return
  }

  const prefijo = prefijosDe(sock).find(p => texto.startsWith(p))
  if (!prefijo) {
    // Chat privado sin comando: responde la IA (tras aceptar sus términos y reglas).
    if (!grupo && !propio && !ctx.esSubbot && texto.trim()) {
      ctx.prefijo = prefijosDe(sock)[0] || '.'
      await charlaLibre(ctx).catch(error => console.error(`charla: ${error.message}`))
    }
    return
  }

  const [nombre, ...args] = texto.slice(prefijo.length).trim().split(/\s+/)
  const habilidad = habilidades.get((nombre || '').toLowerCase())
  if (!habilidad) return

  ctx.prefijo = prefijo
  await ejecutarHabilidad(ctx, habilidad, args)
}

/** Aplica los permisos de la habilidad y la ejecuta; devuelve true si llegó a correr. */
async function ejecutarHabilidad(ctx, habilidad, args) {
  const { sock, m, grupo, esDueno, esAdmin, usuario: u, chat: c, prefijo } = ctx
  Object.assign(ctx, { args, comando: habilidad.nombre })

  if (grupo && c.soloAdmin && !esAdmin && !esDueno) return false
  // Funciones que solo tiene el bot principal (por ejemplo la IA): los sub-bots no las ofrecen.
  if (habilidad.soloPrincipal && ctx.esSubbot) return ctx.responder(mal('Esa función solo está en el bot principal.')).then(() => false)
  if (habilidad.soloDueno && !esDueno) return ctx.responder(mal(dice('soloDueno'))).then(() => false)
  if (habilidad.soloGrupo && !grupo) return ctx.responder(mal(dice('soloGrupo'))).then(() => false)
  if (habilidad.soloPrivado && grupo) return ctx.responder(mal(dice('soloPrivado'))).then(() => false)
  if (habilidad.soloAdmin && !esAdmin && !esDueno) return ctx.responder(mal(dice('soloAdmin'))).then(() => false)
  if (habilidad.nsfw && !c.nsfw) return ctx.responder(mal(grupo ? `El contenido +18 está desactivado en este grupo. Un admin puede activarlo con ${prefijo}nsfw on` : 'El contenido +18 solo se usa en grupos donde un admin lo activó con .nsfw on')).then(() => false)
  if (habilidad.registro && !u.registrado) return ctx.responder(mal(dice('registro', { prefijo }))).then(() => false)

  try {
    await habilidad.ejecutar(sock, m, ctx)
    anotar(chat('_global'), habilidad.nombre, true)
    return true
  } catch (error) {
    anotar(chat('_global'), habilidad.nombre, false)
    console.error(`Error en ${habilidad.nombre}:`, error)
    await ctx.responder(mal(dice('fallo')))
    return false
  }
}

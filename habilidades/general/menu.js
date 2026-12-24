// Código Oficial de YuiBot-MD.by AmilcarGit
import ajustes from '../../ajustes.js'
import { listar } from '../../nucleo/cargador.js'
import { caja, dice, firma, fuente, nieve, temaActivo } from '../../estilo/index.js'
import { esChaty } from '../../nucleo/libreria.js'
import { formato } from '../../nucleo/utiles.js'
import { ZONA } from '../../estilo/temas.js'

const titulos = {
  general: 'General',
  economia: 'Economía',
  juegos: 'Juegos',
  descargas: 'Descargas',
  herramientas: 'Herramientas',
  stickers: 'Stickers',
  grupo: 'Grupo',
  subbots: 'Sub-bots',
  dueno: 'Dueño'
}

const orden = Object.keys(titulos)
const posicion = c => (orden.includes(c) ? orden.indexOf(c) : orden.length)

// Icono de cada comando en el desplegable; los que no están usan el de su categoría.
export const ICONOS = {
  clima: '🌤️', dueno: '👑', menu: '📜', ping: '🏓', infobot: '📡', etiqueta: '🏷️', stexto: '✍️', etiquetas: '📋', terminos: '📋', iareglas: '📜', iaacepto: '✅', iaoff: '🔕', iaborrar: '🧹', tomp3: '🎶', daily: '🎁', dar: '💝', gacha: '🎰', inventario: '🎒', perfil: '🪪', registrar: '📝', tienda: '🛒', top: '🏆', trabajar: '⚒️',
  adivina: '🔮', dado: '🎲', moneda: '🪙', ppt: '✊', ruleta: '🎡', play: '🎵', yts: '🔎', ytmp3: '🎧', audio: '🎼', ytmp4: '🎬', pin: '📌', pinvid: '📹', facebook: '📘', tiktok: '🎵', capcut: '🎞️', encuesta: '📊', ban: '🚫', unban: '✅', banchat: '🔇', waifu: '🌸', nsfw: '🔞', autoleer: '👀', antiprivado: '🔒', estadisticas: '📈', mute: '🔇', unmute: '🔊', evento: '📅', transcribir: '📝', vermas: '👁️', instagram: '📸', twitter: '🐦', threads: '🧵', spotify: '🟢', soundcloud: '🟠',
  acortar: '🔗', calc: '🧮', cambio: '💱', hora: '🕒', qr: '📱', traducir: '🌐', wiki: '📚', tts: '🎙️', ssweb: '🖼️', reaccion: '🤗', sticker: '🎀', stickerly: '🧩', saudio: '🔊', toimg: '🖼️',
  sorteo: '🎟️', todos: '📣', hidetag: '👻', kick: '🚪', promote: '⬆️', demote: '⬇️', antienlaces: '🔗', antifalsos: '🛡️', bienvenida: '👋', serbot: '🤖', mibot: '📡', detenerbot: '🛑', cupos: '🎟️', quitarbot: '🗑️', prefijo: '⚙️', letra: '🎼', anime: '🎌', brat: '💚', attp: '🌈', ship: '💘', verdadoreto: '🔮', nombrebot: '🏷️', subbots: '🤖', datos: '📊', reiniciar: '♻️', update: '🆕', warn: '⚠️', unwarn: '💚', advertencias: '📋', maxwarn: '🎚️', paquete: '📦', harem: '🎴', vender: '💱', intercambiar: '🔄', aceptar: '🤝', tema: '🎨', web: '🌍', ia: '🤖', noticias: '📰', apk: '📲', mediafire: '📁', modoadmin: '🔒', abrir: '🔓', cerrar: '🔐', link: '🔗', resetlink: '♻️', setname: '✏️', setdesc: '📝', admins: '👑', chiste: '😄', dato: '💡', vip: '⭐', darvip: '🌟', quitarvip: '🔓', minar: '⛏️', cofre: '📦', mayormenor: '🃏', ahorcado: '🪢', numero: '🎯', gachadiario: '🎡', topgacha: '🏅', autoadmin: '👑', getcanal: '📺', revisar: '🩺', pokemon: '🎒', pokedex: '📖'
}
/** Resumen corto para el desplegable: lo que va antes de los dos puntos (sin el ejemplo de uso). */
export const resumen = ayuda => String(ayuda || '').split(/:\s/)[0].replace(/\s+\.\w+.*$/, '').replace(/\s*[·|\-–]\s*$/, '').trim()

/** Barra de progreso hacia el siguiente nivel (nivel = √(xp/10) + 1, igual que en nucleo/juego.js). */
function progreso(xp, nivel, largo = 8) {
  const desde = 10 * (nivel - 1) ** 2; const hasta = 10 * nivel ** 2
  const p = Math.min(1, Math.max(0, (xp - desde) / (hasta - desde || 1)))
  const llenos = Math.round(p * largo)
  return { barra: '▰'.repeat(llenos) + '▱'.repeat(largo - llenos), porcentaje: Math.round(p * 100) }
}

export const ENLACES = { chaty: 'https://chaty-weld.vercel.app', datos: 'https://yuibot-datos.vercel.app/yui' }
const RANGOS = [[1, '🌱 Novato'], [3, '📘 Aprendiz'], [6, '🗡️ Aventurero'], [10, '🛡️ Veterano'], [15, '🔮 Maestro'], [25, '👑 Leyenda']]
const rangoDe = nivel => RANGOS.filter(([desde]) => nivel >= desde).at(-1)[1]
const CONSEJOS = ['{p}tts hola, soy Yui 🎙️', '{p}abrazo @amigo 🤗', '{p}spotify bad bunny 🎧', '{p}s para crear stickers 🎀', '{p}tiktok enlace 🎵', '{p}ssweb google.com 📸', '{p}traducir en hola 🌐', '{p}gacha para invocar 🎰']

export const DESCRIPCION = {
  general: 'Perfil, ayuda y datos del bot',
  economia: 'Monedas, gacha, tienda y trabajo',
  juegos: 'Retos y diversión',
  descargas: 'Música, videos y redes sociales',
  herramientas: 'Traductor, QR, clima y más',
  stickers: 'Crea y edita stickers',
  grupo: 'Moderación y administración',
  subbots: 'Convierte tu número en bot',
  dueno: 'Solo para el dueño'
}
const ALIAS = { sticker: 'stickers', juego: 'juegos', 'dueño': 'dueno', subbot: 'subbots', herramienta: 'herramientas', herramientas: 'herramientas', descarga: 'descargas', admin: 'grupo', grupos: 'grupo' }
const sinTildes = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

/** Qué categoría pidió la persona (.menu stickers, .menu economía, .menu sub…) o null. */
export function resolverCategoria(texto, claves) {
  const q = sinTildes(texto)
  if (!q) return null
  const directa = ALIAS[q] || q
  if (claves.includes(directa)) return directa
  const parecidas = claves.filter(c => c.startsWith(q) || sinTildes(titulos[c]).startsWith(q))
  return parecidas.length === 1 ? parecidas[0] : null
}

/** Cabecera del menú: corta, con tus datos. Lo demás va debajo del "Leer más". */
export function menuCompacto({ tema, nombre, nombreBot = ajustes.nombre, prefijo, total, usuario = {}, ahora = new Date(), zona = ZONA }) {
  const t = tema.emojis
  const n = Number.isFinite(usuario.nivel) ? usuario.nivel : null
  const xp = Number.isFinite(usuario.xp) ? usuario.xp : 0
  const { barra, porcentaje } = n ? progreso(xp, n) : {}
  const h = Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hour12: false, timeZone: zona }).format(ahora)) % 24
  const saludo = h < 6 ? '🌙 Buenas madrugadas' : h < 12 ? '🌅 Buenos días' : h < 19 ? '☀️ Buenas tardes' : '🌙 Buenas noches'
  const consejo = CONSEJOS[Math.floor(ahora.getTime() / 3600e3) % CONSEJOS.length].replace('{p}', prefijo)
  return [
    `┏━━━━━ ${t.titulo} ━━━━━┓`,
    `   ${fuente(nombreBot, tema.fuente)}`,
    `┗━━━━━ ${t.item} ━━━━━┛`,
    `${saludo}, *${nombre}* ${t.persona}`,
    n && `${rangoDe(n)} · Nivel *${n}* ${barra} ${porcentaje}%`,
    [Number.isFinite(usuario.monedas) && `${t.dinero} ${formato(usuario.monedas)}`, usuario.racha && `${t.racha} Racha ${usuario.racha}`, `⚙️ Prefijo *${prefijo}*`, `📚 ${total}`].filter(Boolean).join('  ·  '),
    `🌐 ${ENLACES.datos.replace('https://', '')}`,
    `${t.item} Prueba: *${consejo}*`,
    `📖 Toca *Leer más* ▾ para ver los comandos`
  ].filter(x => x !== null && x !== false && x !== undefined).join('\n')
}

/** Cuadro con las categorías y cuántos comandos tiene cada una. */
export function cuadroCategorias({ claves, porCategoria, tema, prefijo }) {
  return [
    '┏━━ 📂 CATEGORÍAS ━━┓',
    ...claves.map(c => `┃ ${tema.iconos?.[c] || tema.emojis.item} ${titulos[c] || c} · ${porCategoria.get(c).length}`),
    '┗━━━━━━━━━━━━━━━━━━┛',
    `💡 ${prefijo}menu <categoría> → solo esa`
  ].join('\n')
}

/** WhatsApp pliega el texto largo con "Leer más" si antes hay muchos caracteres invisibles. */
export const LEER_MAS = '\u200e'.repeat(4001)

/** Un bloque por categoría: título en negrita y, por comando, su nombre en negrita con la descripción en cita (>). */
export function bloqueCategoria({ clave, comandos, tema, prefijo }) {
  const lineas = [...comandos].sort((a, b) => a.nombre.localeCompare(b.nombre)).map(h => `${ICONOS[h.nombre] || tema.iconos?.[clave] || tema.emojis.item} *${prefijo}${h.nombre}*\n> ${resumen(h.ayuda) || 'Sin descripción'}`)
  return [`╭──────〔 ${tema.iconos?.[clave] || tema.emojis.item} *${(titulos[clave] || clave).toUpperCase()}* · ${comandos.length} 〕──────╮`, '', lineas.join('\n\n'), '', '╰──────────────────────╯'].join('\n')
}

/** Todos los comandos juntos, de la A a la Z: nombre en negrita y descripción en cita (>). */
export function listaComandos({ comandos, tema, prefijo }) {
  return [...comandos].sort((a, b) => a.nombre.localeCompare(b.nombre))
    .map(h => `${ICONOS[h.nombre] || tema.iconos?.[h.categoria] || tema.emojis.item} *${prefijo}${h.nombre}*\n> ${resumen(h.ayuda) || 'Sin descripción'}`).join('\n\n')
}

export default {
  nombre: 'menu',
  alias: ['grimorio', 'ayuda'],
  categoria: 'general',
  ayuda: 'Menú completo en un mensaje · menu stickers: solo una categoría',
  async ejecutar(sock, m, ctx) {
    const tema = temaActivo()
    const visibles = listar().filter(h => (!h.soloDueno || ctx.esDueno) && !(h.soloPrincipal && ctx.esSubbot))
    const porCategoria = new Map()
    for (const h of visibles) {
      if (!porCategoria.has(h.categoria)) porCategoria.set(h.categoria, [])
      porCategoria.get(h.categoria).push(h)
    }
    const claves = [...porCategoria.keys()].sort((a, b) => posicion(a) - posicion(b))
    const pedido = ctx.args[0]
    const clave = resolverCategoria(pedido, claves)
    const bloque = c => bloqueCategoria({ clave: c, comandos: porCategoria.get(c), tema, prefijo: ctx.prefijo })

    // Una sola categoría: .menu stickers
    if (clave) return ctx.responder([bloque(clave), `💡 ${ctx.prefijo}menu para ver todo.`, firma()].join('\n\n'))

    // Todo el menú en un solo mensaje: tarjeta a la vista y, tras "Leer más", solo los comandos (sin categorías), de la A a la Z.
    const aviso = pedido && !/^(todo|todos|completo|all)$/i.test(pedido) ? `🤔 No conozco la categoría «${String(pedido).slice(0, 20)}». Aquí está todo:\n\n` : ''
    const cabecera = menuCompacto({ tema, nombre: ctx.usuario.nombre || 'viajero', prefijo: ctx.prefijo, total: visibles.length, nombreBot: ctx.nombreBot, usuario: ctx.usuario })
    const comandos = listaComandos({ comandos: visibles, tema, prefijo: ctx.prefijo })
    await ctx.responder([`${aviso}${cabecera}${esChaty() ? '' : LEER_MAS}`, comandos, firma()].join('\n\n'))
  }
}

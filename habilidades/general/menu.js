// Código Oficial de YuiBot-MD.by AmilcarGit
import ajustes from '../../ajustes.js'
import { listar } from '../../nucleo/cargador.js'
import { caja, dice, firma, fuente, nieve, temaActivo } from '../../estilo/index.js'
import { conBotones } from '../../nucleo/botones.js'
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
export const resumen = ayuda => String(ayuda || '').split(/:\s/)[0].replace(/\s+\.\w+.*$/, '').trim()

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

/** Primer nivel: un solo desplegable con las categorías (caben todas, WhatsApp admite 10 filas por sección). */
export function desplegableCategorias({ claves, porCategoria, tema }) {
  return {
    texto: '📂 Categorías',
    secciones: [{
      titulo: 'Elige una categoría',
      filas: claves.map(c => ({
        titulo: `${tema.iconos?.[c] || tema.emojis.item} ${titulos[c] || c}`,
        descripcion: `${porCategoria.get(c).length} comandos · ${DESCRIPCION[c] || ''}`.trim(),
        cmd: `menu ${c}`
      }))
    }]
  }
}

/** Segundo nivel: los comandos de una categoría (partidos de 10 en 10, que es lo que admite WhatsApp). */
export function desplegableComandos({ clave, comandos, tema, prefijo }) {
  const filas = [...comandos].sort((a, b) => a.nombre.localeCompare(b.nombre))
    .map(h => ({ titulo: `${ICONOS[h.nombre] || tema.iconos?.[clave] || tema.emojis.item} ${prefijo}${h.nombre}`, descripcion: resumen(h.ayuda), cmd: h.nombre }))
  const partes = Math.ceil(filas.length / 10)
  return {
    texto: '📜 Comandos',
    secciones: Array.from({ length: partes }, (_, i) => ({ titulo: `${titulos[clave] || clave}${partes > 1 ? ` ${i + 1}/${partes}` : ` · ${filas.length}`}`, filas: filas.slice(i * 10, i * 10 + 10) }))
  }
}

/** Menú principal con botones: corto, con tus datos; las categorías van en el desplegable. */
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
    '👇 Toca *📂 Categorías*'
  ].filter(x => x !== null && x !== false && x !== undefined).join('\n')
}

export default {
  nombre: 'menu',
  alias: ['grimorio', 'ayuda'],
  categoria: 'general',
  ayuda: 'Menú por categorías: menu · menu stickers · menu todo',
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
    const todo = /^(todo|todos|completo|all)$/i.test(pedido || '')
    const clave = resolverCategoria(pedido, claves)
    const icono = c => tema.iconos?.[c] || tema.emojis.item
    const aviso = pedido && !todo && !clave ? `🤔 No conozco la categoría «${String(pedido).slice(0, 20)}». Estas son las que hay:\n\n` : ''

    // Segundo nivel: una categoría.
    if (clave) {
      const lista = porCategoria.get(clave)
      const texto = caja(titulos[clave] || clave, [`${lista.length} comandos · ${DESCRIPCION[clave] || ''}`, '', lista.map(h => h.nombre).sort().join(' · ')], { emoji: icono(clave) })
      if (ctx.botonesActivos) return conBotones(ctx, `${texto}\n\n👇 Toca *📜 Comandos* y elige`, [desplegableComandos({ clave, comandos: lista, tema, prefijo: ctx.prefijo }), { texto: '⬅️ Menú', cmd: 'menu' }])
      const ordenados = [...lista].sort((a, b) => a.nombre.localeCompare(b.nombre))
      return ctx.responder([texto, '', ordenados.map(h => `${tema.emojis.item} ${ctx.prefijo}${h.nombre} › ${h.ayuda}`).join('\n'), `\n💡 ${ctx.prefijo}menu para volver.`].join('\n'))
    }

    // Todo en un solo texto (para quien lo quiera completo).
    if (todo) {
      const bloques = claves.map(c => caja(titulos[c] || c, porCategoria.get(c).sort((a, b) => a.nombre.localeCompare(b.nombre)).map(h => `${tema.emojis.item} ${ctx.prefijo}${h.nombre} › ${h.ayuda}`), { emoji: icono(c) }))
      return ctx.responder([nieve(), ...bloques, firma()].join('\n\n'))
    }

    // Primer nivel: el menú principal.
    if (ctx.botonesActivos) {
      const texto = menuCompacto({ tema, nombre: ctx.usuario.nombre || 'viajero', prefijo: ctx.prefijo, total: visibles.length, nombreBot: ctx.nombreBot, usuario: ctx.usuario })
      return conBotones(ctx, aviso + texto, [desplegableCategorias({ claves, porCategoria, tema }), { texto: '🌐 Copiar web', copiar: ENLACES.datos }], { media: ajustes.menuMedia })
    }
    await ctx.responder([nieve(), caja(ctx.nombreBot || ajustes.nombre, [
      aviso.trim() || dice('saludo', { nombre: ctx.usuario.nombre || 'viajero' }), '',
      ...claves.map(c => `${icono(c)} ${ctx.prefijo}menu ${c} › ${titulos[c] || c} (${porCategoria.get(c).length})`)
    ]), `💡 ${ctx.prefijo}menu categoría para ver sus comandos · ${ctx.prefijo}menu todo para verlo todo.`, firma()].join('\n\n'))
  }
}

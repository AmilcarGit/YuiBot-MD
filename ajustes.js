// Código Oficial de YuiBot-MD.by AmilcarGit
import 'dotenv/config'
import path from 'path'
import fs from 'fs'
import { esChaty } from './nucleo/libreria.js'

const lista = (valor, defecto) => (valor ?? defecto).split(',').map(x => x.trim()).filter(Boolean)

// Imagen, GIF o video del menú: un enlace directo (MENU_MEDIA=https://...) o un archivo en la carpeta media/ (menu.mp4, menu.jpg, menu.png, menu.webp o menu.gif).
// Si no hay ninguno de los dos, se usa el video oficial del menú. MENU_MEDIA=off lo desactiva.
const medioMenu = () => {
  const env = process.env.MENU_MEDIA?.trim()
  if (/^(off|no|false|0)$/i.test(env || '')) return ''
  if (env) return env
  return ['mp4', 'gif', 'jpg', 'jpeg', 'png', 'webp'].map(e => path.join('media', `menu.${e}`)).find(f => fs.existsSync(f)) || 'https://files.catbox.moe/rcfcf3.mp4'
}

// APIs de terceros en un solo lugar. Cada una se puede cambiar con API_<NOMBRE>_URL y API_<NOMBRE>_KEY (ej.: API_DELIRIUS_URL).
// Las claves no van en el código: si una API pide clave, ponla en .env o en las variables del hosting.
const api = (nombre, url, clave = null) => {
  const N = nombre.toUpperCase()
  return { url: (process.env[`API_${N}_URL`]?.trim() || url).replace(/\/$/, ''), clave: process.env[`API_${N}_KEY`]?.trim() || clave }
}

export default {
  // ── Identidad ──
  nombre: 'YuiBot-MD',
  creador: 'AmilcarGit',
  packname: process.env.PACKNAME?.trim() || '🌸 YuiBot-MD',
  autor: process.env.AUTOR?.trim() || 'AmilcarGit | © 2026',
  moneda: process.env.MONEDA?.trim() || 'YuiCoins',
  // ── Dueños: [numero, nombre]. DUENO=num1,num2 en .env los reemplaza. ──
  duenos: [['51910227479', 'AmilcarGit']],
  dueno: lista(process.env.DUENO, esChaty() && process.env.BOT_NUMBER ? process.env.BOT_NUMBER : '51910227479'),
  // ── Canal oficial de WhatsApp ──
  canal: {
    id: process.env.CANAL_ID?.trim() || '120363410616526428@newsletter',
    enlace: process.env.CANAL_ENLACE?.trim() || 'https://whatsapp.com/channel/0029VbCv5KCAe5Vpc1nH6u1Y'
  },
  // ── Moderación ──
  maxAdvertencias: Math.min(10, Math.max(1, Number(process.env.MAX_ADVERTENCIAS) || 3)), // por defecto en cada grupo; se cambia con .maxwarn
  // ── APIs de terceros ──
  apis: {
    delirius: api('delirius', 'https://api.delirius.online'),
    siputzx: api('siputzx', 'https://api.siputzx.my.id'),
    vreden: api('vreden', 'https://api.vreden.web.id'),
    nekolabs: api('nekolabs', 'https://api.nekolabs.web.id'),
    ootaizumi: api('ootaizumi', 'https://api.ootaizumi.web.id'),
    apifaa: api('apifaa', 'https://api-faa.my.id'),
    xyro: api('xyro', 'https://api.xyro.site'),
    yupra: api('yupra', 'https://api.yupra.my.id'),
    adonix: api('adonix', 'https://api-adonix.ultraplus.click'),
    stellar: api('stellar', 'https://api.stellarwa.xyz'),
    // Evogb (imágenes y reacciones anime). La clave va aquí por decisión del dueño; API_EVOGB_KEY la reemplaza.
    evogb: api('evogb', 'https://api.evogb.org', 'evogb-jRhjmDSp')
  },
  prefijos: lista(process.env.PREFIJOS, '.,!,#,/'),
  login: process.env.LOGIN === 'qr' ? 'qr' : 'codigo',
  sesionPrincipal: path.join(process.env.ALMA_DIR?.trim() || 'alma', 'principal'),
  sesionSubbots: path.join(process.env.ALMA_DIR?.trim() || 'alma', 'subbots'),
  maxSubbots: Number(process.env.MAX_SUBBOTS || 5),
  motor: process.env.MEMORIA_MOTOR === 'sqlite' ? 'sqlite' : 'json',
  // Base de datos oficial de Yui (ranking y chat web). Para usar la tuya cambia DATOS_URL; para desactivarla, DATOS_URL=off.
  // Botones nativos de WhatsApp (Yui-Bails). BOTONES=off los reemplaza por texto con atajos.
  botones: !esChaty() && !/^(off|no|false|0)$/i.test(process.env.BOTONES?.trim() || ''), // Chaty no tiene botones
  // 'buttons' = botones clásicos (los demás ven la respuesta como texto normal, sin aviso de "actualiza WhatsApp"). 'interactive' = botones modernos.
  botonesFormato: /^interactive$/i.test(process.env.BOTONES_FORMATO?.trim() || '') ? 'interactive' : 'buttons',
  datosUrl: /^(off|no|false|0)$/i.test(process.env.DATOS_URL?.trim() || '') ? '' : (process.env.DATOS_URL?.trim() || 'https://yuibot-datos.vercel.app'),
  menuMedia: medioMenu(),
  // Comunidad donde se publican automáticamente los stickers con sonido (.saudio). COMUNIDAD_STICKERS=off lo desactiva; o pon otro enlace de invitación.
  comunidadStickers: /^(off|no|false|0)$/i.test(process.env.COMUNIDAD_STICKERS?.trim() || '') ? '' : (process.env.COMUNIDAD_STICKERS?.trim() || 'https://chat.whatsapp.com/LjTsGqvm9tH0LlueVTytq7'),
  sincroMs: 120000,
  // APIs de descargas. Las claves van aquí por defecto; para cambiarlas usa NEXORA_KEY / YOSOYO_KEY en .env.
  descargas: {
    // Dix (búsqueda de YouTube con resultados correctos, 100 peticiones). La clave va aquí por decisión del dueño; DIX_KEY la reemplaza.
    dix: { url: process.env.DIX_URL?.trim() || 'https://dixhub.one', clave: process.env.DIX_KEY?.trim() || 'dix_r6cuacwk8a9m' },
    yuiapi: { url: process.env.YUIAPI_URL?.trim() || 'https://yuiapi.vercel.app', clave: process.env.YUIAPI_KEY?.trim() || 'amk_i9vKkMEpbyOOueT2YcPxs68JFH3JaFzw' },
    nexora: { url: process.env.NEXORA_URL?.trim() || 'https://nexora-api-max6.onrender.com', clave: process.env.NEXORA_KEY?.trim() || 'nexora_1iw82j8LXamd1Qk4OVA8rjR5Bst0txDl' },
    yosoyo: { url: process.env.YOSOYO_URL?.trim() || 'https://api-yosoyyo-api-ofc.onrender.com', clave: process.env.YOSOYO_KEY?.trim() || 'AmilcarGit' },
    zorvyn: { url: process.env.ZORVYN_URL?.trim() || 'https://www.zorvyn.duckdns.org' },
    maxAudioBytes: 16 * 1024 * 1024, // más pesado que esto va por enlace
    espera: 45000 // las APIs gratuitas de Render pueden tardar en "despertar"
  },
  retardo: [800, 2000], // pausa entre mensajes seguidos (anti-spam)
  retardoRapido: [120, 400], // pausa del primer mensaje cuando el chat estaba en reposo
  falsos: lista(process.env.FALSOS, '')
}
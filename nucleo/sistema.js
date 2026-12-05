// Código Oficial de YuiBot-MD.by AmilcarGit
// Datos reales del servidor donde corre el bot: todo se lee del sistema, nada está escrito a mano.
import os from 'os'
import fs from 'fs'
import { execFile } from 'child_process'

const leer = ruta => { try { return fs.readFileSync(ruta, 'utf8').trim() } catch { return '' } }
const env = nombre => process.env[nombre]?.trim() || ''

export const duracion = seg => {
  seg = Math.max(0, Math.floor(seg))
  const d = Math.floor(seg / 86400); const h = Math.floor((seg % 86400) / 3600); const m = Math.floor((seg % 3600) / 60)
  return [d && `${d} d`, (d || h) && `${h} h`, `${m} min`, !d && !h && `${seg % 60} s`].filter(Boolean).join(' ')
}
export const bytes = n => {
  if (!Number.isFinite(n) || n < 0) return '—'
  const u = ['B', 'KB', 'MB', 'GB', 'TB']; let i = 0
  while (n >= 1024 && i < u.length - 1) { n /= 1024; i++ }
  return `${n.toFixed(i > 1 ? 2 : i ? 1 : 0)} ${u[i]}`
}

/** Dónde está alojado: se deduce de las variables y archivos que pone cada plataforma. */
export function alojamiento(e = process.env, existe = fs.existsSync) {
  const v = n => e[n]?.trim() || ''
  const docker = existe('/.dockerenv')
  if (v('RAILWAY_PROJECT_ID') || v('RAILWAY_ENVIRONMENT_ID')) return {
    plataforma: 'Railway', detalle: [
      v('RAILWAY_PROJECT_NAME') && `Proyecto: ${v('RAILWAY_PROJECT_NAME')}`,
      v('RAILWAY_SERVICE_NAME') && `Servicio: ${v('RAILWAY_SERVICE_NAME')}`,
      v('RAILWAY_ENVIRONMENT_NAME') && `Entorno: ${v('RAILWAY_ENVIRONMENT_NAME')}`,
      (v('RAILWAY_REPLICA_REGION') || v('RAILWAY_REGION')) && `Región: ${v('RAILWAY_REPLICA_REGION') || v('RAILWAY_REGION')}`,
      v('RAILWAY_DEPLOYMENT_ID') && `Deploy: ${v('RAILWAY_DEPLOYMENT_ID').slice(0, 8)}`
    ].filter(Boolean), commit: v('RAILWAY_GIT_COMMIT_SHA').slice(0, 7), rama: v('RAILWAY_GIT_BRANCH'), contenedor: true
  }
  if (v('RENDER')) return { plataforma: 'Render', detalle: [v('RENDER_SERVICE_NAME') && `Servicio: ${v('RENDER_SERVICE_NAME')}`], commit: v('RENDER_GIT_COMMIT').slice(0, 7), rama: v('RENDER_GIT_BRANCH'), contenedor: true }
  if (v('FLY_APP_NAME')) return { plataforma: 'Fly.io', detalle: [`App: ${v('FLY_APP_NAME')}`, v('FLY_REGION') && `Región: ${v('FLY_REGION')}`].filter(Boolean), contenedor: true }
  if (v('KOYEB_APP_NAME')) return { plataforma: 'Koyeb', detalle: [`App: ${v('KOYEB_APP_NAME')}`], contenedor: true }
  if (v('DYNO')) return { plataforma: 'Heroku', detalle: [`Dyno: ${v('DYNO')}`], contenedor: true }
  if (v('VERCEL')) return { plataforma: 'Vercel', detalle: [v('VERCEL_REGION') && `Región: ${v('VERCEL_REGION')}`].filter(Boolean), commit: v('VERCEL_GIT_COMMIT_SHA').slice(0, 7), contenedor: true }
  if (v('CODESPACES')) return { plataforma: 'GitHub Codespaces', detalle: [], contenedor: true }
  if (v('REPL_ID')) return { plataforma: 'Replit', detalle: [v('REPL_SLUG') && `Repl: ${v('REPL_SLUG')}`].filter(Boolean), contenedor: true }
  if (/com\.termux/.test(v('PREFIX')) || v('TERMUX_VERSION')) return { plataforma: 'Termux (Android)', detalle: [v('TERMUX_VERSION') && `Termux ${v('TERMUX_VERSION')}`].filter(Boolean), contenedor: false }
  return { plataforma: docker ? 'Docker' : os.platform() === 'win32' ? 'Windows' : 'Servidor propio (VPS/PC)', detalle: [], contenedor: docker }
}

const distro = () => (/^PRETTY_NAME="?([^"\n]+)/m.exec(leer('/etc/os-release')) || [])[1] || `${os.type()} ${os.release()}`

/** Memoria del contenedor (cgroup v2 o v1); si no hay límite, la del equipo. */
export function memoria() {
  const lim = leer('/sys/fs/cgroup/memory.max') || leer('/sys/fs/cgroup/memory/memory.limit_in_bytes')
  const uso = leer('/sys/fs/cgroup/memory.current') || leer('/sys/fs/cgroup/memory/memory.usage_in_bytes')
  const limite = Number(lim)
  if (uso && Number.isFinite(limite) && limite > 0 && limite < os.totalmem() * 2) return { usada: Number(uso), total: limite, origen: 'contenedor' }
  return { usada: os.totalmem() - os.freemem(), total: os.totalmem(), origen: 'equipo' }
}

export async function disco(ruta = '.') {
  try { const s = await fs.promises.statfs(ruta); return { total: s.blocks * s.bsize, libre: s.bavail * s.bsize } } catch { return null }
}

export function cpus() {
  const lista = os.cpus()
  const cuotas = leer('/sys/fs/cgroup/cpu.max').split(' ')
  const limite = cuotas[0] && cuotas[0] !== 'max' ? Number(cuotas[0]) / Number(cuotas[1]) : null
  return { modelo: (lista[0]?.model || 'desconocido').replace(/\s+/g, ' ').trim(), nucleos: lista.length, limite: Number.isFinite(limite) ? limite : null, carga: os.loadavg()[0] }
}

export const versionFfmpeg = () => new Promise(r => execFile('ffmpeg', ['-version'], { timeout: 4000 }, (e, out) => r(e ? null : (/ffmpeg version (\S+)/.exec(out) || [])[1] || null)))

/** Latencia real de red: tiempo de una petición HTTPS a los servidores de WhatsApp. */
export async function latenciaRed(url = 'https://web.whatsapp.com/', ms = 5000) {
  const t = performance.now()
  try { await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(ms) }); return Math.round(performance.now() - t) } catch { return null }
}

export const versionPaquete = nombre => {
  try { return JSON.parse(fs.readFileSync(new URL(`../node_modules/${nombre}/package.json`, import.meta.url), 'utf8')).version } catch { return null }
}
export const versionBot = () => { try { return JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version } catch { return null } }

/** Todo junto. `ruta` es la carpeta donde el bot guarda sus datos. */
export async function informe(ruta = '.') {
  const [d, ff, red] = await Promise.all([disco(ruta), versionFfmpeg(), latenciaRed()])
  return { host: alojamiento(), so: distro(), arq: `${os.platform()}/${os.arch()}`, nombreHost: os.hostname(), node: process.version, cpu: cpus(), mem: memoria(), proceso: process.memoryUsage(), disco: d, ffmpeg: ff, red, activoBot: process.uptime(), activoEquipo: os.uptime(), pid: process.pid }
}

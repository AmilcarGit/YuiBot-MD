// Código Oficial de YuiBot-MD.by AmilcarGit
// Comprueba si hay versión nueva en GitHub y, donde se puede (servidor propio, Termux), la instala.
import fs from 'fs'
import { execFile } from 'child_process'
import { alojamiento } from './sistema.js'

export const REPO = process.env.REPO_BOT?.trim() || 'AmilcarGit/YuiBot-MD'
export const RAMA = process.env.RAMA_BOT?.trim() || 'main'

const correr = (cmd, args, opciones = {}) => new Promise((resolve, reject) => {
  execFile(cmd, args, { timeout: 300000, maxBuffer: 4 << 20, ...opciones }, (error, stdout, stderr) => error ? reject(Object.assign(error, { stderr })) : resolve(String(stdout).trim()))
})

/** Commit que está corriendo: el de git si hay carpeta .git, si no el que pone la plataforma. */
export async function commitLocal({ run = correr, existe = fs.existsSync, env = process.env } = {}) {
  if (existe('.git')) { try { return await run('git', ['rev-parse', 'HEAD']) } catch { /* sin git instalado */ } }
  return env.RAILWAY_GIT_COMMIT_SHA || env.RENDER_GIT_COMMIT || env.VERCEL_GIT_COMMIT_SHA || env.SOURCE_COMMIT || ''
}

/** Últimos commits de la rama en GitHub, del más nuevo al más viejo. */
export async function commitsRemotos({ buscar = fetch, repo = REPO, rama = RAMA } = {}) {
  const cabeceras = { accept: 'application/vnd.github+json', 'user-agent': 'YuiBot-MD' }
  if (process.env.GITHUB_TOKEN?.trim()) cabeceras.authorization = `Bearer ${process.env.GITHUB_TOKEN.trim()}`
  const r = await buscar(`https://api.github.com/repos/${repo}/commits?sha=${encodeURIComponent(rama)}&per_page=30`, { headers: cabeceras, signal: AbortSignal.timeout(15000) })
  if (!r.ok) throw new Error(r.status === 403 ? 'GitHub limitó las consultas, prueba en unos minutos' : `GitHub respondió ${r.status}`)
  const lista = await r.json()
  return lista.map(c => ({ sha: c.sha, titulo: String(c.commit?.message || '').split('\n')[0], fecha: c.commit?.committer?.date || c.commit?.author?.date || '' }))
}

/** Compara lo instalado con GitHub. */
export async function revisar(deps = {}) {
  const [local, remotos] = await Promise.all([commitLocal(deps), commitsRemotos(deps)])
  if (!remotos.length) throw new Error('GitHub no devolvió commits')
  const ultimo = remotos[0]
  const pos = local ? remotos.findIndex(c => c.sha.startsWith(local) || local.startsWith(c.sha)) : -1
  return {
    local, ultimo, remotos,
    alDia: !!local && pos === 0,
    desconocido: !local,
    nuevos: pos > 0 ? remotos.slice(0, pos) : pos === -1 && local ? remotos : [],
    muchos: pos === -1 && !!local // el commit instalado es más viejo que los 30 últimos
  }
}

/** ¿Puede el bot actualizarse solo aquí? Solo con git y fuera de contenedores (ahí el código es de la imagen). */
export function puedeActualizarse({ existe = fs.existsSync, aloja = alojamiento() } = {}) {
  if (aloja.contenedor) return { ok: false, motivo: `En ${aloja.plataforma} el código viene de la imagen: hay que volver a desplegar desde el panel.` }
  if (!existe('.git')) return { ok: false, motivo: 'Esta instalación no es un clon de git (no tiene carpeta .git).' }
  return { ok: true }
}

/** git pull + npm install si cambiaron las dependencias. Devuelve lo hecho. */
export async function instalar({ run = correr } = {}) {
  const antes = await run('git', ['rev-parse', 'HEAD'])
  const estado = await run('git', ['status', '--porcelain', '--untracked-files=no'])
  if (estado) throw new Error('Hay archivos modificados a mano; guarda o descarta esos cambios y vuelve a intentar.')
  await run('git', ['pull', '--ff-only'])
  const despues = await run('git', ['rev-parse', 'HEAD'])
  if (antes === despues) return { antes, despues, npm: false }
  const cambios = await run('git', ['diff', '--name-only', antes, despues])
  const npm = /(^|\n)package(-lock)?\.json(\n|$)/.test(cambios)
  if (npm) await run('npm', ['install', '--omit=dev', '--no-audit', '--no-fund'])
  return { antes, despues, npm }
}

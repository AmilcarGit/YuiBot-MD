// Código Oficial de YuiBot-MD.by AmilcarGit
// Supervisor: arranca el bot en un proceso aparte y lo vuelve a levantar si se cae o se reinicia con .reiniciar / .update.
// Sirve en cualquier sistema (Termux, VPS, Windows). En Railway y similares no hace falta: la plataforma ya reinicia el proceso.
import { fork } from 'child_process'
import { fileURLToPath } from 'url'
import { esperaReinicio } from './nucleo/arranque.js'

let hijo = null
let parar = false
let fallos = 0

function levantar() {
  const desde = Date.now()
  hijo = fork(fileURLToPath(new URL('./yui.js', import.meta.url)), process.argv.slice(2))
  hijo.on('exit', (codigo, senal) => {
    if (parar) return process.exit(0)
    const vivio = Date.now() - desde
    fallos = vivio >= 60000 ? 0 : fallos + 1
    const espera = esperaReinicio(vivio, fallos)
    console.error(`⚠️ El bot se detuvo (${senal || `código ${codigo}`}) tras ${Math.round(vivio / 1000)} s. Reinicio en ${espera / 1000} s…`)
    setTimeout(levantar, espera)
  })
}

for (const senal of ['SIGINT', 'SIGTERM']) process.on(senal, () => {
  parar = true
  if (hijo && hijo.exitCode === null) { hijo.kill(senal); setTimeout(() => process.exit(0), 5000).unref() } else process.exit(0)
})

levantar()

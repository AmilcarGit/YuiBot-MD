// Código Oficial de YuiBot-MD.by AmilcarGit
import path from 'path'
import ajustes from '../../ajustes.js'
import { caja, firma } from '../../estilo/index.js'
import { habilidades } from '../../nucleo/cargador.js'
import { todosUsuarios } from '../../nucleo/memoria.js'
import { listarSubbots, nombreDe } from '../../nucleo/subbots.js'
import { esChaty } from '../../nucleo/libreria.js'
import { bytes, duracion, informe, versionBot, versionPaquete } from '../../nucleo/sistema.js'

const barra = (parte, total, largo = 10) => {
  const f = total > 0 ? Math.min(largo, Math.round((parte / total) * largo)) : 0
  return `${'█'.repeat(f)}${'░'.repeat(largo - f)} ${total > 0 ? Math.round((parte / total) * 100) : 0}%`
}

export function textoInfo(i, extra) {
  const { host, mem, disco, cpu, proceso } = i
  const cpuTxt = `${cpu.nucleos} núcleo${cpu.nucleos > 1 ? 's' : ''}${cpu.limite ? ` (límite ${cpu.limite})` : ''} · carga ${cpu.carga.toFixed(2)}`
  return caja('Información del bot', [
    `🤖 ${extra.nombre} v${extra.version || '?'}${host.commit ? ` · commit ${host.commit}` : ''}${host.rama ? ` (${host.rama})` : ''}`,
    `⏱️ Activo: ${duracion(i.activoBot)}`,
    `📶 WhatsApp: ${i.red == null ? 'sin respuesta' : `${i.red} ms`} · Respuesta: ${extra.ms} ms`,
    '',
    `☁️ Alojado en: ${host.plataforma}`,
    ...host.detalle.map(d => `   ${d}`),
    `🖥️ ${i.so} (${i.arq})`,
    `🧠 CPU: ${cpuTxt}`,
    `💾 RAM ${mem.origen}: ${bytes(mem.usada)} / ${bytes(mem.total)}`,
    `   ${barra(mem.usada, mem.total)}`,
    `📦 Proceso: ${bytes(proceso.rss)} (heap ${bytes(proceso.heapUsed)})`,
    disco ? `🗄️ Disco: ${bytes(disco.total - disco.libre)} / ${bytes(disco.total)}` : null,
    disco ? `   ${barra(disco.total - disco.libre, disco.total)}` : null,
    '',
    `🟢 Node ${i.node} · ffmpeg ${i.ffmpeg || 'no instalado'}`,
    `🔌 Conexión: ${extra.conexion}`,
    `📚 ${extra.comandos} comandos · ${extra.usuarios} usuarios · ${extra.subbots} sub-bots`,
    `🔑 Prefijos: ${extra.prefijos}`,
    `🕐 Servidor activo desde hace ${duracion(i.activoEquipo)}`
  ], { emoji: '📡' }) + `\n${firma()}`
}

export default {
  nombre: 'infobot',
  alias: ['botinfo', 'estado', 'status', 'servidor', 'host'],
  categoria: 'general',
  ayuda: 'Datos reales y en vivo del bot: dónde está alojado, RAM, CPU, disco, latencia y tiempo activo',
  async ejecutar(sock, m, ctx) {
    const marca = Number(m.messageTimestamp?.toNumber?.() ?? m.messageTimestamp)
    const ms = Number.isFinite(marca) ? Math.max(0, Date.now() - marca * 1000) : 0
    const i = await informe(path.resolve(path.dirname(ajustes.sesionPrincipal)))
    const lib = esChaty() ? 'chaty-bails' : 'yui-bails'
    await ctx.responder(textoInfo(i, {
      nombre: nombreDe(sock), version: versionBot(), ms,
      conexion: `${lib} ${versionPaquete(lib) || ''}`.trim(),
      comandos: new Set([...habilidades.values()]).size, usuarios: Object.keys(todosUsuarios()).length,
      subbots: listarSubbots().length, prefijos: ctx.prefijo
    }))
  }
}

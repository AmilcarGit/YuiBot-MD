// Página mínima con el código de vinculación vigente: se abre en el mismo teléfono y se copia al instante.
import http from 'node:http'
import { estado } from './vincular.js'

const VIDA_S = 150 // un código dura unos 2-3 minutos

export function renderizar(e, ahora = Date.now()) {
  const resta = e.pedidoEn ? Math.max(0, VIDA_S - Math.floor((ahora - e.pedidoEn) / 1000)) : 0
  const cuerpo = e.vinculado ? '<h1>✅ Vinculado</h1><p>Ya puedes cerrar esta página.</p>'
    : e.codigo && resta > 0 ? `<p>Escribe este código en WhatsApp:</p><h1>${e.codigo.slice(0, 4)}-${e.codigo.slice(4)}</h1><p>Vence en ${resta} s</p>`
    : '<p>Pidiendo un código nuevo…</p>'
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="3"><title>YuiLlamadas</title><style>body{font-family:system-ui;background:#0b141a;color:#e9edef;text-align:center;padding:3rem 1rem}h1{font-size:3rem;letter-spacing:.2em}</style></head><body>${cuerpo}</body></html>`
}

export function abrirPagina({ puerto, token }) {
  http.createServer((req, res) => {
    const url = new URL(req.url, 'http://x')
    if (token && url.searchParams.get('t') !== token) { res.writeHead(404); return res.end() }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' })
    res.end(renderizar(estado))
  }).listen(puerto, () => console.log(`Página del código en el puerto ${puerto}`))
}

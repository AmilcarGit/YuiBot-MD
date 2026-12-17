// Código Oficial de YuiBot-MD.by AmilcarGit
// Cuántas veces se usó cada comando y cuántas falló: sirve para ver qué se rompe.

export function anotar(global, comando, bien, ahora = Date.now()) {
  const e = ((global.stats ??= {})[comando] ??= { total: 0, fallos: 0, ultimo: 0 })
  e.total++
  if (!bien) e.fallos++
  e.ultimo = ahora
}

/** Los más usados y los que más fallan (solo los que fallaron alguna vez). */
export function resumen(global, tamano = 8) {
  const lista = Object.entries(global.stats || {}).map(([nombre, e]) => ({ nombre, ...e }))
  return {
    usados: [...lista].sort((a, b) => b.total - a.total).slice(0, tamano),
    fallan: lista.filter(e => e.fallos).sort((a, b) => b.fallos / b.total - a.fallos / a.total || b.fallos - a.fallos).slice(0, tamano),
    total: lista.reduce((n, e) => n + e.total, 0)
  }
}

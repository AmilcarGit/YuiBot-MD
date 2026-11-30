// Código Oficial de YuiBot-MD.by AmilcarGit
// Lee y repite la animación de un WebP sin decodificarlo (ffmpeg no sabe leer WebP animados): solo se manejan los trozos del contenedor.

function trozos(webp) {
  if (webp.length < 12 || webp.toString('ascii', 0, 4) !== 'RIFF' || webp.toString('ascii', 8, 12) !== 'WEBP') throw new Error('No es un WebP')
  const lista = []
  let pos = 12
  while (pos + 8 <= webp.length) {
    const tipo = webp.toString('ascii', pos, pos + 4); const largo = webp.readUInt32LE(pos + 4)
    lista.push({ tipo, datos: webp.subarray(pos + 8, Math.min(webp.length, pos + 8 + largo)) })
    pos += 8 + largo + (largo % 2)
  }
  return lista
}

/** { animado, ms (duración de una vuelta), cuadros } de un WebP. */
export function infoAnimacion(webp) {
  const t = trozos(webp)
  const cuadros = t.filter(x => x.tipo === 'ANMF')
  if (!cuadros.length) return { animado: false, ms: 0, cuadros: 1 }
  const ms = cuadros.reduce((suma, c) => suma + Math.max(c.datos.readUIntLE(12, 3), 1), 0)
  return { animado: true, ms, cuadros: cuadros.length }
}

const trozo = (tipo, datos) => {
  const cab = Buffer.alloc(8); cab.write(tipo, 0, 'ascii'); cab.writeUInt32LE(datos.length, 4)
  return Buffer.concat([cab, datos, datos.length % 2 ? Buffer.alloc(1) : Buffer.alloc(0)])
}

/** Repite la animación `veces` veces (los mismos cuadros una detrás de otra). Con 1 devuelve el mismo WebP. */
export function repetirAnimacion(webp, veces) {
  if (veces <= 1) return webp
  const t = trozos(webp)
  const cuadros = t.filter(x => x.tipo === 'ANMF')
  if (!cuadros.length) throw new Error('Ese WebP no es animado')
  const resto = t.filter(x => x.tipo !== 'ANMF' && x.tipo !== 'EXIF')
  const partes = resto.map(x => trozo(x.tipo, x.datos))
  for (let i = 0; i < veces; i++) for (const c of cuadros) partes.push(trozo('ANMF', c.datos))
  const cuerpo = Buffer.concat([Buffer.from('WEBP'), ...partes])
  const cab = Buffer.alloc(8); cab.write('RIFF', 0, 'ascii'); cab.writeUInt32LE(cuerpo.length, 4)
  return Buffer.concat([cab, cuerpo])
}

/**
 * Marca cada cuadro como "sin mezcla": cada cuadro reemplaza al anterior en vez de dibujarse encima.
 * Solo es correcto si los cuadros ocupan todo el lienzo (como los que saca ffmpeg); evita estelas con fondos transparentes.
 */
export function sinMezcla(webp) {
  const copia = Buffer.from(webp)
  let pos = 12
  while (pos + 8 <= copia.length) {
    const tipo = copia.toString('ascii', 0 + pos, pos + 4); const largo = copia.readUInt32LE(pos + 4)
    if (tipo === 'ANMF') copia[pos + 8 + 15] |= 0x02
    pos += 8 + largo + (largo % 2)
  }
  return copia
}

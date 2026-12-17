// Código Oficial de YuiBot-MD.by AmilcarGit
import interruptor from '../../nucleo/interruptor.js'

// Contenido +18: apagado por defecto; solo un admin del grupo (o el dueño) lo enciende.
export default { ...interruptor('nsfw', 'nsfw', 'Activa o apaga el contenido +18 del grupo: .nsfw on/off', ['adultos', 'plus18']), nsfw: false }

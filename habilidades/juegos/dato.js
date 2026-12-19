// Código Oficial de YuiBot-MD.by AmilcarGit
import { caja } from '../../estilo/index.js'
import { aleatorio } from '../../nucleo/utiles.js'

export const DATOS = [
  'Los pulpos tienen tres corazones y sangre azul.',
  'Un día en Venus dura más que un año en Venus: gira sobre sí misma en unos 243 días terrestres y da la vuelta al Sol en unos 225.',
  'Botánicamente, el plátano es una baya y la fresa no.',
  'Los tiburones existen desde antes que los árboles: llevan más de 400 millones de años en el mar.',
  'La Torre Eiffel puede crecer unos 15 cm en verano porque el calor dilata el hierro.',
  'Los wombats hacen sus heces en forma de cubos.',
  'Las nutrias de mar se toman de las manos mientras duermen para no alejarse unas de otras.',
  'Los koalas tienen huellas dactilares casi idénticas a las humanas.',
  'La Gran Muralla china no se ve a simple vista desde el espacio.',
  'Los flamencos nacen con plumas grises; el rosado viene de lo que comen.',
  'El Sol contiene cerca del 99,86 % de toda la masa del sistema solar.',
  'En los caballitos de mar, el macho es quien lleva a las crías hasta que nacen.',
  'Un rayo calienta el aire a unos 30 000 °C, varias veces más que la superficie del Sol.',
  'Las mariposas perciben el sabor con las patas.',
  'La miel bien guardada no se echa a perder: se han encontrado tarros comestibles de hace miles de años.',
  'Los cuyes y los conejos no pueden vomitar.',
  'Los delfines se llaman entre sí con silbidos propios, como si fueran nombres.'
]

export default {
  nombre: 'dato',
  alias: ['facto', 'curiosidad'],
  categoria: 'juegos',
  ayuda: 'Te cuenta una curiosidad al azar',
  async ejecutar(sock, m, ctx) {
    await ctx.responder(caja('Sabías que…', [`💡 ${DATOS[aleatorio(0, DATOS.length - 1)]}`]))
  }
}

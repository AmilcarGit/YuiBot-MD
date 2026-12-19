// Código Oficial de YuiBot-MD.by AmilcarGit
import { verDex } from './pokemon.js'

export default {
  nombre: 'pokedex',
  categoria: 'juegos',
  ayuda: 'Mira los Pokémon que has atrapado',
  registro: true,
  ejecutar: (sock, m, ctx) => verDex(ctx)
}

// Código Oficial de YuiBot-MD.by AmilcarGit
import { caja } from '../../estilo/index.js'
import { aleatorio } from '../../nucleo/utiles.js'

export const CHISTES = [
  ['¿Qué le dice un techo a otro?', 'Techo de menos.'],
  ['¿Cuál es el colmo de un jardinero?', 'Que lo dejen plantado.'],
  ['¿Qué hace una abeja en el gimnasio?', '¡Zum-ba!'],
  ['¿Por qué estaba triste el libro de matemáticas?', 'Porque tenía muchos problemas.'],
  ['¿Cuál es el colmo de un electricista?', 'Que su mujer se llame Luz y sus hijos le sigan la corriente.'],
  ['¿Qué le dice una iguana a su hermana gemela?', 'Somos iguanitas.'],
  ['¿Cómo se despiden los químicos?', 'Ácido un placer.'],
  ['¿Qué hace un pez en el agua?', 'Nada.'],
  ['¿Por qué los pájaros vuelan al sur en invierno?', 'Porque caminando tardarían demasiado.'],
  ['¿Qué le dice un semáforo a otro?', 'No me mires, que me pongo rojo.'],
  ['¿Cómo se llama el campeón de buceo japonés?', 'Tokofondo. ¿Y el subcampeón? Kasitoko.'],
  ['¿Qué le dice el número 1 al número 10?', 'Para ser como yo, tienes que ser sincero.'],
  ['¿Qué le dijo un cero a otro cero?', 'No valemos nada, pero juntos hacemos un millón con un uno.'],
  ['¿Por qué el esqueleto no fue a la fiesta?', 'Porque no tenía a nadie con quien ir… ni cuerpo para ir.'],
  ['¿Qué le dice una impresora a otra?', '¿Esa hoja es tuya o es una impresión mía?'],
  ['¿Qué hace una computadora cuando tiene frío?', 'Abre Windows.'],
  ['¿Por qué el programador se fue a vivir al bosque?', 'Porque allí había muchas ramas y ninguna tenía conflictos.'],
  ['¿Cómo se llama el hermano vegetariano de Bruce Lee?', 'Broco Lee.'],
  ['¿Qué le dice un gusano a otro?', 'Voy a dar una vuelta a la manzana.'],
  ['Doctor, doctor, me siento invisible.', '¿Quién dijo eso? Ah, pase, pase.']
]

export default {
  nombre: 'chiste',
  alias: ['joke', 'chistes'],
  categoria: 'juegos',
  ayuda: 'Cuenta un chiste al azar',
  async ejecutar(sock, m, ctx) {
    const [pregunta, remate] = CHISTES[aleatorio(0, CHISTES.length - 1)]
    await ctx.responder(caja('Chiste', [`😄 ${pregunta}`, `👉 ${remate}`]))
  }
}

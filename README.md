# YuiLlamadas

Servicio **aparte** de YuiBot-MD que solo hace llamadas. Escribes `.play <canción>` al número de este bot y él **te llama** y reproduce la música en la llamada.

- Usa [`@innovatorssoft/baileys`](https://github.com/innovatorssoft/Baileys) (MIT), que trae llamadas de voz.
- Solo llama a quien se lo pide desde su chat (nunca a un número escrito en el texto), de una en una, con pausa de 1 minuto y máximo 5 por hora.
- Usa **otro número** distinto al del bot principal: las llamadas automáticas con librerías no oficiales pueden costar un baneo.

## Instalar (Railway, servicio nuevo desde esta rama `yuillamadas`)
1. Servicio nuevo apuntando a la rama `yuillamadas` (usa el `Dockerfile`, que instala ffmpeg).
2. Variables: `LLAMADAS_NUMERO` (con código de país, sin +). Opcional: `LLAMADAS_PERMITIDOS`, `ZORVYN_URL`, `AUTH_DIR`.
3. Un volumen montado en la carpeta de `AUTH_DIR` para no vincular de nuevo en cada deploy.
4. Mira los logs: sale un **código de vinculación**; en el WhatsApp de ese número: Dispositivos vinculados → Vincular con el número de teléfono.

## Comandos
`.play <canción>` · `.colgar` · `.ayuda`

Si alguien llama al bot, se le rechaza y se le explica cómo pedir la música.

## Lo que no hace
Unirse a llamadas de grupo ni a enlaces de llamada: la librería no lo expone.

Probar sin conexión: `npm test`.

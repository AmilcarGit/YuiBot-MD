<div align="center">

# 🌸 YuiBot-MD

### La asistente anime de WhatsApp: juegos, stickers, descargas, IA que ejecuta comandos y sub-bots

[![Node](https://img.shields.io/badge/Node-%E2%89%A520-7c3aed?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org)
[![Yui-Bails](https://img.shields.io/badge/Yui--Bails-fork%20de%20Baileys-ec4899?style=for-the-badge)](https://github.com/AmilcarGit/Yui-Bails)
[![Chaty](https://img.shields.io/badge/Chaty-compatible-2563eb?style=for-the-badge)](#-modo-chaty)
[![Licencia](https://img.shields.io/badge/licencia-MIT-22c55e?style=for-the-badge)](LICENSE)

**+90 comandos · hecho en español · modular · se instala en 5 minutos**

[Empezar](#-empezar-en-5-minutos) · [Qué hace Yui](#-qué-hace-yui) · [Comandos](#-todos-los-comandos) · [Configuración](#%EF%B8%8F-configuración) · [Crear tu comando](#-crea-tu-propio-comando-en-2-minutos) · [Problemas](#-problemas-comunes)

</div>

---

## 💡 ¿Qué es esto?

**YuiBot-MD** es un bot de WhatsApp con personalidad: *Yui*, una chica de anime que habla con frases variadas, cambia de estilo según la fecha (¡en diciembre se viste de Navidad! 🎄) y **entiende lo que le pides con palabras normales**.

No es una plantilla vacía: ya trae economía con ranking global, stickers animados con música, descargas de redes sociales, IA con memoria, juegos, moderación de grupos y **sub-bots** para que tus amigos tengan su propia Yui.

> **Hecho por [AmilcarGit](https://github.com/AmilcarGit)** con [Yui-Bails](https://github.com/AmilcarGit/Yui-Bails), un fork de Baileys.

---

## ✨ Qué hace Yui

| | |
|---|---|
| 🧠 **IA que ejecuta comandos** | Escríbele *"ponme el clima de Lima"* o *"descarga este tiktok"* y Yui lanza el comando por ti, con tus mismos permisos. |
| 🎀 **Stickers de otro nivel** | `.s` crea stickers (imagen, GIF o video). `.saudio` hace stickers con onda de sonido. `.audio` le pone **música o tu propio audio** a un sticker, que además "late" al ritmo. |
| 📥 **Descargas** | TikTok (con fotos y HD), Instagram, Facebook, Twitter/X, Threads, Spotify, SoundCloud, YouTube (audio y video), Pinterest, MediaFire y APKs. |
| 🎮 **Economía y juegos** | Registro, monedas, XP, racha diaria, trabajos, tienda, gacha de personajes, ruleta, piedra-papel-tijera y más. Ranking **global** compartido entre bots. |
| 🤖 **Sub-bots** | Cualquier usuario se convierte en su propio bot con `.serbot` (código de vinculación, sin QR). Cada uno con su nombre y prefijo. |
| 🛡️ **Grupos** | Antienlaces, antifalsos, bienvenida, `.todos`, `.hidetag`, `.kick`, `.promote`, modo admin y sorteos. |
| 🌐 **Yui en la web** | Con `.web` recibes un código y juegas con el **mismo progreso** desde [la página oficial](https://yuibot-datos.vercel.app/yui). |
| 💬 **Funciona también en Chaty** | Con un solo cambio de variable el bot se conecta a la app Chaty. |
| 🔥 **Recarga en caliente** | Edita un comando y el bot lo recarga solo, sin reiniciar. |

---

## 🚀 Empezar en 5 minutos

Necesitas **Node 20 o superior** y un número de WhatsApp para el bot.

### 📱 Opción A · Termux (Android)

```bash
pkg update && pkg install nodejs git ffmpeg -y
git clone https://github.com/AmilcarGit/YuiBot-MD
cd YuiBot-MD
npm install
cp .env.example .env
bash iniciar.sh
```

Al primer arranque escribe el número del bot **con código de país** (ej. `51999999999`). Te mostrará un código: en el teléfono del bot ve a **WhatsApp → Dispositivos vinculados → Vincular con número de teléfono** y escríbelo. ¡Listo!

<details>
<summary><b>🎬 Descargas de video más fiables (yt-dlp)</b></summary>

`.ytmp4` usa **yt-dlp** si está instalado en la misma máquina (es lo más estable):

```bash
pkg install python ffmpeg
pip install -U yt-dlp
```

Sin yt-dlp el bot usa APIs externas que fallan a ratos. Los videos de más de 60 MB se rechazan.
</details>

### ☁️ Opción B · Railway (24/7)

1. Sube el repositorio y crea un servicio desde GitHub (el `Dockerfile` ya instala ffmpeg).
2. Define las variables de `.env.example`. **`NUMERO_BOT` es obligatorio.**
3. Añade **un volumen** (por ejemplo en `/vol`) y apunta a él:
   ```env
   ALMA_DIR=/vol/alma
   DATA_DIR=/vol/data
   ```
   Así la sesión y los datos sobreviven a cada despliegue.
4. En los logs aparecerá `Código de vinculación (tu número): XXXXXXXX`. Escríbelo en WhatsApp como en Termux.

### 🐳 Opción C · Docker

```bash
docker build -t yuibot-md .
docker run -d --name yui --env-file .env -v yui-alma:/app/alma -v yui-data:/app/data yuibot-md
```

---

## 🧭 Cómo funciona por dentro

```mermaid
flowchart LR
    W[📱 WhatsApp / Chaty] -->|mensaje| E[enlace.js<br/>conexión + reconexión]
    E --> C{cerebro.js}
    C -->|empieza con prefijo| H[habilidades/<br/>un archivo = un comando]
    C -->|texto libre en privado| IA[charla.js<br/>IA con memoria]
    IA -.->|"[[cmd: clima Lima]]"| H
    H --> R[responder / enviar]
    R --> Q[cola.js<br/>anti-spam]
    Q --> W
    C --> M[(memoria.js<br/>usuarios y chats)]
    M -->|cada 2 min| D[☁️ Yui-Datos<br/>ranking global + web]
```

- **`cerebro.js`** recibe cada mensaje, ignora duplicados, decide qué bot responde (en grupos con varios bots solo contesta uno) y comprueba permisos.
- **`habilidades/`** contiene un archivo por comando; se cargan solos.
- **`cola.js`** espacia los envíos para no parecer spam ante WhatsApp.
- **`enlace.js`** mantiene la conexión viva: reconecta con espera creciente y detecta conexiones "zombi" con un latido cada 5 minutos (`💓 YuiBot-MD activo…` en los logs).

```
YuiBot-MD/
├── yui.js            arranque
├── ajustes.js        configuración (lee el .env)
├── nucleo/           conexión, cerebro, cola, memoria, IA, stickers, sub-bots…
├── habilidades/      comandos, agrupados por categoría
├── estilo/           temas (letras, emojis, festividades) y voz (frases de Yui)
├── libs/chaty-bails/ librería para el modo Chaty
├── alma/             sesión de WhatsApp (no se sube al repo)
└── data/             datos locales (no se sube al repo)
```

---

## 🧠 La IA de Yui

Hay dos formas de hablar con ella:

1. **Con comando:** `.ia ¿por qué el cielo es azul?` (o responde a un mensaje con `.ia`). Funciona en grupos.
2. **Sin comando, por privado:** solo escríbele. La primera vez te muestra las reglas y debes aceptarlas (`.iaacepto`). Si no quieres IA: `.iaoff`. Para borrar su memoria de la charla: `.iaborrar`.

### 🪄 Ejecutar comandos con palabras

Yui decide cuándo lo que pides equivale a un comando y lo lanza por ti:

| Tú escribes | Yui hace |
|---|---|
| *"dime el clima de Lima"* | `.clima Lima` |
| *"traduce hola amigos al inglés"* | `.traducir en hola amigos` |
| *"busca la canción dtmf"* | `.play dtmf` |

**Seguridad:** solo puede lanzar comandos inofensivos (clima, traducción, descargas, stickers, juegos…). **Nunca** los de dueño, admin de grupo, regalar monedas, tienda o sub-bots. Corre con **tus** permisos y respeta tus límites. La lista está en [`nucleo/acciones.js`](nucleo/acciones.js).

**Límites:** mensajes de hasta 600 letras, 1 cada 6 s y 60 al día por persona. La IA usa varios servicios con respaldo automático (Pollinations → Meta AI → Delirius).

---

## 🎀 Stickers con sonido y música

| Comando | Qué hace |
|---|---|
| `.s` | Sticker desde imagen, GIF o video. `.s recorte` llena el cuadro; `.s Nombre \| Autor` pone tu firma. |
| `.saudio` | Responde a un video (usa su audio) o a una nota de voz (onda animada). |
| `.audio` | **Responde a un sticker** y elige: música de Yui (`lofi`, `kawaii`, `retro`, `epico`, `fiesta`, `misterio`) o **tu propio audio**. El sticker rebota al ritmo. Requiere estar registrado. |
| `.brat` · `.attp` | Stickers de texto. |
| `.stickerly` | Descarga paquetes completos. |
| `.toimg` | Sticker → imagen. |

> 🎵 La música de `.audio` **no es un archivo**: Yui la compone al momento con un sintetizador propio (`nucleo/musica.js`), así que no hay derechos ni descargas.
> Cada persona tiene su propia espera: varios usuarios pueden usar `.audio` a la vez sin mezclarse.

Todo esto necesita **ffmpeg** (Termux: `pkg install ffmpeg`; el Dockerfile ya lo trae).

---

## 📚 Todos los comandos

Prefijos por defecto: `.` `,` `!` `#` `/` (se cambian con `PREFIJOS`). Escribe **`.menu`** y elige en el desplegable.

<details>
<summary><b>📥 Descargas</b></summary>

| Comando | Para qué |
|---|---|
| `.play` | Busca una canción y manda el audio |
| `.yts` | Busca videos en YouTube |
| `.ytmp3` · `.ytmp4` | Audio / video de un enlace de YouTube |
| `.tiktok` · `.instagram` · `.facebook` · `.twitter` · `.threads` | Videos y fotos de redes |
| `.spotify` · `.soundcloud` | Música |
| `.pin` · `.pinvid` | Imágenes y videos de Pinterest |
| `.mediafire` · `.apk` | Archivos y apps |
</details>

<details>
<summary><b>🛠️ Herramientas</b></summary>

| Comando | Para qué |
|---|---|
| `.ia` | Charla con la IA de Yui |
| `.clima` · `.hora` | Clima y hora de cualquier ciudad |
| `.calc` | Calculadora (`20% de 150`, `raiz(81)`) |
| `.cambio` | Conversor de divisas |
| `.traducir` | Traduce (con botones de idioma) |
| `.wiki` · `.noticias` · `.letra` | Información |
| `.tts` | Texto a voz |
| `.qr` · `.acortar` · `.ssweb` | Utilidades web |
| `.anime` | Ficha de un anime |
| `.reaccion` | GIFs de anime: `.abrazo @amigo`, `.beso`, `.bailar`… |
</details>

<details>
<summary><b>🎀 Stickers</b></summary>

`.s` · `.saudio` · `.audio` · `.brat` · `.attp` · `.stickerly` · `.toimg` — ver [arriba](#-stickers-con-sonido-y-música).
</details>

<details>
<summary><b>🎮 Juegos y economía</b></summary>

| Comando | Para qué |
|---|---|
| `.registrar` | Crea tu perfil y recibe monedas de bienvenida |
| `.perfil` · `.inventario` | Tu progreso y objetos |
| `.daily` | Recompensa diaria con racha |
| `.trabajar` | Elige un trabajo y cobra |
| `.tienda` | Mejoras permanentes |
| `.gacha` | Invoca personajes |
| `.dar` | Regala monedas |
| `.top [xp\|monedas\|semana\|trabajos]` | Ranking global |
| `.ruleta` · `.ppt` · `.adivina` · `.dado` · `.moneda` | Juegos rápidos |
| `.ship` · `.verdadoreto` | Para el grupo |
| `.web` | Código para jugar desde la página |
</details>

<details>
<summary><b>🛡️ Grupos</b></summary>

`.antienlaces` · `.antifalsos` · `.bienvenida` · `.modoadmin` · `.todos` · `.hidetag` · `.kick` · `.promote` · `.demote` · `.sorteo`
</details>

<details>
<summary><b>🤖 Sub-bots</b></summary>

| Comando | Para qué |
|---|---|
| `.serbot` | Conviértete en sub-bot con un código |
| `.mibot` | Estado de tu sub-bot |
| `.nombrebot` · `.prefijo` | Personalízalo |
| `.cupos` | Lugares libres (por defecto 5) |
| `.detenerbot` | Apágalo y borra su sesión |
</details>

<details>
<summary><b>👑 Solo dueño</b></summary>

`.datos` (estado de Yui-Datos; `.datos ahora` sincroniza) · `.subbots` · `.quitarbot número` · `.tema` · `.reiniciar` · `.dueno`
</details>

---

## ⚙️ Configuración

Todo se controla con el archivo `.env` (copia `.env.example`). Solo `NUMERO_BOT` es obligatorio la primera vez.

| Variable | Por defecto | Qué hace |
|---|---|---|
| `NUMERO_BOT` | — | Número del bot con código de país (para el código de vinculación) |
| `DUENO` | `51910227479` | Números dueños, separados por coma |
| `PREFIJOS` | `.,!,#,/` | Prefijos de comando |
| `LOGIN` | `codigo` | `codigo` o `qr` |
| `MAX_SUBBOTS` | `5` | Cupos de sub-bots (`0` = sin sub-bots) |
| `TEMA` | `auto` | `auto` (por fechas), `normal`, `navidad`… |
| `BOTONES` | activo | `off` deja solo texto |
| `BOTONES_FORMATO` | `buttons` | `interactive` para botones nativos |
| `FALSOS` | — | Prefijos de países a bloquear (antifalsos) |
| `MEMORIA_MOTOR` | `json` | Motor de datos |
| `ALMA_DIR` / `DATA_DIR` | `alma` / `data` | Carpetas de sesión y datos (úsalas con volumen) |
| `DATOS_URL` | oficial | URL de Yui-Datos, o `off` para desactivarla |
| `BORRAR_SUBBOTS` | — | `1` borra **todas** las sesiones de sub-bots al arrancar. Úsalo una vez y ponlo en `0`. |

<details>
<summary><b>Variables avanzadas (APIs propias)</b></summary>

`YUIAPI_URL` · `YUIAPI_KEY` · `NEXORA_URL` · `NEXORA_KEY` · `YOSOYO_URL` · `YOSOYO_KEY` · `DELIRIUS_URL` · `MENU_MEDIA` · `STICKERS_SIMULTANEOS` · `COMUNIDAD_STICKERS`
</details>

---

## 🌐 Yui-Datos: ranking global y web

El bot viene conectado a la base oficial ([YuiBot-datos](https://github.com/AmilcarGit/YuiBot-datos)):

- Se registra solo la primera vez y guarda credenciales en `data/datos.json` (no hay claves que poner).
- Cada 2 minutos envía el progreso de los jugadores registrados (monedas, XP, racha, inventario…). Los números se **anonimizan** en el servidor y no se envía el nombre.
- Alimenta el ranking y el panel web; `.top` y `.perfil` muestran datos globales.
- Si la API falla, el bot sigue con sus datos locales y reintenta sin duplicar nada.

Para tener tu propia base: `DATOS_URL=https://tu-proyecto.vercel.app`. Para apagarla: `DATOS_URL=off`.

---

## 🎨 Estilo y personalidad

Todo lo que dice Yui sale de dos archivos que puedes editar sin tocar la lógica:

- **`estilo/temas.js`** → letras (`script`, `negrita`, `mini`), emojis, marcos y festividades. Incluye `normal` y `navidad` (automática del 1 de diciembre al 6 de enero).
- **`estilo/voz.js`** → todas las frases, con varias variantes para que no se repitan.

Cambia de estilo con `TEMA` o, siendo dueño, con `.tema navidad`. Para crear otra festividad copia el bloque `navidad` y cambia clave, fechas y emojis.

---

## 🧩 Crea tu propio comando en 2 minutos

Crea `habilidades/herramientas/saludo.js`:

```js
export default {
  nombre: 'saludo',
  alias: ['hola'],
  categoria: 'herramientas',
  ayuda: 'Saluda a Yui: .saludo',
  async ejecutar(sock, m, ctx) {
    await ctx.responder(`¡Hola, ${ctx.usuario.nombre || 'viajero'}! 🌸`)
  }
}
```

Guarda el archivo y **ya funciona**, sin reiniciar. Opciones extra: `soloDueno`, `soloGrupo`, `soloPrivado`, `soloAdmin`, `soloPrincipal` (no en sub-bots) y `registro` (exige perfil).

`ctx` te da `responder()`, `enviar()`, `botones()`, `args`, `usuario`, `chat`, `esDueno`, `esAdmin`, `grupo` y más. Si añades un comando, agrégale un icono en `ICONOS` de `habilidades/general/menu.js` (las pruebas lo exigen) y, si es inofensivo, puedes permitir que la IA lo ejecute en `nucleo/acciones.js`.

---

## 💬 Modo Chaty

YuiBot-MD también funciona en **[Chaty](https://chaty-weld.vercel.app)** con [chaty-bails](https://github.com/LyonOFC/chaty-baileys) (incluida en `libs/chaty-bails`).

```env
PLATAFORMA=chaty
NUMERO_BOT=50499999999        # tu número de Chaty
CHATY_CODIGO=MICODIGO         # opcional (por defecto CHATBOTS)
```

1. Inicia el bot: muestra el código (por defecto **CHAT-BOTS**) y Chaty te manda un aviso en su chat oficial.
2. Escribe el código en ese chat para aprobar la vinculación.

Chaty solo admite **texto, fotos y stickers**, así que el bot se adapta solo:
- fotos y stickers se comprimen (límite ~128 KB; un sticker animado muy pesado se avisa);
- los textos largos (como el menú) se parten en varios mensajes;
- los botones pasan a texto con atajos;
- video, audio y archivos se cambian por un aviso.

> 💡 PLATAFORMA cambia **todo el proceso**: usa un servicio aparte para Chaty y otro para WhatsApp.

---

## 🧯 Problemas comunes

<details>
<summary><b>El bot dejó de responder pero sigue "encendido"</b></summary>

Probablemente una conexión "zombi". Mira los logs: el latido `💓 … N mensajes recibidos` debería crecer. Si queda fijo, o no hay latidos, reinicia el servicio. Si sigue igual, cierra el dispositivo vinculado en el teléfono del bot: Yui borra la sesión sola y genera un código nuevo.
</details>

<details>
<summary><b>Me pide el código otra vez al reiniciar</b></summary>

La sesión no se guardó. En Railway/Docker usa un **volumen** y apunta `ALMA_DIR` y `DATA_DIR` a él.
</details>

<details>
<summary><b>Los stickers no se crean</b></summary>

Falta **ffmpeg** (`pkg install ffmpeg` en Termux).
</details>

<details>
<summary><b>La IA responde raro o dice que es "Meta AI"</b></summary>

El servicio principal se pausó (error 402) y entró el respaldo. Pasa solo a los 30 minutos.
</details>

<details>
<summary><b>Un sub-bot desapareció</b></summary>

Si lo desvincularon desde el teléfono (error 401), su sesión se borra. Que vuelva a usar `.serbot`.
</details>

---

## 🧪 Pruebas

```bash
npm test
```

Más de 190 pruebas cubren stickers, IA, Chaty, descargas, menú y economía.

---

<div align="center">

**Hecho con 💜 por [AmilcarGit](https://github.com/AmilcarGit)** · Licencia MIT

*Si Yui te sirvió, deja una ⭐ en el repositorio.*

</div>

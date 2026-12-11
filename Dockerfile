FROM node:20-slim
# ffmpeg: necesario para crear stickers (.s y .saudio); fonts-dejavu-core: letra para el texto sobre el sticker
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg fonts-dejavu-core curl ca-certificates && rm -rf /var/lib/apt/lists/*
# yt-dlp (binario autónomo): respaldo local para bajar audio y video de YouTube cuando las APIs externas fallan
RUN (curl -fsSL https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux -o /usr/local/bin/yt-dlp && chmod +x /usr/local/bin/yt-dlp && yt-dlp --version) || echo 'yt-dlp no se pudo instalar (el bot sigue funcionando sin él)'
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev
COPY . .
CMD ["node", "yui.js"]

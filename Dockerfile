FROM node:20-slim
# ffmpeg: la librería de llamadas lo usa para convertir el audio a PCM
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev
COPY . .
# El código de salida dice qué lo mató: 139 = fallo nativo (segfault), 137 = sin memoria o matado, 134 = abort.
CMD ["sh", "-c", "node src/index.js; c=$?; echo \"💥 El proceso terminó con código $c\"; exit $c"]

FROM node:20-bookworm-slim

# Conversion engines.
RUN apt-get update && apt-get install -y --no-install-recommends \
      ffmpeg imagemagick pandoc qpdf ghostscript tesseract-ocr \
      p7zip-full poppler-utils libreoffice-core libreoffice-writer \
      libreoffice-calc libreoffice-impress zip unzip tar gzip bzip2 ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm install --omit=dev

COPY . .

ENV PORT=80 HOST=0.0.0.0 NODE_ENV=production
EXPOSE 80
CMD ["node", "server.js"]

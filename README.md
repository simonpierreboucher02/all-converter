<div align="center">

# 🔄 All Converter App

### Convert anything, from anywhere.

A universal online file conversion platform — upload a file or paste a public URL and
convert, compress, extract, merge, split and transform documents, PDFs, images, video,
audio, spreadsheets, archives, ebooks and developer formats.

Live concept: **[www.all-converter.app](https://www.all-converter.app)**

<!-- Stack badges -->
![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A518-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ESM-F7DF1E?logo=javascript&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-CDN-06B6D4?logo=tailwindcss&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-ready-2496ED?logo=docker&logoColor=white)
![FFmpeg](https://img.shields.io/badge/FFmpeg-engine-007808?logo=ffmpeg&logoColor=white)

<!-- Project metric badges -->
![Lines of code](https://img.shields.io/badge/lines_of_code-~2.7k-blue)
![API endpoints](https://img.shields.io/badge/API_endpoints-20-success)
![Converter categories](https://img.shields.io/badge/converter_categories-9-orange)
![Conversion engines](https://img.shields.io/badge/engines-9-9cf)
![Dependencies](https://img.shields.io/badge/runtime_deps-4-brightgreen)
![Security](https://img.shields.io/badge/SSRF-protected-critical)

</div>

---

> **Author:** [Simon-Pierre Boucher](https://github.com/simonpierreboucher02) · spbou4@icloud.com

## 📊 At a glance

| Metric | Value |
|--------|-------|
| Source files | 21 JS modules (~2.7k LOC) |
| REST endpoints | 20 |
| Converter categories | 9 (image, video, audio, pdf, data, document, presentation, ebook, archive) + dev tools |
| External engines | 9 (FFmpeg, ImageMagick, LibreOffice, Pandoc, Ghostscript, qpdf, Poppler, Tesseract, 7-Zip) |
| Runtime dependencies | 4 (express, multer, js-yaml, fast-xml-parser) |

## 🏗️ Architecture

A single, self-contained Node.js service that bundles the web UI, REST API, an in-process job queue, and the conversion engine. It shells out to best-in-class system tools (FFmpeg, ImageMagick, LibreOffice, Pandoc, Ghostscript, qpdf, Poppler, Tesseract, 7-Zip) and uses pure-JS for data formats and developer utilities.

```
server.js                 Express app: SEO-rendered pages, static assets, API mount, cleanup
src/
  config.js               Env-driven configuration
  routes/
    api.js                REST API (files, url, convert, jobs, pdf, batch, download, dev)
    pages.js              Route table + SEO HTML rendering (home, tools, landing pages, docs)
  lib/
    storage.js            Temp file objects, expiring download tokens, auto-cleanup
    jobs.js               In-process concurrent job queue
    tools.js / which.js   System-tool discovery & execution
    capabilities.js       Per-category output/operation suggestions
  security/
    ssrf.js               SSRF guard: blocks localhost / private / link-local / metadata IPs
    import.js             Safe URL inspect + download (redirect, size, time limits)
  convert/                Per-category converters (image, video, audio, pdf, data,
                          document, presentation, ebook, archive, dev) + dispatcher
public/                   Frontend SPA (vanilla JS + Tailwind CDN), styles, favicon
```

## ✨ Features

- **Two inputs:** drag-and-drop upload *and* SSRF-protected URL import.
- **Images:** JPG/PNG/WebP/GIF/TIFF/BMP/AVIF/ICO + resize, quality, rotate, strip metadata, images→PDF, favicon.
- **Video/Audio:** MP4/MOV/MKV/WebM/GIF, extract audio, MP3/WAV/FLAC/AAC/OGG, trim, bitrate, resolution, normalize.
- **PDF toolkit:** to text/Word/HTML/Markdown/images, merge, split, compress, rotate, OCR, extract text.
- **Documents:** DOCX/PDF/ODT/TXT/HTML/MD/RTF/EPUB via Pandoc & LibreOffice.
- **Data:** CSV/TSV/JSON/XML/YAML/SQL (+ Excel via LibreOffice), delimiter detection.
- **Archives:** ZIP/7Z/TAR/GZ extract, repackage, convert to ZIP, list.
- **Ebooks:** EPUB/PDF/MOBI/AZW3 (Calibre when installed; Pandoc fallback).
- **Developer tools:** JSON/YAML/XML, Base64, URL encode, Markdown/HTML, SQL format, hash, UUID, validators.
- **API:** documented REST endpoints; **Batch** processing; job progress; expiring download links.
- **Security:** temp storage, auto-delete, private expiring downloads, SSRF protection, size/rate limits, no file-content logging, security headers, noindex on file routes.

## 🚀 Run locally

```bash
npm install
cp .env.example .env        # adjust PORT etc.
PORT=8080 npm start         # then open http://localhost:8080
```

Conversions require the system tools below to be installed (the app degrades gracefully and reports which engine is missing). Check engine availability at `GET /api/health`.

### Required engines (macOS / Homebrew)

```bash
brew install ffmpeg imagemagick pandoc qpdf ghostscript tesseract sevenzip poppler
brew install --cask libreoffice
brew install --cask calibre        # optional: ebooks
```

## ⚙️ Environment variables

See `.env.example`. Key options: `PORT`, `HOST`, `APP_URL`, `MAX_UPLOAD_SIZE_MB`, `MAX_URL_IMPORT_SIZE_MB`, `FILE_RETENTION_HOURS`, `URL_IMPORT_TIMEOUT_MS`, `URL_IMPORT_MAX_REDIRECTS`.

## 🐳 Docker

```bash
docker build -t all-converter .
docker run -p 80:80 --env-file .env all-converter
```

The image installs ffmpeg, imagemagick, pandoc, qpdf, ghostscript, tesseract, p7zip, poppler and libreoffice.

## ☁️ Deployment (single node + ngrok)

```bash
# on the host
PORT=80 npm start
# expose with a reserved domain
ngrok http --url=www.all-converter.app 80
```

See `deploy.sh` for the scripted deploy used for node `m4m64a`.

## 🧭 API surface

| Area | Routes |
|------|--------|
| System | `GET /api/health`, `GET /api/suggestions` |
| Files | `POST /api/files/upload`, `GET/DELETE /api/files/:id`, `GET /api/files/:id/preview` |
| URL import | `POST /api/url/inspect`, `POST /api/url/import` |
| Convert | `POST /api/convert`, `GET /api/jobs/:id` |
| PDF | `POST /api/pdf/{merge,split,compress,ocr,extract-text}` |
| Batch | `POST /api/batch`, `GET /api/batch/:id` |
| Download | `POST /api/download/:fileId/token`, `GET /api/download/:token` |
| Dev tools | `POST /api/dev/:tool` |

## 📝 Notes & limits

- The MVP uses an in-process queue and on-disk temp storage (no Postgres/Redis/S3 required). The structure maps cleanly onto BullMQ + S3 + Postgres for horizontal scale.
- URL import is intentionally restricted to public direct files and webpages. It does **not** bypass DRM, paywalls, or login-protected content.

## 👤 Author

**Simon-Pierre Boucher**
GitHub: [@simonpierreboucher02](https://github.com/simonpierreboucher02) · Email: spbou4@icloud.com

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import config from '../config.js';

const BRAND = 'All Converter App';

// Cache-busting version derived from the static asset mtimes, computed at start.
const PUBLIC_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'public');
const assetVersion = (file) => {
  try { return Math.floor(fs.statSync(path.join(PUBLIC_DIR, file)).mtimeMs).toString(36); }
  catch { return Date.now().toString(36); }
};
const CSS_V = assetVersion('styles.css');
const JS_V = assetVersion('app.js');

// Helper to define a conversion-tool landing page.
const tool = (title, description, preset) => ({ view: 'tool', title, description, preset });

export const PAGES = {
  '/': {
    view: 'home',
    title: `${BRAND} — Convert anything, from anywhere`,
    description: 'Convert, compress and transform documents, PDFs, images, video, audio, spreadsheets, archives and more. Upload a file or paste a URL.',
  },
  '/convert': { view: 'converter', title: `Convert Files Online | ${BRAND}`, description: 'Upload a file or paste a URL and convert it to any format in seconds.', preset: {} },
  '/url-to-file': { view: 'url', title: `URL to File Converter Online | ${BRAND}`, description: 'Paste a direct public URL and convert the remote file securely.', preset: { source: 'url' } },
  '/pdf-tools': { view: 'converter', title: `PDF Tools Online | ${BRAND}`, description: 'Merge, split, compress, rotate, OCR and convert PDF files.', preset: { category: 'pdf' } },
  '/image-converter': { view: 'converter', title: `Image Converter Online | ${BRAND}`, description: 'Convert and compress JPG, PNG, WebP, GIF, AVIF, HEIC, SVG and more.', preset: { category: 'image' } },
  '/video-converter': { view: 'converter', title: `Video Converter Online | ${BRAND}`, description: 'Convert and compress MP4, MOV, MKV, WebM and extract audio.', preset: { category: 'video' } },
  '/audio-converter': { view: 'converter', title: `Audio Converter Online | ${BRAND}`, description: 'Convert MP3, WAV, FLAC, AAC, OGG, M4A and more.', preset: { category: 'audio' } },
  '/document-converter': { view: 'converter', title: `Document Converter Online | ${BRAND}`, description: 'Convert DOCX, PDF, TXT, HTML, Markdown, RTF, ODT and EPUB.', preset: { category: 'document' } },
  '/data-converter': { view: 'converter', title: `Data Converter Online | ${BRAND}`, description: 'Convert CSV, JSON, XML, YAML, SQL and Excel.', preset: { category: 'data' } },
  '/developer-tools': { view: 'developer', title: `Developer Tools Online | ${BRAND}`, description: 'JSON formatter, Base64, YAML/JSON, hashing, UUID and more.' },
  '/batch-converter': { view: 'batch', title: `Batch File Converter | ${BRAND}`, description: 'Upload many files and convert them all at once.' },
  '/api': { view: 'api', title: `API Documentation | ${BRAND}`, description: 'Automate file conversion with the All Converter API.' },
  '/pricing': { view: 'pricing', title: `Pricing | ${BRAND}`, description: 'Free, Pro and Developer plans.' },
  '/dashboard': { view: 'dashboard', title: `Dashboard | ${BRAND}`, description: 'Your conversions.' },
  '/history': { view: 'dashboard', title: `History | ${BRAND}`, description: 'Recent conversions in this session.' },
  '/settings': { view: 'settings', title: `Settings | ${BRAND}`, description: 'Preferences.' },
  '/privacy': { view: 'static', title: `Privacy Policy | ${BRAND}`, description: 'How files are handled.', body: 'privacy' },
  '/terms': { view: 'static', title: `Terms of Service | ${BRAND}`, description: 'Terms of use.', body: 'terms' },

  // Tool landing pages
  '/pdf-to-word': tool('PDF to Word Converter Online', 'Convert PDF files to editable Word (DOCX) documents.', { category: 'pdf', input: 'pdf', output: 'docx' }),
  '/word-to-pdf': tool('Word to PDF Converter Online', 'Convert Word (DOCX) documents to PDF.', { category: 'document', input: 'docx', output: 'pdf' }),
  '/png-to-jpg': tool('PNG to JPG Converter Online', 'Convert PNG images to JPG.', { category: 'image', input: 'png', output: 'jpg' }),
  '/jpg-to-webp': tool('JPG to WebP Converter Online', 'Convert JPG images to modern WebP.', { category: 'image', input: 'jpg', output: 'webp' }),
  '/mov-to-mp4': tool('MOV to MP4 Converter Online', 'Convert MOV videos to MP4.', { category: 'video', input: 'mov', output: 'mp4' }),
  '/mp4-to-mp3': tool('MP4 to MP3 Converter Online', 'Extract MP3 audio from MP4 video.', { category: 'video', input: 'mp4', output: 'mp3' }),
  '/csv-to-excel': tool('CSV to Excel Converter Online', 'Convert CSV files to Excel (XLSX).', { category: 'data', input: 'csv', output: 'xlsx' }),
  '/json-to-csv': tool('JSON to CSV Converter Online', 'Convert JSON to CSV.', { category: 'data', input: 'json', output: 'csv' }),
  '/csv-to-json': tool('CSV to JSON Converter Online', 'Convert CSV to JSON.', { category: 'data', input: 'csv', output: 'json' }),
  '/webpage-to-pdf': tool('Webpage to PDF Converter Online', 'Convert a public webpage URL to PDF.', { category: 'document', source: 'url', input: 'html', output: 'pdf' }),
  '/url-to-mp4': tool('URL to MP4 Converter Online', 'Convert a direct public video URL to MP4.', { category: 'video', source: 'url', output: 'mp4' }),
  '/url-to-mp3': tool('URL to MP3 Converter Online', 'Convert a direct public media URL to MP3.', { category: 'video', source: 'url', output: 'mp3' }),
  '/url-to-pdf': tool('URL to PDF Converter Online', 'Convert a direct public document URL to PDF.', { category: 'document', source: 'url', output: 'pdf' }),

  // More image conversions
  '/heic-to-jpg': tool('HEIC to JPG Converter Online', 'Convert iPhone HEIC photos to JPG.', { category: 'image', input: 'heic', output: 'jpg' }),
  '/webp-to-png': tool('WebP to PNG Converter Online', 'Convert WebP images to PNG.', { category: 'image', input: 'webp', output: 'png' }),
  '/png-to-webp': tool('PNG to WebP Converter Online', 'Convert PNG images to modern WebP.', { category: 'image', input: 'png', output: 'webp' }),
  '/jpg-to-png': tool('JPG to PNG Converter Online', 'Convert JPG images to lossless PNG.', { category: 'image', input: 'jpg', output: 'png' }),
  '/svg-to-png': tool('SVG to PNG Converter Online', 'Rasterize SVG vector graphics to PNG.', { category: 'image', input: 'svg', output: 'png' }),
  '/jpg-to-pdf': tool('JPG to PDF Converter Online', 'Convert JPG images into a PDF document.', { category: 'image', input: 'jpg', output: 'pdf' }),
  '/png-to-pdf': tool('PNG to PDF Converter Online', 'Convert PNG images into a PDF document.', { category: 'image', input: 'png', output: 'pdf' }),
  '/image-to-ico': tool('Image to ICO Converter Online', 'Create a multi-size favicon (.ico) from any image.', { category: 'image', output: 'ico' }),

  // More PDF conversions
  '/pdf-to-jpg': tool('PDF to JPG Converter Online', 'Convert PDF pages to JPG images.', { category: 'pdf', input: 'pdf', output: 'jpg' }),
  '/pdf-to-png': tool('PDF to PNG Converter Online', 'Convert PDF pages to PNG images.', { category: 'pdf', input: 'pdf', output: 'png' }),
  '/pdf-to-text': tool('PDF to Text Converter Online', 'Extract plain text from a PDF.', { category: 'pdf', input: 'pdf', output: 'txt' }),
  '/compress-pdf': tool('Compress PDF Online', 'Reduce PDF file size while keeping quality.', { category: 'pdf', input: 'pdf' }),
  '/merge-pdf': tool('Merge PDF Online', 'Combine multiple PDF files into one.', { category: 'pdf', input: 'pdf' }),

  // More video / audio conversions
  '/mkv-to-mp4': tool('MKV to MP4 Converter Online', 'Convert MKV videos to MP4.', { category: 'video', input: 'mkv', output: 'mp4' }),
  '/avi-to-mp4': tool('AVI to MP4 Converter Online', 'Convert AVI videos to MP4.', { category: 'video', input: 'avi', output: 'mp4' }),
  '/webm-to-mp4': tool('WebM to MP4 Converter Online', 'Convert WebM videos to MP4.', { category: 'video', input: 'webm', output: 'mp4' }),
  '/mp4-to-gif': tool('MP4 to GIF Converter Online', 'Turn a short MP4 clip into an animated GIF.', { category: 'video', input: 'mp4', output: 'gif' }),
  '/wav-to-mp3': tool('WAV to MP3 Converter Online', 'Convert WAV audio to compressed MP3.', { category: 'audio', input: 'wav', output: 'mp3' }),
  '/flac-to-mp3': tool('FLAC to MP3 Converter Online', 'Convert lossless FLAC audio to MP3.', { category: 'audio', input: 'flac', output: 'mp3' }),
  '/m4a-to-mp3': tool('M4A to MP3 Converter Online', 'Convert M4A audio to MP3.', { category: 'audio', input: 'm4a', output: 'mp3' }),

  // More data conversions
  '/excel-to-csv': tool('Excel to CSV Converter Online', 'Convert Excel (XLSX) spreadsheets to CSV.', { category: 'data', input: 'xlsx', output: 'csv' }),
  '/xml-to-json': tool('XML to JSON Converter Online', 'Convert XML to JSON.', { category: 'data', input: 'xml', output: 'json' }),
  '/yaml-to-json': tool('YAML to JSON Converter Online', 'Convert YAML to JSON.', { category: 'data', input: 'yaml', output: 'json' }),
  '/json-to-yaml': tool('JSON to YAML Converter Online', 'Convert JSON to YAML.', { category: 'data', input: 'json', output: 'yaml' }),
  '/excel-to-pdf': tool('Excel to PDF Converter Online', 'Convert Excel spreadsheets to PDF.', { category: 'data', input: 'xlsx', output: 'pdf' }),

  // Ebook & document
  '/epub-to-pdf': tool('EPUB to PDF Converter Online', 'Convert EPUB ebooks to PDF.', { category: 'ebook', input: 'epub', output: 'pdf' }),
  '/pdf-to-epub': tool('PDF to EPUB Converter Online', 'Convert PDF documents to EPUB ebooks.', { category: 'pdf', input: 'pdf', output: 'epub' }),
  '/markdown-to-pdf': tool('Markdown to PDF Converter Online', 'Convert Markdown documents to PDF.', { category: 'document', input: 'md', output: 'pdf' }),
  '/html-to-pdf': tool('HTML to PDF Converter Online', 'Convert HTML documents to PDF.', { category: 'document', input: 'html', output: 'pdf' }),
  '/txt-to-pdf': tool('TXT to PDF Converter Online', 'Convert plain text files to PDF.', { category: 'document', input: 'txt', output: 'pdf' }),
};

export function renderPage(page, extra = {}) {
  const url = config.appUrl;
  const pageData = JSON.stringify({ ...page, ...extra }).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"/>
<title>${esc(page.title)}</title>
<meta name="description" content="${esc(page.description)}"/>
<meta name="theme-color" content="#2563eb"/>
<meta property="og:title" content="${esc(page.title)}"/>
<meta property="og:description" content="${esc(page.description)}"/>
<meta property="og:type" content="website"/>
<meta property="og:site_name" content="${BRAND}"/>
<meta name="twitter:card" content="summary_large_image"/>
<link rel="canonical" href="${url}"/>
<link rel="icon" href="/favicon.ico" type="image/svg+xml"/>
<script>
// Apply theme before paint to avoid flash. Default: light ("clair").
(function(){try{var t=localStorage.getItem('ac_theme');if(t==='dark')document.documentElement.classList.add('dark');}catch(e){}})();
</script>
<link rel="preconnect" href="https://fonts.googleapis.com"/>
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin/>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet"/>
<script src="https://cdn.tailwindcss.com"></script>
<script>
tailwind.config = {
  darkMode: 'class',
  theme: {
    container: { center: true, padding: '1rem' },
    extend: {
      fontFamily: { sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'] },
      colors: {
        border: 'hsl(var(--border) / <alpha-value>)', input: 'hsl(var(--input) / <alpha-value>)', ring: 'hsl(var(--ring) / <alpha-value>)',
        background: 'hsl(var(--background) / <alpha-value>)', foreground: 'hsl(var(--foreground) / <alpha-value>)',
        primary: { DEFAULT: 'hsl(var(--primary) / <alpha-value>)', foreground: 'hsl(var(--primary-foreground) / <alpha-value>)' },
        secondary: { DEFAULT: 'hsl(var(--secondary) / <alpha-value>)', foreground: 'hsl(var(--secondary-foreground) / <alpha-value>)' },
        destructive: { DEFAULT: 'hsl(var(--destructive) / <alpha-value>)', foreground: 'hsl(var(--destructive-foreground) / <alpha-value>)' },
        muted: { DEFAULT: 'hsl(var(--muted) / <alpha-value>)', foreground: 'hsl(var(--muted-foreground) / <alpha-value>)' },
        accent: { DEFAULT: 'hsl(var(--accent) / <alpha-value>)', foreground: 'hsl(var(--accent-foreground) / <alpha-value>)' },
        card: { DEFAULT: 'hsl(var(--card) / <alpha-value>)', foreground: 'hsl(var(--card-foreground) / <alpha-value>)' },
        success: 'hsl(var(--success) / <alpha-value>)',
      },
      borderRadius: { xl: 'calc(var(--radius) + 4px)', lg: 'var(--radius)', md: 'calc(var(--radius) - 2px)', sm: 'calc(var(--radius) - 4px)' },
    },
  },
};
window.__PAGE__ = ${pageData};
window.__APP_URL__ = ${JSON.stringify(url)};
</script>
<link rel="stylesheet" href="/static/styles.css?v=${CSS_V}"/>
</head>
<body class="bg-background text-foreground antialiased min-h-screen flex flex-col">
<div id="app"></div>
<script src="/static/app.js?v=${JS_V}" defer></script>
</body>
</html>`;
}

function esc(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

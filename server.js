import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import config from './src/config.js';
import api from './src/routes/api.js';
import { startCleanup } from './src/lib/storage.js';
import { PAGES, renderPage } from './src/routes/pages.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.disable('x-powered-by');

// Security headers.
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Robots-Tag', 'index, follow');
  next();
});

app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));

// Static assets.
app.use('/static', express.static(path.join(__dirname, 'public'), { maxAge: '1h' }));
app.get('/favicon.ico', (req, res) => res.sendFile(path.join(__dirname, 'public', 'favicon.svg')));

// API.
app.use('/api', api);

// robots + sitemap.
app.get('/robots.txt', (req, res) => {
  res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /download/\nSitemap: ${config.appUrl}/sitemap.xml\n`);
});
app.get('/sitemap.xml', (req, res) => {
  const urls = Object.keys(PAGES).map((p) => `  <url><loc>${config.appUrl}${p}</loc></url>`).join('\n');
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`);
});

// SEO-rendered HTML pages (home, tool categories, specific conversions, docs).
app.get(/.*/, (req, res, next) => {
  const route = req.path.replace(/\/+$/, '') || '/';
  const page = PAGES[route];
  if (!page) {
    // Unknown route: serve home shell with 404 hint but 200 for SPA fallback of tool pages.
    if (route.startsWith('/api')) return next();
    return res.status(404).send(renderPage(PAGES['/'], { notFound: route }));
  }
  res.send(renderPage(page));
});

startCleanup();

app.listen(config.port, config.host, () => {
  console.log(`All Converter App listening on http://${config.host}:${config.port}`);
  console.log(`Public URL: ${config.appUrl}`);
});

/* All Converter App — frontend SPA (shadcn-style) */
(() => {
  const PAGE = window.__PAGE__ || { view: 'home' };
  const $ = (sel, root = document) => root.querySelector(sel);
  const h = (tag, attrs = {}, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') e.className = v;
      else if (k === 'html') e.innerHTML = v;
      else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
      else if (v !== null && v !== undefined && v !== false) e.setAttribute(k, v);
    }
    for (const kid of kids.flat()) {
      if (kid == null || kid === false) continue;
      e.appendChild(typeof kid === 'string' ? document.createTextNode(kid) : kid);
    }
    return e;
  };
  const fmtSize = (b) => {
    if (!b && b !== 0) return '';
    const u = ['B', 'KB', 'MB', 'GB']; let i = 0; let n = b;
    while (n >= 1024 && i < u.length - 1) { n /= 1024; i++; }
    return `${n.toFixed(n < 10 && i > 0 ? 1 : 0)} ${u[i]}`;
  };
  const api = async (path, opts = {}) => {
    const res = await fetch(path, opts);
    let data = null;
    try { data = await res.json(); } catch {}
    if (!res.ok) throw new Error((data && data.error) || `Request failed (${res.status})`);
    return data;
  };

  // ---------- Icons (lucide-style) ----------
  const svg = (paths, size = 20) =>
    `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
  const icons = {
    upload: svg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>', 22),
    link: svg('<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>'),
    check: svg('<polyline points="20 6 9 17 4 12"/>', 18),
    file: svg('<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5z"/><polyline points="14 2 14 8 20 8"/>'),
    x: svg('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', 18),
    arrowRight: svg('<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>', 16),
    download: svg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>', 18),
    shield: svg('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>'),
    zap: svg('<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>', 16),
    sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>', 18),
    moon: svg('<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>', 18),
    menu: svg('<line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/>', 22),
    spinner: svg('<path d="M21 12a9 9 0 1 1-6.219-8.56"/>', 16),
    copy: svg('<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>', 16),
    sparkles: svg('<path d="M9.94 14.34 12 21l2.06-6.66L21 12l-6.94-2.34L12 3l-2.06 6.66L3 12z"/>', 16),
    // category glyphs
    pdf: svg('<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5z"/><polyline points="14 2 14 8 20 8"/><path d="M9 13h1.5a1.5 1.5 0 0 1 0 3H9zM9 13v6"/>', 24),
    image: svg('<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>', 24),
    video: svg('<path d="m22 8-6 4 6 4V8Z"/><rect x="2" y="6" width="14" height="12" rx="2"/>', 24),
    audio: svg('<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>', 24),
    document: svg('<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/>', 24),
    data: svg('<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>', 24),
    archive: svg('<rect x="3" y="3" width="18" height="5" rx="1"/><path d="M5 8v11a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8"/><line x1="10" y1="12" x2="14" y2="12"/>', 24),
    dev: svg('<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>', 24),
    url: svg('<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>', 24),
  };

  const CATEGORIES = [
    { key: 'pdf', name: 'PDF Tools', href: '/pdf-tools', desc: 'Merge, split, compress, OCR, convert', icon: 'pdf' },
    { key: 'image', name: 'Image Converter', href: '/image-converter', desc: 'JPG, PNG, WebP, AVIF, HEIC, SVG', icon: 'image' },
    { key: 'video', name: 'Video Converter', href: '/video-converter', desc: 'MP4, MOV, MKV, WebM, GIF', icon: 'video' },
    { key: 'audio', name: 'Audio Converter', href: '/audio-converter', desc: 'MP3, WAV, FLAC, AAC, OGG', icon: 'audio' },
    { key: 'document', name: 'Document Converter', href: '/document-converter', desc: 'DOCX, PDF, TXT, HTML, MD', icon: 'document' },
    { key: 'data', name: 'Data Converter', href: '/data-converter', desc: 'CSV, JSON, XML, YAML, Excel', icon: 'data' },
    { key: 'archive', name: 'Archives', href: '/convert', desc: 'ZIP, 7Z, TAR, extract & repack', icon: 'archive' },
    { key: 'dev', name: 'Developer Tools', href: '/developer-tools', desc: 'JSON, Base64, hashing, UUID', icon: 'dev' },
  ];

  const NAV = [
    ['Convert', '/convert'], ['PDF', '/pdf-tools'], ['Image', '/image-converter'],
    ['Video', '/video-converter'], ['Audio', '/audio-converter'], ['Data', '/data-converter'],
    ['URL to File', '/url-to-file'], ['Developer', '/developer-tools'], ['Batch', '/batch-converter'],
    ['API', '/api'], ['Pricing', '/pricing'],
  ];

  // ---------- Theme ----------
  function getTheme() { try { return localStorage.getItem('ac_theme') || 'light'; } catch { return 'light'; } }
  function applyTheme(t) {
    document.documentElement.classList.toggle('dark', t === 'dark');
    try { localStorage.setItem('ac_theme', t); } catch {}
  }
  function themeToggle() {
    const btn = h('button', { class: 'btn btn-ghost btn-sm w-9 h-9 !p-0', 'aria-label': 'Toggle theme', title: 'Toggle theme' });
    const paint = () => { btn.innerHTML = getTheme() === 'dark' ? icons.sun : icons.moon; };
    btn.addEventListener('click', () => { applyTheme(getTheme() === 'dark' ? 'light' : 'dark'); paint(); });
    paint();
    return btn;
  }

  // ---------- Layout ----------
  function header() {
    const links = NAV.map(([t, href]) =>
      h('a', { href, class: 'px-3 py-2 rounded-md text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-accent transition-colors whitespace-nowrap' }, t));

    const mobLinks = [...NAV, ['Dashboard', '/dashboard']];
    const mobileMenu = h('nav', { class: 'xl:hidden hidden border-t border-border bg-card', id: 'mobnav' },
      h('div', { class: 'max-w-7xl mx-auto px-3 py-3 grid grid-cols-2 gap-1.5' },
        ...mobLinks.map(([t, href]) => h('a', {
          href,
          class: 'flex items-center px-3.5 py-3 rounded-lg text-[15px] font-medium text-foreground bg-muted/50 hover:bg-accent hover:text-accent-foreground active:scale-[.98] transition-all',
        }, t))));

    const menuBtn = h('button', { class: 'xl:hidden btn btn-ghost btn-sm w-9 h-9 !p-0', 'aria-label': 'Menu', 'aria-expanded': 'false' });
    const setMenu = (open) => {
      mobileMenu.classList.toggle('hidden', !open);
      menuBtn.innerHTML = open ? icons.x : icons.menu;
      menuBtn.setAttribute('aria-expanded', String(open));
    };
    menuBtn.addEventListener('click', () => setMenu(mobileMenu.classList.contains('hidden')));
    setMenu(false);

    return h('header', { class: 'sticky top-0 z-40 glass border-b border-border' },
      h('div', { class: 'max-w-7xl mx-auto px-4' },
        h('div', { class: 'flex items-center justify-between h-16' },
          h('a', { href: '/', class: 'flex items-center gap-2 font-bold text-[15px] shrink-0 min-w-0' },
            h('img', { src: '/favicon.ico', width: '30', height: '30', alt: '', class: 'rounded-lg shrink-0' }),
            h('span', { class: 'truncate' }, 'All Converter')),
          h('nav', { class: 'hidden xl:flex items-center gap-0.5' }, ...links),
          h('div', { class: 'flex items-center gap-1' },
            themeToggle(),
            h('a', { href: '/dashboard', class: 'hidden sm:inline-flex btn btn-ghost btn-sm' }, 'Dashboard'),
            h('a', { href: '/convert', class: 'hidden sm:inline-flex btn btn-primary btn-sm font-semibold' },
              'Start converting', h('span', { class: 'inline-flex', html: icons.arrowRight })),
            menuBtn))),
      mobileMenu);
  }

  function footer() {
    const col = (title, items) => h('div', {},
      h('div', { class: 'text-sm font-semibold mb-3' }, title),
      ...items.map(([t, href]) => h('a', { href, class: 'block text-sm text-muted-foreground hover:text-foreground py-1 transition-colors' }, t)));
    return h('footer', { class: 'border-t border-border mt-24' },
      h('div', { class: 'max-w-7xl mx-auto px-4 py-14 grid grid-cols-2 md:grid-cols-5 gap-8' },
        h('div', { class: 'col-span-2' },
          h('div', { class: 'flex items-center gap-2.5 font-bold text-base mb-3' },
            h('img', { src: '/favicon.ico', width: '26', height: '26', alt: '', class: 'rounded-lg' }), 'All Converter App'),
          h('p', { class: 'text-sm text-muted-foreground max-w-xs leading-relaxed' }, 'Convert anything, from anywhere. Files are processed securely and deleted automatically after conversion.')),
        col('Convert', [['PDF Tools', '/pdf-tools'], ['Image', '/image-converter'], ['Video', '/video-converter'], ['Audio', '/audio-converter'], ['Data', '/data-converter']]),
        col('Popular', [['PDF to Word', '/pdf-to-word'], ['HEIC to JPG', '/heic-to-jpg'], ['MP4 to MP3', '/mp4-to-mp3'], ['Compress PDF', '/compress-pdf'], ['Excel to CSV', '/excel-to-csv']]),
        col('Product', [['URL to File', '/url-to-file'], ['Batch', '/batch-converter'], ['Developer Tools', '/developer-tools'], ['API', '/api'], ['Pricing', '/pricing']]),
        col('Legal', [['Privacy', '/privacy'], ['Terms', '/terms']])),
      h('div', { class: 'border-t border-border py-6 text-center text-sm text-muted-foreground' },
        `© ${new Date().getFullYear()} All Converter App · www.all-converter.app`));
  }

  function securityNotice() {
    return h('div', { class: 'flex items-start gap-3 text-sm text-muted-foreground surface rounded-lg p-4' },
      h('span', { class: 'text-primary mt-0.5 shrink-0', html: icons.shield }),
      h('p', { class: 'leading-relaxed' }, 'Your files are processed securely and deleted automatically after conversion. URL imports block private networks and cloud metadata endpoints.'));
  }

  // ---------- Converter widget ----------
  function converter(preset = {}) {
    const state = { files: [], tab: preset.source === 'url' ? 'url' : 'upload' };
    const wrap = h('div', { class: 'card p-2 sm:p-2.5 shadow-xl shadow-black/[0.04] dark:shadow-black/40' });
    const inner = h('div', { class: 'p-4 sm:p-5' });

    const tabBtn = (id, label, icon) => h('button', {
      class: `flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-md text-sm font-medium transition-all ${state.tab === id ? 'bg-card text-foreground shadow-sm ring-1 ring-border' : 'text-muted-foreground hover:text-foreground'}`,
      'data-tab': id,
      onclick: () => { state.tab = id; renderTabs(); },
    }, h('span', { html: icon }), label);

    const tabs = h('div', { class: 'flex gap-1 mb-5 surface rounded-lg p-1' });
    const body = h('div', {});
    const list = h('div', { class: 'mt-5 space-y-3' });

    function renderTabs() {
      tabs.replaceChildren(tabBtn('upload', 'Upload File', icons.upload), tabBtn('url', 'Import from URL', icons.link));
      body.replaceChildren(state.tab === 'upload' ? uploadPane() : urlPane());
    }

    function uploadPane() {
      const input = h('input', { type: 'file', multiple: true, class: 'hidden', onchange: (e) => addFiles(e.target.files) });
      const dz = h('label', { class: 'dropzone cursor-pointer flex flex-col items-center justify-center gap-3 py-14 px-6 text-center' },
        h('span', { class: 'flex items-center justify-center w-14 h-14 rounded-full bg-accent text-primary mb-1', html: icons.upload }),
        h('div', { class: 'text-base font-semibold' }, 'Drag & drop files here'),
        h('div', { class: 'text-sm text-muted-foreground' }, 'or click to browse · up to 200 MB per file'),
        input);
      ['dragenter', 'dragover'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add('drag'); }));
      ['dragleave', 'drop'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.remove('drag'); }));
      dz.addEventListener('drop', (e) => addFiles(e.dataTransfer.files));
      return dz;
    }

    function urlPane() {
      const inp = h('input', { type: 'url', placeholder: 'https://example.com/file.pdf', class: 'input flex-1',
        onkeydown: (e) => { if (e.key === 'Enter') go(); } });
      const btn = h('button', { class: 'btn btn-primary whitespace-nowrap' }, 'Import');
      const status = h('div', { class: 'text-sm mt-3 text-muted-foreground' });
      async function go() {
        const url = inp.value.trim();
        if (!url) return;
        btn.disabled = true; status.className = 'text-sm mt-3 text-muted-foreground flex items-center gap-2';
        status.replaceChildren(h('span', { class: 'spin inline-flex', html: icons.spinner }), 'Inspecting and importing the URL securely…');
        try {
          const f = await api('/api/url/import', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url }) });
          state.files.push(f); inp.value = ''; status.textContent = ''; renderList();
        } catch (e) {
          status.className = 'text-sm mt-3 text-destructive'; status.textContent = e.message;
        } finally { btn.disabled = false; }
      }
      btn.addEventListener('click', go);
      return h('div', {},
        h('div', { class: 'flex flex-col sm:flex-row gap-2' }, inp, btn),
        h('p', { class: 'text-xs text-muted-foreground mt-3' }, 'Paste a direct public file URL or webpage. Private networks and login-protected content are not supported.'),
        status);
    }

    async function addFiles(fileList) {
      const files = [...fileList];
      if (!files.length) return;
      const fd = new FormData();
      files.forEach((f) => fd.append('files', f));
      const loading = h('div', { class: 'text-sm text-muted-foreground flex items-center gap-2 surface rounded-lg p-4' },
        h('span', { class: 'spin inline-flex', html: icons.spinner }), 'Uploading…');
      list.prepend(loading);
      try {
        const { files: uploaded } = await api('/api/files/upload', { method: 'POST', body: fd });
        uploaded.forEach((f) => state.files.push(f));
        renderList();
      } catch (e) { alert(e.message); }
      finally { loading.remove(); }
    }

    function renderList() {
      list.replaceChildren(...state.files.map((f, i) => fileCard(f, i, () => { state.files.splice(i, 1); renderList(); })));
    }

    function fileCard(file, idx, onRemove) {
      const sug = file.suggestions || { outputs: [], operations: [], category: null };
      const card = h('div', { class: 'surface rounded-lg p-4 fade-in' });

      const select = h('select', { class: 'select w-full sm:w-auto sm:max-w-[240px]' });
      const ops = sug.operations || [];
      if (ops.length) {
        const og = h('optgroup', { label: 'Operations' });
        ops.forEach((o) => og.appendChild(h('option', { value: 'op:' + o.op }, o.label)));
        select.appendChild(og);
      }
      if (sug.outputs && sug.outputs.length) {
        const og = h('optgroup', { label: 'Convert to' });
        sug.outputs.forEach((o) => og.appendChild(h('option', { value: 'fmt:' + o }, o.toUpperCase())));
        select.appendChild(og);
      }
      if (preset.output) {
        const opt = [...select.querySelectorAll('option')].find((o) => o.value === 'fmt:' + preset.output);
        if (opt) select.value = opt.value;
      }
      if (!select.children.length) select.appendChild(h('option', { value: '' }, 'No conversions available'));

      const advWrap = h('div', { class: 'mt-3' });
      const renderAdv = () => advWrap.replaceChildren(advancedOptions(sug.category, select.value));
      select.addEventListener('change', renderAdv);
      renderAdv();

      const result = h('div', { class: 'mt-3' });
      const convertBtn = h('button', { class: 'btn btn-primary w-full sm:w-auto' }, 'Convert', h('span', { html: icons.arrowRight }));
      convertBtn.addEventListener('click', () => startConvert(file, select, advWrap, convertBtn, result));

      card.append(
        h('div', { class: 'flex items-center justify-between gap-3' },
          h('div', { class: 'flex items-center gap-3 min-w-0' },
            h('span', { class: 'flex items-center justify-center w-10 h-10 rounded-lg bg-accent text-primary shrink-0', html: icons.file }),
            h('div', { class: 'min-w-0' },
              h('div', { class: 'font-medium truncate' }, file.originalName),
              h('div', { class: 'text-xs text-muted-foreground' }, `${(file.extension || '').toUpperCase()} · ${fmtSize(file.sizeBytes)}${file.sourceType === 'url' ? ' · from URL' : ''}`))),
          h('button', { class: 'btn btn-ghost btn-sm w-8 h-8 !p-0 text-muted-foreground hover:text-destructive', onclick: onRemove, title: 'Remove' },
            h('span', { html: icons.x }))),
        h('div', { class: 'flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 mt-4' },
          h('span', { class: 'hidden sm:inline text-sm text-muted-foreground mr-1' }, 'Action'), select, convertBtn),
        advWrap, result);
      return card;
    }

    renderTabs();
    inner.append(tabs, body, list);
    wrap.append(inner);
    return wrap;
  }

  function advancedOptions(category, selectValue) {
    const v = selectValue || '';
    const out = v.startsWith('fmt:') ? v.slice(4) : '';
    const op = v.startsWith('op:') ? v.slice(3) : '';
    const box = h('div', { class: 'surface rounded-lg p-4 grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm', 'data-adv': '1' });
    const field = (label, node) => h('label', { class: 'flex flex-col gap-1.5' }, h('span', { class: 'text-xs font-medium text-muted-foreground' }, label), node);
    const num = (name, ph) => h('input', { type: 'number', 'data-opt': name, placeholder: ph, class: 'input !py-1.5' });
    const text = (name, ph) => h('input', { type: 'text', 'data-opt': name, placeholder: ph, class: 'input !py-1.5' });
    const check = (name, label) => h('label', { class: 'flex items-center gap-2 self-end pb-1.5' }, h('input', { type: 'checkbox', 'data-opt': name, class: 'w-4 h-4 accent-primary' }), h('span', { class: 'text-xs text-foreground' }, label));

    let fields = [];
    if (category === 'image' && out === 'pdf') {
      fields = [field('Page size', sel('pagesize', ['', 'A4', 'Letter', 'A3', 'A5'])), field('Quality (1-100)', num('quality', '90'))];
    } else if (category === 'image' && out) {
      fields = [field('Resize (e.g. 800x600 or 50%)', text('resize', '')), field('Quality (1-100)', num('quality', '85')), field('Rotate°', num('rotate', '0')), check('removeMetadata', 'Strip metadata')];
    } else if (category === 'video' && ['mp4', 'webm', 'mkv', 'mov'].includes(out)) {
      fields = [field('Resolution', sel('resolution', ['', '480p', '720p', '1080p', '1440p', '2160p'])), field('Quality CRF (18-32)', num('crf', '23')), field('Trim start (s)', num('start', '')), field('Trim length (s)', num('duration', ''))];
    } else if (category === 'video' && out === 'gif') {
      fields = [field('FPS', num('fps', '12')), field('Width (px)', num('width', '480')), field('Trim start (s)', num('start', '')), field('Trim length (s)', num('duration', ''))];
    } else if ((category === 'audio' || category === 'video') && ['mp3', 'wav', 'aac', 'flac', 'ogg', 'm4a', 'opus'].includes(out)) {
      fields = [field('Bitrate', sel('bitrate', ['', '96k', '128k', '192k', '256k', '320k'])), field('Trim start (s)', num('start', '')), field('Trim length (s)', num('duration', '')), check('normalize', 'Normalize volume')];
    } else if (category === 'pdf' && (out === 'png' || out === 'jpg' || out === 'jpeg')) {
      fields = [field('Resolution (DPI)', sel('dpi', ['96', '150', '200', '300']))];
    } else if (category === 'pdf' && op === 'compress') {
      fields = [field('Compression', sel('level', ['ebook', 'screen', 'printer', 'prepress']))];
    } else if (category === 'pdf' && op === 'rotate') {
      fields = [field('Angle', sel('angle', ['90', '180', '270']))];
    } else if (category === 'pdf' && op === 'ocr') {
      fields = [field('Language', sel('lang', ['eng', 'fra', 'deu', 'spa', 'ita', 'por', 'nld', 'rus']))];
    } else if (category === 'data' && (out === 'sql')) {
      fields = [field('Table name', text('table', 'data'))];
    } else if (category === 'data' && (out === 'csv' || out === 'tsv')) {
      fields = [field('Delimiter (auto if blank)', text('delimiter', ''))];
    }
    if (!fields.length) return h('div', { 'data-adv': '1', class: 'hidden' });
    fields.forEach((f) => box.appendChild(f));
    return box;
  }

  function sel(name, options) {
    return h('select', { 'data-opt': name, class: 'select !py-1.5' },
      ...options.map((o) => h('option', { value: o }, o === '' ? 'Auto' : o)));
  }

  function collectOptions(advWrap) {
    const opts = {};
    advWrap.querySelectorAll('[data-opt]').forEach((el) => {
      const name = el.getAttribute('data-opt');
      if (el.type === 'checkbox') { if (el.checked) opts[name] = true; }
      else if (el.value !== '' && el.value != null) opts[name] = el.value;
    });
    return opts;
  }

  async function startConvert(file, select, advWrap, btn, result) {
    const val = select.value;
    if (!val) return;
    btn.disabled = true;
    const options = collectOptions(advWrap);
    const body = { fileId: file.id, options };
    if (val.startsWith('op:')) { body.operation = val.slice(3); body.category = 'pdf'; }
    else body.outputFormat = val.slice(4);

    const bar = h('div', { class: 'progress-track h-2' }, h('div', { class: 'progress-bar h-full', style: 'width:5%' }));
    const label = h('div', { class: 'text-xs text-muted-foreground mt-2 flex items-center gap-2' }, h('span', { class: 'spin inline-flex', html: icons.spinner }), 'Queued…');
    result.replaceChildren(h('div', { class: 'fade-in' }, bar, label));
    try {
      const job = await api('/api/convert', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      await pollJob(job.id, bar.firstChild, label, result, file);
    } catch (e) {
      result.replaceChildren(errorBox(e.message));
    } finally { btn.disabled = false; }
  }

  async function pollJob(jobId, barEl, label, result, sourceFile) {
    for (let i = 0; i < 600; i++) {
      const job = await api('/api/jobs/' + jobId);
      barEl.style.width = Math.max(5, job.progress || 0) + '%';
      const last = job.log && job.log.length ? job.log[job.log.length - 1].msg : job.status;
      label.replaceChildren(h('span', { class: 'spin inline-flex', html: icons.spinner }), `${job.status}… ${last || ''}`);
      if (job.status === 'completed') {
        saveHistory({ name: job.output?.originalName, from: sourceFile.originalName, at: Date.now() });
        result.replaceChildren(downloadCard(job));
        return;
      }
      if (job.status === 'failed') {
        result.replaceChildren(errorBox(job.errorMessage || 'The conversion failed.'));
        return;
      }
      await new Promise((r) => setTimeout(r, 700));
    }
    result.replaceChildren(errorBox('Timed out waiting for the conversion.'));
  }

  function downloadCard(job) {
    const o = job.output || {};
    const url = '/api/download/' + job.downloadToken;
    return h('div', { class: 'fade-in flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg p-4 border border-success/40 bg-success/10' },
      h('div', { class: 'flex items-center gap-3' },
        h('span', { class: 'flex items-center justify-center w-10 h-10 rounded-full bg-success/20 text-success shrink-0', html: icons.check }),
        h('div', {},
          h('div', { class: 'font-medium' }, o.originalName || 'Converted file'),
          h('div', { class: 'text-xs text-muted-foreground' }, `${(o.extension || '').toUpperCase()} · ${fmtSize(o.sizeBytes)} · link expires in ~1h`))),
      h('a', { href: url, class: 'btn btn-primary', download: o.originalName || '' }, h('span', { html: icons.download }), 'Download'));
  }

  function errorBox(msg) {
    return h('div', { class: 'fade-in rounded-lg p-4 border border-destructive/40 bg-destructive/10 text-sm text-destructive' }, msg);
  }

  function saveHistory(item) {
    try {
      const k = 'ac_history';
      const arr = JSON.parse(localStorage.getItem(k) || '[]');
      arr.unshift(item); localStorage.setItem(k, JSON.stringify(arr.slice(0, 50)));
    } catch {}
  }

  // ---------- Views ----------
  function pageHero(title, desc, badge) {
    return h('section', { class: 'relative overflow-hidden border-b border-border' },
      h('div', { class: 'absolute inset-0 hero-grid pointer-events-none' }),
      h('div', { class: 'absolute inset-0 hero-glow pointer-events-none' }),
      h('div', { class: 'relative max-w-4xl mx-auto px-4 pt-14 pb-8 text-center' },
        badge ? h('div', { class: 'badge mb-5 !bg-accent !text-accent-foreground !border-primary/20' }, h('span', { html: icons.sparkles }), badge) : null,
        h('h1', { class: 'text-3xl sm:text-4xl font-extrabold tracking-tight' }, title),
        desc ? h('p', { class: 'mt-3 text-muted-foreground max-w-2xl mx-auto leading-relaxed' }, desc) : null));
  }

  function viewHome() {
    return h('main', { class: 'flex-1' },
      h('section', { class: 'relative overflow-hidden' },
        h('div', { class: 'absolute inset-0 hero-grid pointer-events-none' }),
        h('div', { class: 'absolute inset-0 hero-glow pointer-events-none' }),
        h('div', { class: 'relative max-w-5xl mx-auto px-4 pt-12 sm:pt-20 pb-8 sm:pb-10 text-center fade-up' },
          h('div', { class: 'badge mb-5 sm:mb-6 !bg-accent !text-accent-foreground !border-primary/20' }, h('span', { html: icons.zap }), 'Convert anything, from anywhere'),
          h('h1', { class: 'text-[2rem] leading-[1.1] sm:text-6xl sm:leading-[1.05] font-extrabold tracking-tight' },
            'The universal online ', h('span', { class: 'text-primary' }, 'file converter')),
          h('p', { class: 'mt-5 sm:mt-6 text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed' },
            'Upload a file or paste a URL and convert documents, PDFs, images, video, audio, spreadsheets, archives and ebooks in seconds — no installs, no watermarks.'),
          h('div', { class: 'mt-6 sm:mt-7 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm text-muted-foreground' },
            ...['No sign-up needed', 'Auto-deleted after 1h', '200+ formats'].map((t) =>
              h('span', { class: 'inline-flex items-center gap-1.5' }, h('span', { class: 'text-success', html: icons.check }), t))))),
      h('section', { class: 'max-w-3xl mx-auto px-4 mt-2 fade-up' }, converter(PAGE.preset || {})),
      h('section', { class: 'max-w-3xl mx-auto px-4 mt-4' }, securityNotice()),
      h('section', { class: 'max-w-7xl mx-auto px-4 mt-16 sm:mt-24' },
        h('h2', { class: 'text-2xl sm:text-3xl font-bold text-center tracking-tight mb-2' }, 'Every file tool in one place'),
        h('p', { class: 'text-center text-muted-foreground mb-8 sm:mb-10' }, 'A complete online file operating system.'),
        h('div', { class: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4' },
          ...CATEGORIES.map((c) => h('a', { href: c.href, class: 'tool-card p-5 block group' },
            h('div', { class: 'flex items-center justify-center w-12 h-12 rounded-lg bg-accent text-primary mb-4 group-hover:scale-110 transition-transform', html: icons[c.icon] }),
            h('div', { class: 'font-semibold' }, c.name),
            h('div', { class: 'text-sm text-muted-foreground mt-1' }, c.desc))))),
      popularTools(),
      footer());
  }

  function popularTools() {
    const tools = [
      ['PDF to Word', '/pdf-to-word'], ['Word to PDF', '/word-to-pdf'], ['HEIC to JPG', '/heic-to-jpg'],
      ['PNG to JPG', '/png-to-jpg'], ['JPG to WebP', '/jpg-to-webp'], ['MOV to MP4', '/mov-to-mp4'],
      ['MP4 to MP3', '/mp4-to-mp3'], ['MKV to MP4', '/mkv-to-mp4'], ['Compress PDF', '/compress-pdf'],
      ['Merge PDF', '/merge-pdf'], ['CSV to Excel', '/csv-to-excel'], ['Excel to CSV', '/excel-to-csv'],
      ['JSON to CSV', '/json-to-csv'], ['EPUB to PDF', '/epub-to-pdf'], ['Webpage to PDF', '/webpage-to-pdf'],
      ['URL to MP3', '/url-to-mp3'],
    ];
    return h('section', { class: 'max-w-5xl mx-auto px-4 mt-16 sm:mt-20' },
      h('h2', { class: 'text-2xl sm:text-3xl font-bold text-center tracking-tight mb-6 sm:mb-8' }, 'Popular conversions'),
      h('div', { class: 'flex flex-wrap justify-center gap-2' },
        ...tools.map(([t, href]) => h('a', { href, class: 'chip' }, t))));
  }

  function viewConverter() {
    const cat = PAGE.preset?.category;
    const meta = CATEGORIES.find((c) => c.key === cat);
    return h('main', { class: 'flex-1' },
      pageHero(PAGE.title.split('|')[0].trim(), PAGE.description, meta ? meta.name : null),
      h('section', { class: 'max-w-3xl mx-auto px-4 mt-8' }, converter(PAGE.preset || {})),
      h('section', { class: 'max-w-3xl mx-auto px-4 mt-4' }, securityNotice()),
      meta ? h('section', { class: 'max-w-7xl mx-auto px-4 mt-20' },
        h('h2', { class: 'text-xl font-bold mb-6 text-center tracking-tight' }, 'More tools'),
        h('div', { class: 'grid grid-cols-2 lg:grid-cols-4 gap-4' },
          ...CATEGORIES.filter((c) => c.key !== cat).map((c) => h('a', { href: c.href, class: 'tool-card p-5 block group' },
            h('div', { class: 'flex items-center justify-center w-10 h-10 rounded-lg bg-accent text-primary mb-3 group-hover:scale-110 transition-transform', html: icons[c.icon] }),
            h('div', { class: 'font-semibold text-sm' }, c.name))))) : null,
      footer());
  }

  function viewTool() {
    const p = PAGE.preset || {};
    const inLabel = (p.input || 'file').toUpperCase();
    const outLabel = (p.output || '').toUpperCase();
    const faqs = [
      ['Is it free?', 'Yes — you can convert files for free. Larger files and batch processing are available on paid plans.'],
      ['Are my files safe?', 'Files are processed securely and deleted automatically after conversion. Download links expire after about an hour.'],
      [`How do I convert ${inLabel}${outLabel ? ' to ' + outLabel : ''}?`, `Upload your ${inLabel} file or paste a public URL, then click Convert and download the ${outLabel || 'result'} file.`],
    ];
    return h('main', { class: 'flex-1' },
      pageHero(PAGE.title, PAGE.description, 'Free online converter'),
      h('section', { class: 'max-w-3xl mx-auto px-4 mt-8' }, converter(p)),
      h('section', { class: 'max-w-3xl mx-auto px-4 mt-4' }, securityNotice()),
      h('section', { class: 'max-w-3xl mx-auto px-4 mt-16' },
        h('h2', { class: 'text-2xl font-bold mb-5 tracking-tight' }, 'How it works'),
        h('div', { class: 'grid sm:grid-cols-2 gap-4' }, ...[
          'Upload your file from your device or paste a direct public URL.',
          'The app detects the file type and shows available conversions.',
          'Pick your output format and adjust any advanced options.',
          'Convert, then download your file. It is deleted automatically afterwards.',
        ].map((t, i) => h('div', { class: 'surface rounded-lg p-4 flex gap-3' },
          h('span', { class: 'shrink-0 w-7 h-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold' }, String(i + 1)),
          h('span', { class: 'text-sm text-muted-foreground' }, t))))),
      h('section', { class: 'max-w-3xl mx-auto px-4 mt-16' },
        h('h2', { class: 'text-2xl font-bold mb-5 tracking-tight' }, 'Frequently asked questions'),
        ...faqs.map(([q, a]) => h('details', { class: 'card p-4 mb-3' },
          h('summary', { class: 'font-medium cursor-pointer flex items-center justify-between gap-2' }, q,
            h('span', { class: 'chevron text-muted-foreground', html: svg('<polyline points="6 9 12 15 18 9"/>', 18) })),
          h('p', { class: 'text-sm text-muted-foreground mt-3 leading-relaxed' }, a)))),
      footer());
  }

  function viewDeveloper() {
    const tools = [
      ['json-format', 'JSON Formatter'], ['json-minify', 'JSON Minifier'], ['json-validate', 'JSON Validator'],
      ['yaml-to-json', 'YAML → JSON'], ['json-to-yaml', 'JSON → YAML'], ['xml-to-json', 'XML → JSON'],
      ['md-to-html', 'Markdown → HTML'], ['html-to-md', 'HTML → Markdown'], ['sql-format', 'SQL Formatter'],
      ['base64-encode', 'Base64 Encode'], ['base64-decode', 'Base64 Decode'],
      ['url-encode', 'URL Encode'], ['url-decode', 'URL Decode'], ['hash', 'Hash (SHA-256)'],
      ['uuid', 'UUID Generator'], ['csv-validate', 'CSV Validator'],
    ];
    const input = h('textarea', { class: 'textarea w-full h-64 font-mono text-sm', placeholder: 'Paste input here…' });
    const output = h('textarea', { class: 'textarea w-full h-64 font-mono text-sm', readonly: true, placeholder: 'Result…' });
    let current = 'json-format';
    const run = async () => {
      try {
        const opts = current === 'hash' ? { algorithm: 'sha256' } : {};
        const { result } = await api('/api/dev/' + current, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ input: input.value, options: opts }) });
        output.value = result;
      } catch (e) { output.value = '⚠ ' + e.message; }
    };
    const chips = h('div', { class: 'flex flex-wrap gap-2 mb-6' }, ...tools.map(([id, label]) => {
      const b = h('button', { class: `chip ${id === current ? 'chip-active' : ''}` }, label);
      b.addEventListener('click', () => { current = id; chips.querySelectorAll('button').forEach((x) => x.className = 'chip'); b.className = 'chip chip-active'; run(); });
      return b;
    }));
    return h('main', { class: 'flex-1' },
      pageHero('Developer Tools', 'Fast, browser-side utilities for everyday formatting tasks.', 'Developer'),
      h('div', { class: 'max-w-5xl mx-auto px-4 mt-8' },
        chips,
        h('div', { class: 'grid md:grid-cols-2 gap-4' },
          h('div', {}, h('div', { class: 'text-sm font-medium text-muted-foreground mb-2' }, 'Input'), input),
          h('div', {}, h('div', { class: 'text-sm font-medium text-muted-foreground mb-2' }, 'Output'), output)),
        h('div', { class: 'mt-4 flex flex-wrap gap-2' },
          h('button', { class: 'btn btn-primary', onclick: run }, h('span', { html: icons.zap }), 'Run'),
          h('button', { class: 'btn btn-outline', onclick: () => { input.value = ''; output.value = ''; } }, 'Clear'),
          h('button', { class: 'btn btn-outline', onclick: () => navigator.clipboard?.writeText(output.value) }, h('span', { html: icons.copy }), 'Copy result'))),
      footer());
  }

  function viewBatch() {
    return h('main', { class: 'flex-1' },
      pageHero('Batch Converter', 'Upload many files and convert each one. Add files, choose an output for each, and run them through the queue.', 'Batch'),
      h('div', { class: 'max-w-3xl mx-auto px-4 mt-8' },
        converter({}),
        h('div', { class: 'mt-4' }, securityNotice())),
      footer());
  }

  function viewApi() {
    const code = (s) => h('pre', { class: 'card p-4 text-sm overflow-x-auto text-muted-foreground' }, h('code', {}, s));
    const ep = (m, p, d) => h('div', { class: 'flex items-start gap-3 py-2.5 border-b border-border last:border-0' },
      h('span', { class: `text-xs font-bold px-2 py-1 rounded-md shrink-0 ${m === 'GET' ? 'bg-success/15 text-success' : m === 'DELETE' ? 'bg-destructive/15 text-destructive' : 'bg-primary/15 text-primary'}` }, m),
      h('code', { class: 'text-sm font-medium' }, p), h('span', { class: 'text-sm text-muted-foreground' }, d));
    return h('main', { class: 'flex-1' },
      pageHero('API Documentation', 'Automate conversions with a simple REST API.', 'Developer'),
      h('div', { class: 'max-w-4xl mx-auto px-4 mt-8' },
        h('h2', { class: 'text-xl font-bold mb-3 tracking-tight' }, 'Upload & convert'),
        code(`curl -X POST ${window.__APP_URL__}/api/files/upload \\\n  -F "files=@document.pdf"\n# → { "files": [ { "id": "...", "suggestions": {...} } ] }\n\ncurl -X POST ${window.__APP_URL__}/api/convert \\\n  -H "Content-Type: application/json" \\\n  -d '{ "fileId": "FILE_ID", "outputFormat": "docx" }'\n# → { "id": "JOB_ID", "status": "queued" }`),
        h('h2', { class: 'text-xl font-bold mb-3 mt-8 tracking-tight' }, 'Import from URL'),
        code(`curl -X POST ${window.__APP_URL__}/api/url/import \\\n  -H "Content-Type: application/json" \\\n  -d '{ "url": "https://example.com/file.pdf" }'`),
        h('h2', { class: 'text-xl font-bold mb-3 mt-8 tracking-tight' }, 'Poll job & download'),
        code(`curl ${window.__APP_URL__}/api/jobs/JOB_ID\n# when completed → { "status":"completed", "downloadToken":"...", "output":{...} }\n\ncurl -OJ ${window.__APP_URL__}/api/download/DOWNLOAD_TOKEN`),
        h('h2', { class: 'text-xl font-bold mb-3 mt-8 tracking-tight' }, 'Endpoints'),
        h('div', { class: 'card p-4' },
          ep('POST', '/api/files/upload', 'Upload one or more files'),
          ep('GET', '/api/files/:id', 'File metadata'),
          ep('DELETE', '/api/files/:id', 'Delete a file now'),
          ep('POST', '/api/url/inspect', 'Inspect a URL (SSRF-safe)'),
          ep('POST', '/api/url/import', 'Import a remote file'),
          ep('POST', '/api/convert', 'Start a conversion job'),
          ep('GET', '/api/jobs/:id', 'Job status & result'),
          ep('POST', '/api/pdf/merge', 'Merge PDFs'),
          ep('POST', '/api/pdf/split', 'Split a PDF'),
          ep('POST', '/api/pdf/compress', 'Compress a PDF'),
          ep('POST', '/api/pdf/ocr', 'OCR a scanned PDF'),
          ep('POST', '/api/batch', 'Batch conversion'),
          ep('GET', '/api/download/:token', 'Download a result'),
          ep('POST', '/api/dev/:tool', 'Developer utilities'))),
      footer());
  }

  function viewPricing() {
    const plan = (name, price, feats, highlight) => h('div', { class: `card p-6 relative ${highlight ? 'ring-2 ring-primary shadow-xl shadow-primary/10' : ''}` },
      highlight ? h('div', { class: 'absolute -top-3 left-1/2 -translate-x-1/2 badge !bg-primary !text-primary-foreground !border-primary' }, 'Most popular') : null,
      h('div', { class: 'text-lg font-bold' }, name),
      h('div', { class: 'text-4xl font-extrabold mt-2 tracking-tight' }, price, h('span', { class: 'text-base font-normal text-muted-foreground' }, price === 'Free' ? '' : '/mo')),
      h('ul', { class: 'mt-6 space-y-2.5' }, ...feats.map((f) => h('li', { class: 'flex items-start gap-2.5 text-sm' }, h('span', { class: 'text-success mt-0.5 shrink-0', html: icons.check }), f))),
      h('a', { href: '/convert', class: `btn ${highlight ? 'btn-primary' : 'btn-outline'} w-full mt-6 font-semibold` }, 'Get started'));
    return h('main', { class: 'flex-1' },
      pageHero('Simple, transparent pricing', 'Start free. Upgrade when you need more.', 'Pricing'),
      h('div', { class: 'max-w-5xl mx-auto px-4 mt-10' },
        h('div', { class: 'grid md:grid-cols-3 gap-5' },
          plan('Free', 'Free', ['Up to 200 MB files', 'Daily conversion limit', 'Standard queue', 'Core conversions', 'Auto-delete after 1 hour']),
          plan('Pro', '$9', ['Larger files', 'More conversions', 'Batch processing', 'OCR & video tools', 'Priority queue', '7-day history', 'No ads'], true),
          plan('Developer', '$29', ['Everything in Pro', 'API access & keys', 'Higher rate limits', 'Webhooks', 'Bulk jobs', 'Usage dashboard']))),
      footer());
  }

  function viewStatic() {
    const content = PAGE.body === 'privacy' ? privacyContent() : termsContent();
    return h('main', { class: 'flex-1' },
      h('div', { class: 'max-w-3xl mx-auto px-4 pt-14 prose-block' },
        h('h1', { class: 'text-3xl font-extrabold mb-6 tracking-tight' }, PAGE.title.split('|')[0].trim()),
        h('div', { html: content })),
      footer());
  }

  function privacyContent() {
    return `<p>All Converter App processes your files to perform the conversion you request and nothing more.</p>
      <h2>What we store</h2><p>Uploaded and imported files are stored temporarily in isolated storage with random identifiers. We do not log file contents.</p>
      <h2>Automatic deletion</h2><p>Files are deleted automatically after the retention window for your plan (anonymous: ~1 hour). You can also delete any file immediately.</p>
      <h2>URL imports</h2><p>The URL import feature only fetches public resources. It blocks localhost, private IP ranges, link-local and cloud metadata endpoints, validates redirects, and limits file size and download time.</p>
      <h2>Security</h2><p>Downloads use private, expiring links. Stored files are never publicly indexed.</p>`;
  }
  function termsContent() {
    return `<p>By using All Converter App you agree to use it only for lawful purposes and only with content you are authorized to process.</p>
      <h2>Acceptable use</h2><p>Do not use the service to bypass DRM, paywalls, login systems, or platform restrictions, or to process content you do not have the right to use.</p>
      <h2>Availability</h2><p>The service is provided "as is" without warranty. Conversions may occasionally fail depending on file content.</p>
      <h2>Limits</h2><p>File size, rate, and quota limits apply and may change.</p>`;
  }

  function viewDashboard() {
    let history = [];
    try { history = JSON.parse(localStorage.getItem('ac_history') || '[]'); } catch {}
    return h('main', { class: 'flex-1' },
      h('div', { class: 'max-w-4xl mx-auto px-4 pt-14' },
        h('h1', { class: 'text-3xl font-extrabold mb-2 tracking-tight' }, 'Your conversions'),
        h('p', { class: 'text-muted-foreground mb-6' }, 'Recent conversions from this browser session.'),
        history.length ? h('div', { class: 'card divide-y divide-border overflow-hidden' },
          ...history.map((it) => h('div', { class: 'flex items-center justify-between p-4' },
            h('div', { class: 'flex items-center gap-3 min-w-0' },
              h('span', { class: 'flex items-center justify-center w-9 h-9 rounded-lg bg-accent text-primary shrink-0', html: icons.file }),
              h('div', { class: 'min-w-0' }, h('div', { class: 'font-medium truncate' }, it.name || 'Converted file'), h('div', { class: 'text-xs text-muted-foreground truncate' }, 'from ' + (it.from || '')))),
            h('div', { class: 'text-xs text-muted-foreground shrink-0 ml-3' }, new Date(it.at).toLocaleString()))))
          : h('div', { class: 'card p-12 text-center' },
            h('div', { class: 'flex items-center justify-center w-14 h-14 rounded-full bg-accent text-primary mx-auto mb-4', html: icons.file }),
            h('p', { class: 'text-muted-foreground' }, 'No conversions yet.'),
            h('a', { href: '/convert', class: 'btn btn-primary mt-5' }, 'Convert a file', h('span', { html: icons.arrowRight })))),
      footer());
  }

  function viewSettings() {
    const row = (label, node) => h('div', { class: 'flex items-center justify-between py-3 border-b border-border last:border-0' }, h('span', { class: 'font-medium' }, label), node);
    return h('main', { class: 'flex-1' },
      h('div', { class: 'max-w-2xl mx-auto px-4 pt-14' },
        h('h1', { class: 'text-3xl font-extrabold mb-6 tracking-tight' }, 'Settings'),
        h('div', { class: 'card p-6' },
          row('Theme', h('div', { class: 'flex items-center gap-2' }, themeToggle(), h('span', { class: 'text-sm text-muted-foreground' }, getTheme() === 'dark' ? 'Dark' : 'Light'))),
          row('Auto-delete files', h('span', { class: 'badge !bg-success/15 !text-success !border-success/30' }, 'Enabled')),
          row('Local history', h('button', { class: 'btn btn-outline btn-sm', onclick: () => { localStorage.removeItem('ac_history'); alert('History cleared.'); } }, 'Clear')))),
      footer());
  }

  // ---------- Router ----------
  const VIEWS = {
    home: viewHome, converter: viewConverter, url: viewConverter, tool: viewTool,
    developer: viewDeveloper, batch: viewBatch, api: viewApi, pricing: viewPricing,
    static: viewStatic, dashboard: viewDashboard, settings: viewSettings,
  };
  const root = document.getElementById('app');
  root.appendChild(header());
  const view = (VIEWS[PAGE.view] || viewHome)();
  root.appendChild(view);
  if (PAGE.notFound) {
    const note = h('div', { class: 'fixed bottom-4 left-1/2 -translate-x-1/2 card px-4 py-2 text-sm text-amber-500 shadow-lg z-50 fade-in' }, `Page "${PAGE.notFound}" not found — showing home.`);
    document.body.appendChild(note);
    setTimeout(() => note.remove(), 5000);
  }
})();

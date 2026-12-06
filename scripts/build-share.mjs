/* Builds a single, self-contained HTML file of the homepage (English and Arabic) that can be shared and opened
   offline: the built page from out/ (run `npm run build` first) with its CSS, fonts, pictures and clips inlined,
   and the site's own behaviour and motion scripts (src/behaviors, src/scripts) bundled into one inline script on
   top of GSAP's and Lenis's own browser builds. Next.js's React scripts are left out, so the page is the server
   render plus our scripts; the quote form is shown but does not send (a note says so).

   Usage: node scripts/build-share.mjs   →   share/creative-screens.html, share/creative-screens-ar.html */
import fs from 'node:fs';
import path from 'node:path';
import { stripTypeScriptTypes } from 'node:module';

const OUT = 'out';
const DEST = 'share';
const PAGES = [
  { src: 'index.html', dest: 'creative-screens.html', locale: 'en', other: 'creative-screens-ar.html' },
  { src: 'ar/index.html', dest: 'creative-screens-ar.html', locale: 'ar', other: 'creative-screens.html' },
];
/* one cut of the workshop film for every screen (the 1080p and tall cuts would add 7 MB) */
const VIDEO_ALIAS = { '/video/workshop-1080.mp4': '/video/workshop-720.mp4', '/video/workshop-tall.mp4': '/video/workshop-720.mp4' };
/* font subsets the pages never use */
const SKIP_FONT = /cyrillic|vietnamese|greek/;
const MIME = { webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', svg: 'image/svg+xml', avif: 'image/avif', gif: 'image/gif', ico: 'image/x-icon', woff2: 'font/woff2', woff: 'font/woff', mp4: 'video/mp4' };
const ASSET = /\/[A-Za-z0-9_\-./]+\.(?:webp|png|jpe?g|svg|avif|gif|ico|woff2?|mp4)(?:\?[^"'\s,)]*)?(?=["'\s,)&]|$)/g;
const bare = (p) => p.split('?')[0];

if (!fs.existsSync(path.join(OUT, 'index.html'))) throw new Error('No build in out/: run `npm run build` first.');

const ext = (p) => p.split('.').pop().toLowerCase();
const dataUri = (file) => `data:${MIME[ext(file)]};base64,${fs.readFileSync(file).toString('base64')}`;
const cache = new Map();
/** an asset path on the site → a data: URI (null when it is not in the build) */
function inline(p) {
  const file = path.join(OUT, decodeURI(p));
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) return null;
  if (!cache.has(file)) cache.set(file, dataUri(file));
  return cache.get(file);
}

/* ------------------------------------------------------------------ the scripts: a tiny module bundler */
const EXTERNAL = {
  gsap: '{ gsap: window.gsap }',
  'gsap/ScrollTrigger': '{ ScrollTrigger: window.ScrollTrigger }',
  'gsap/SplitText': '{ SplitText: window.SplitText }',
  lenis: '{ default: window.Lenis }',
};
const SKIP_DYNAMIC = /\/(stage|journey|warehouse)\.js$/;   // 3D/diorama scenes: never on the agency pages

function resolve(from, spec) {
  if (spec in EXTERNAL) return spec;
  const base = spec.startsWith('@/') ? path.join('src', spec.slice(2)) : path.join(path.dirname(from), spec);
  for (const suffix of ['', '.ts', '.tsx', '.js', '/index.ts', '/index.js']) {
    const f = base + suffix;
    if (fs.existsSync(f) && fs.statSync(f).isFile()) return f.split(path.sep).join('/');
  }
  throw new Error(`Cannot resolve ${spec} from ${from}`);
}

const modules = new Map();
function addModule(file) {
  if (modules.has(file) || file in EXTERNAL) return;
  modules.set(file, null);
  let code = fs.readFileSync(file, 'utf8');
  if (/\.tsx?$/.test(file)) code = stripTypeScriptTypes(code, { mode: 'strip' });
  const exportsList = [];
  code = code.replace(/^import\s+([\s\S]*?)\s+from\s+['"]([^'"]+)['"];?/gm, (_, clause, spec) => {
    const id = resolve(file, spec); addModule(id);
    const parts = [];
    const named = clause.match(/\{([\s\S]*)\}/);
    const def = clause.replace(/\{[\s\S]*\}/, '').replace(/,/g, '').trim();
    if (def.startsWith('* as ')) parts.push(`const ${def.slice(5).trim()} = __req(${JSON.stringify(id)});`);
    else if (def) parts.push(`const ${def} = __req(${JSON.stringify(id)}).default;`);
    if (named) {
      const names = named[1].split(',').map((s) => s.trim()).filter(Boolean).filter((s) => !s.startsWith('type '))
        .map((s) => s.replace(/\s+as\s+/, ': '));
      if (names.length) parts.push(`const { ${names.join(', ')} } = __req(${JSON.stringify(id)});`);
    }
    return parts.join(' ');
  });
  code = code.replace(/^import\s+['"]([^'"]+)['"];?/gm, (_, spec) => { const id = resolve(file, spec); addModule(id); return `__req(${JSON.stringify(id)});`; });
  code = code.replace(/\bimport\(\s*['"]([^'"]+)['"]\s*\)/g, (_, spec) => {
    const id = resolve(file, spec);
    if (SKIP_DYNAMIC.test(id)) return `Promise.reject(new Error('not in the share build: ${spec}'))`;
    addModule(id);
    return `Promise.resolve().then(() => __req(${JSON.stringify(id)}))`;
  });
  code = code.replace(/^export\s+(async\s+function\*?|function\*?|const|let|var|class)\s+([A-Za-z_$][\w$]*)/gm, (_, kind, name) => { exportsList.push(name); return `${kind} ${name}`; });
  code = code.replace(/^export\s+default\s+(?:async\s+)?function\s+([A-Za-z_$][\w$]*)/gm, (m, name) => { exportsList.push(`default: ${name}`); return m.replace(/^export\s+default\s+/, ''); });
  code = code.replace(/^export\s*\{([^}]*)\};?/gm, (_, list) => {
    list.split(',').map((s) => s.trim()).filter(Boolean).forEach((s) => { const [a, b] = s.split(/\s+as\s+/); exportsList.push(b ? `${b}: ${a}` : a); });
    return '';
  });
  if (/^export\s/m.test(code)) throw new Error(`Unhandled export form in ${file}`);
  modules.set(file, `__defs[${JSON.stringify(file)}] = (exports) => {\n${code}\nObject.assign(exports, { ${exportsList.join(', ')} });\n};`);
}

const BEHAVIORS = ['loader', 'menu', 'ctaBar', 'heroVideo', 'toTop', 'slider'];
BEHAVIORS.forEach((b) => addModule(`src/behaviors/${b}.ts`));
addModule('src/scripts/light/dialogs.js');
addModule('src/scripts/motion.js');

const vendor = ['gsap/dist/gsap.min.js', 'gsap/dist/ScrollTrigger.min.js', 'gsap/dist/SplitText.min.js', 'lenis/dist/lenis.min.js']
  .map((f) => fs.readFileSync(path.join('node_modules', f), 'utf8').replace(/\/\/# sourceMappingURL=.*$/m, '')).join('\n;\n');

/** the page's start-up, as Behaviors.tsx runs it, plus small stand-ins for the two React client parts */
const startup = (locale) => `
const __ext = { ${Object.entries(EXTERNAL).map(([k, v]) => `${JSON.stringify(k)}: ${v}`).join(', ')} };
const __defs = {}, __cache = {};
const __req = (id) => {
  if (id in __ext) return __ext[id];
  if (!(id in __cache)) { __cache[id] = {}; __defs[id](__cache[id]); }
  return __cache[id];
};
${[...modules.values()].join('\n')}

/* the clips: one copy of each in the page, handed to the players as blob URLs */
document.querySelectorAll('script[data-share-media]').forEach((s) => {
  const bytes = Uint8Array.from(atob(s.textContent.trim()), (c) => c.charCodeAt(0));
  const url = URL.createObjectURL(new Blob([bytes], { type: s.dataset.type }));
  const token = 'share-media:' + s.dataset.shareMedia;
  document.querySelectorAll('*').forEach((el) => {
    for (const a of [...el.attributes]) if (a.value === token) el.setAttribute(a.name, url);
  });
});

__req('src/behaviors/loader.ts').initLoader();
${BEHAVIORS.slice(1).map((b) => `__req('src/behaviors/${b}.ts').init${b === 'slider' ? 'Sliders' : b[0].toUpperCase() + b.slice(1)}();`).join('\n')}
if (document.querySelector('[data-light]')) window.__lightDialogs = Promise.resolve(__req('src/scripts/light/dialogs.js').initDialogs());
__req('src/scripts/motion.js');

/* the client logos' pause button (ClientsToggle.tsx) */
document.querySelectorAll('.lclients__toggle').forEach((btn) => {
  const pause = btn.getAttribute('aria-label');
  const play = ${JSON.stringify(locale === 'ar' ? 'تشغيل شعارات العملاء' : 'Play the client logos')};
  btn.addEventListener('click', () => {
    const paused = btn.getAttribute('aria-pressed') !== 'true';
    btn.setAttribute('aria-pressed', String(paused));
    btn.setAttribute('aria-label', paused ? play : pause);
    btn.firstElementChild.textContent = paused ? '▶' : '❚❚';
    btn.closest('.lclients, [data-marquee]')?.classList.toggle('is-paused', paused);
  });
});

/* the quote form: a preview copy does not send */
document.querySelectorAll('form.qf').forEach((form) => {
  const note = document.createElement('p');
  note.className = 'qf__help';
  note.setAttribute('role', 'status');
  const say = () => { note.textContent = ${JSON.stringify(locale === 'ar' ? 'هذه نسخة للمعاينة: يُرسل النموذج من الموقع المباشر.' : 'This is a preview copy: the form sends from the live site.')}; };
  form.addEventListener('submit', (e) => { e.preventDefault(); say(); });
  form.querySelectorAll('.qf__send button').forEach((b) => b.addEventListener('click', say));
  (form.querySelector('.qf__send') ?? form).after(note);
});
`;

/* ------------------------------------------------------------------ the pages */
function inlineCss(href) {
  const file = path.join(OUT, href);
  let css = fs.readFileSync(file, 'utf8');
  css = css.replace(/@font-face\{[^}]*\}/g, (block) => (SKIP_FONT.test(block) ? '' : block));
  return css.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (m, _q, u) => {
    if (u.startsWith('data:') || u.startsWith('#')) return m;
    const site = u.startsWith('/') ? u : '/' + path.posix.normalize(path.posix.join(path.posix.dirname(href), u));
    const data = inline(site.split(/[?#]/)[0]);
    return data ? `url("${data}")` : m;
  });
}

/** a link to another page of the site → the matching section of this file, or the other language's file */
function relink(href, page) {
  if (!href.startsWith('/') || href.startsWith('//')) return href;
  const [p, hash] = href.split('#');
  const ar = p === '/ar' || p.startsWith('/ar/');
  const rest = ar ? p.slice(3) || '/' : p;
  if ((ar ? 'ar' : 'en') !== page.locale) return page.other + (hash ? `#${hash}` : '');
  if (hash) return `#${hash}`;
  const first = rest.split('/')[1] ?? '';
  return { '': '#main', services: '#services', work: '#work', about: '#ag-about-t' }[first] ?? '#main';
}

fs.mkdirSync(DEST, { recursive: true });
for (const page of PAGES) {
  let html = fs.readFileSync(path.join(OUT, page.src), 'utf8');
  // Next.js's own scripts and hints
  html = html.replace(/<script\b[^>]*\bsrc="[^"]*"[^>]*><\/script>/g, '');
  html = html.replace(/<script>\(?self\.__next_f[\s\S]*?<\/script>/g, '');
  html = html.replace(/<script id="_R_">[\s\S]*?<\/script>/g, '');
  html = html.replace(/<link rel="(?:preload|preconnect|canonical|alternate|modulepreload)"[^>]*\/?>/g, '');
  // stylesheets inline
  html = html.replace(/<link rel="stylesheet" href="([^"]+)"[^>]*\/?>/g, (_, href) => `<style>${inlineCss(href.split('?')[0])}</style>`);
  // clips: one copy each, at the end of the page
  const media = new Map();
  html = html.replace(ASSET, (m) => {
    const p = bare(m);
    if (ext(p) !== 'mp4') return m;
    const real = VIDEO_ALIAS[p] ?? p;
    if (!fs.existsSync(path.join(OUT, real))) return m;
    if (!media.has(real)) media.set(real, media.size);
    return `share-media:${media.get(real)}`;
  });
  // pictures, icons, the jobs data: inline
  html = html.replace(ASSET, (m) => inline(bare(m)) ?? m);
  html = html.replace(/href="(\/[^"]*)"/g, (_, h) => `href="${relink(h, page)}"`);
  html = html.replace(/<title>/, '<!-- A shareable copy of the Creative Screens homepage, built by scripts/build-share.mjs -->\n<title>');
  const mediaTags = [...media].map(([p, k]) => `<script type="application/octet-stream" data-share-media="${k}" data-type="video/mp4">${fs.readFileSync(path.join(OUT, p)).toString('base64')}</script>`).join('\n');
  // a function, not a string: the minified code holds "$`" and "$'", which a replacement string would expand;
  // and a "</script" inside a script would end the inline <script> early
  const safe = (js) => js.replace(/<\/(script)/gi, '<\\/$1');
  html = html.replace(/<\/body>/, () => `${mediaTags}\n<script>${safe(vendor)}</script>\n<script>(() => {${safe(startup(page.locale))}})();</script>\n</body>`);
  const out = path.join(DEST, page.dest);
  fs.writeFileSync(out, html);
  const left = html.match(/(?:src|href|srcSet|poster|data-src[\w-]*)="\/[^"]*"/g) ?? [];
  console.log(`${out}: ${(fs.statSync(out).size / 1048576).toFixed(1)} MB${left.length ? `; site paths left: ${[...new Set(left)].join(' ')}` : ''}`);
}

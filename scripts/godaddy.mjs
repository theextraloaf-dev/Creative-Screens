/* Packs the built site (out/) for GoDaddy Web Hosting (cPanel, Apache): the pages plus an .htaccess that does what
   vercel.json and public/_headers do elsewhere. Run through `npm run godaddy`, which builds first.
   Result: share/godaddy/site/ and share/godaddy/creative-screens-website.zip, to extract inside public_html. */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HOST = 'creativescreens.co';
const NOT_FOR_APACHE = new Set(['_headers', '_redirects']);

/** vercel.json's "/old/(.*)" redirects as Apache rules; "/old" alone is caught too. */
export function rewriteRules(redirects) {
  return redirects.map(({ source, destination }) => {
    const base = source.match(/^\/([a-z/-]+)\/\(\.\*\)$/)?.[1];
    if (!base) throw new Error(`No Apache rule for the redirect ${source}`);
    return `  RewriteRule ^${base}(/.*)?$ ${destination} [R=301,L]`;
  });
}

/** The lines under "/*" in public/_headers, as Apache headers. */
export function siteHeaders(text) {
  const lines = text.split(/\r?\n/);
  const from = lines.indexOf('/*') + 1;
  const to = lines.findIndex((l, i) => i >= from && !/^\s/.test(l));
  return lines.slice(from, to < 0 ? undefined : to).filter((l) => l.trim()).map((l) => {
    const [, name, value] = l.match(/^\s+([\w-]+):\s*(.+)$/);
    return `  Header always set ${name} "${value}"`;
  });
}

export function htaccess(redirects, headers) {
  return `# Creative Screens website, made by scripts/godaddy.mjs. Change it there, not here.
Options -Indexes
DirectoryIndex index.html
ErrorDocument 403 /404.html
ErrorDocument 404 /404.html
AddDefaultCharset utf-8

# file types an older server may not know (browsers refuse a wrongly named one)
<IfModule mod_mime.c>
  AddType image/avif .avif
  AddType image/webp .webp
  AddType image/svg+xml .svg
  AddType font/woff2 .woff2
  AddType font/woff .woff
  AddType video/mp4 .mp4
  AddType text/javascript .js
</IfModule>

<IfModule mod_rewrite.c>
  RewriteEngine On
  # GoDaddy checks this folder when it issues the padlock (SSL) certificate
  RewriteRule ^\\.well-known/ - [L]
  # one address, without www. http to https is cPanel's "Force HTTPS Redirect" switch, turned on once the padlock works
  RewriteCond %{HTTP_HOST} ^www\\.${HOST.replaceAll('.', '\\.')}$ [NC]
  RewriteRule ^ https://${HOST}%{REQUEST_URI} [R=301,L]
  # old addresses
${rewriteRules(redirects).join('\n')}
</IfModule>

<IfModule mod_headers.c>
${siteHeaders(headers).join('\n')}
  # pages are checked each visit, pictures and films kept a week, files with a changing name kept a year
  Header set Cache-Control "public, max-age=0, must-revalidate"
  <FilesMatch "\\.(avif|webp|png|jpe?g|svg|mp4|woff2?)$">
    Header set Cache-Control "public, max-age=604800"
  </FilesMatch>
  <If "%{REQUEST_URI} =~ m#^/_next/static/#">
    Header set Cache-Control "public, max-age=31536000, immutable"
  </If>
</IfModule>

<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/css text/plain text/javascript application/javascript application/xml image/svg+xml
</IfModule>
`;
}

function pack() {
  if (!fs.existsSync('out/index.html')) throw new Error('No built site in out/. Run npm run build first.');
  const dir = path.join('share', 'godaddy');
  const site = path.join(dir, 'site');
  const zip = path.resolve(dir, 'creative-screens-website.zip');
  fs.rmSync(site, { recursive: true, force: true });
  fs.rmSync(zip, { force: true });
  fs.cpSync('out', site, { recursive: true, filter: (from) => !NOT_FOR_APACHE.has(path.relative('out', from)) });
  const { redirects } = JSON.parse(fs.readFileSync('vercel.json', 'utf8'));
  fs.writeFileSync(path.join(site, '.htaccess'), htaccess(redirects, fs.readFileSync('public/_headers', 'utf8')));
  // bsdtar, part of Windows and macOS: writes a zip with forward slashes, which cPanel's Linux needs
  const tar = process.platform === 'win32' ? path.join(process.env.SystemRoot, 'System32', 'tar.exe') : 'bsdtar';
  execFileSync(tar, ['-a', '-c', '-f', zip, '-C', path.resolve(site), ...fs.readdirSync(site)]);
  const hidden = /<meta name="robots" content="noindex/.test(fs.readFileSync(path.join(site, 'index.html'), 'utf8'));
  process.stdout.write(`\n${zip} (${(fs.statSync(zip).size / 1e6).toFixed(0)} MB)\nGoogle: ${hidden ? 'hidden (noindex)' : 'OPEN'}\n`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) pack();

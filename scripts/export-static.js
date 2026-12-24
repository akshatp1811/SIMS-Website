/**
 * Writes a static copy of the public website for GitHub Pages, from the published content.
 * It has no CMS, forms or search. Usage: npm run build && npm run export:static
 * SITE_URL sets the address, for example https://user.github.io/repository
 */
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { createApp } from '../server/src/app.js';
import { root } from '../server/src/config.js';

const siteUrl = (process.env.SITE_URL || 'https://akshatp1811.github.io/SIMS-Website').replace(/\/+$/, '');
const base = new URL(siteUrl).pathname.replace(/\/$/, ''), out = join(root, 'dist-static');
const isFile = path => /^\/(media|assets-root)\/|^\/icon\.svg$/.test(path);
const app = await createApp({ config: { publicUrl: siteUrl, offline: true } });
const pages = new Set(['/']), files = new Set(['/icon.svg']);

/** Lists are filtered with a query on the server; here each filtered list becomes its own page. */
function address(value, from) {
  const url = new URL(value.replaceAll('&amp;', '&'), `http://site${from}`), path = url.pathname.replace(/(.)\/$/, '$1');
  if (isFile(path)) { files.add(path); return base + path; }
  const query = path === '/book-appointment' ? '' : [...url.searchParams].sort().map(([name, text]) => `${name}-${text}`).join('_').replace(/[^\w-]/g, '-');
  pages.add(path + (query ? url.search : ''));
  return `${base}${path === '/' ? '' : path}/${query && `${query}/`}${url.hash}`;
}
const save = async (path, body) => { const file = join(out, path); await mkdir(dirname(file), { recursive: true }); await writeFile(file, body); };
const convert = (html, from) => html
  .replace(/ (href|src)="([/?][^"]*)"/g, (all, name, value) => value.startsWith('//') ? all : ` ${name}="${address(value, from)}"`)
  .replace(/ (srcset|imagesrcset)="([^"]*)"/gi, (all, name, value) => ` ${name}="${value.replace(/(^|,\s*)(\/\S+)/g, (item, start, url) => start + address(url, from))}"`)
  .replace(new RegExp(`"${siteUrl}(/media/[^"]+)"`, 'g'), (all, path) => { files.add(path); return all; });

try {
  await rm(out, { recursive: true, force: true });
  for (const url of pages) {
    const response = await app.inject(url); if (response.statusCode !== 200) throw new Error(`${response.statusCode} ${url}`);
    const target = address(url, '/').slice(base.length); await save(`${target}index.html`, convert(response.body, url));
  }
  await save('404.html', convert((await app.inject('/page-not-found')).body, '/'));
  for (const path of files) {
    const response = await app.inject(path); if (response.statusCode !== 200) throw new Error(`${response.statusCode} ${path}`);
    if (!path.endsWith('.css')) { await save(path, response.rawPayload); continue; }
    await save(path, response.body.replace(/url\((["']?)([^)"']+)\1\)/g, (all, quote, value) => value.startsWith('data:') ? all : `url(${address(value, path)})`));
  }
  await save('.nojekyll', '');
  console.log(`${pages.size} pages and ${files.size} files written to dist-static for ${siteUrl}`);
} finally { await app.close(); }

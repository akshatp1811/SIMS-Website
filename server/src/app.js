import Fastify from 'fastify';
import cookie from '@fastify/cookie';
import multipart from '@fastify/multipart';
import rateLimit from '@fastify/rate-limit';
import staticFiles from '@fastify/static';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { loadConfig, root } from './config.js';
import { openDatabase } from './db.js';
import { authenticate } from './auth.js';
import { createContentStore } from './content.js';
import { createMediaStore } from './media.js';
import { registerAdminApi } from './admin-api.js';
import { readEnquiry, storeEnquiry } from './forms.js';
import { seedIfEmpty } from './seed.js';

export async function createApp(options = {}) {
  const config = { ...loadConfig(), ...options.config };
  const db = openDatabase(config.dataDir);
  const content = createContentStore(db);
  const media = createMediaStore(db, config.dataDir, content, config.mediaQuotaBytes);
  await mkdir(media.dir, { recursive: true });
  if (await seedIfEmpty(db, media, content)) options.logger && console.log('Empty database: starter content added.');

  const dist = join(root, 'dist'), renderer = join(dist, 'ssr/entry.js'), manifestFile = join(dist, 'site/.vite/manifest.json');
  if (!existsSync(renderer) || !existsSync(manifestFile)) throw new Error('The website has not been built. Run: npm run build');
  let loaded = null;
  // Development reloads the renderer after each rebuild; production loads it once.
  async function getRenderer() {
    const stamp = config.production && loaded ? loaded.stamp : Math.max(statSync(renderer).mtimeMs, statSync(manifestFile).mtimeMs);
    if (!loaded || loaded.stamp !== stamp) {
      const manifest = JSON.parse(readFileSync(manifestFile, 'utf8')); const entry = Object.values(manifest).find(item => item.isEntry);
      loaded = { stamp, module: await import(`${pathToFileURL(renderer).href}?v=${stamp}`), assets: { script: `/assets-root/${entry.file}`, styles: (entry.css || []).map(file => `/assets-root/${file}`), fonts: Object.values(manifest).filter(item => /latin-wght-normal.*\.woff2$/.test(item.file) && !/latin-ext/.test(item.file)).map(item => `/assets-root/${item.file}`) } };
    }
    return loaded;
  }
  await getRenderer();

  const app = Fastify({ logger: options.logger ?? false, bodyLimit: 2 * 1024 * 1024, trustProxy: config.trustProxy, routerOptions: { ignoreTrailingSlash: true } });
  app.decorate('db', db); app.decorate('content', content);
  app.addHook('onClose', async () => db.close());
  await app.register(cookie);
  await app.register(multipart);
  await app.register(rateLimit, { global: false });
  app.addContentTypeParser('application/x-www-form-urlencoded', { parseAs: 'string', bodyLimit: 32 * 1024 }, (request, text, done) => done(null, Object.fromEntries(new URLSearchParams(text))));

  const csp = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; frame-src 'self' https://www.google.com https://www.youtube-nocookie.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'";
  app.addHook('onRequest', async (request, reply) => {
    reply.headers({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Frame-Options': 'SAMEORIGIN', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()', 'Content-Security-Policy': csp });
    if (config.publicUrl.startsWith('https:')) reply.header('Strict-Transport-Security', 'max-age=31536000');
    if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method) && request.headers.origin) {
      let host = ''; try { host = new URL(request.headers.origin).host; } catch { /* rejected below */ }
      if (host !== request.headers.host && request.headers.origin !== new URL(config.publicUrl).origin) return reply.code(403).send({ error: 'This request came from another website' });
    }
  });

  const immutable = 'public, max-age=31536000, immutable';
  await app.register(staticFiles, { root: join(dist, 'site'), prefix: '/assets-root/', preCompressed: true, index: false, cacheControl: false, setHeaders: reply => reply.header('Cache-Control', immutable) });
  await app.register(staticFiles, { root: join(dist, 'admin/assets'), prefix: '/admin/assets/', decorateReply: false, preCompressed: true, index: false, cacheControl: false, setHeaders: reply => reply.header('Cache-Control', immutable) });
  await app.register(staticFiles, { root: media.dir, prefix: '/media/', decorateReply: false, index: false, cacheControl: false, setHeaders: reply => reply.header('Cache-Control', immutable) });

  registerAdminApi(app, { db, content, media, config });
  const adminPage = async (request, reply) => reply.header('Cache-Control', 'no-store').header('X-Robots-Tag', 'noindex').type('text/html').send(readFileSync(join(dist, 'admin/index.html')));
  app.get('/admin', adminPage); app.get('/admin/*', adminPage);

  app.get('/health', async () => { db.prepare('SELECT 1').get(); return { ok: true }; });
  app.get('/robots.txt', async (request, reply) => {
    reply.type('text/plain');
    return content.snapshot().live ? `User-agent: *\nDisallow: /admin\nDisallow: /search\nSitemap: ${config.publicUrl}/sitemap.xml\n` : 'User-agent: *\nDisallow: /\n';
  });
  app.get('/sitemap.xml', async (request, reply) => {
    const { module } = await getRenderer(); const xml = text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const urls = module.sitemap(content.snapshot()).map(({ url, updatedAt }) => `<url><loc>${xml(config.publicUrl + url)}</loc><lastmod>${updatedAt.slice(0, 10)}</lastmod></url>`).join('');
    return reply.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`);
  });
  app.get('/favicon.ico', async (request, reply) => reply.redirect((await getRenderer()).module.favicon ? '/icon.svg' : '/', 302));
  app.get('/icon.svg', async (request, reply) => reply.type('image/svg+xml').header('Cache-Control', 'public, max-age=86400').send((await getRenderer()).module.favicon));
  app.get('/api/search', { config: { rateLimit: { max: 120, timeWindow: '1 minute' } } }, async (request, reply) => {
    const { module } = await getRenderer(); reply.header('Cache-Control', 'public, max-age=60');
    return module.search(content.snapshot(), String(request.query.q || '').slice(0, 80)).slice(0, 8).map(({ title, url, kind }) => ({ title, url, kind }));
  });

  async function sendPage(request, reply, extra = {}) {
    const { module, assets } = await getRenderer();
    const preview = 'preview' in request.query && !!authenticate(db, request);
    const path = decodePath(request.url.split('?')[0]);
    const page = module.render({ site: content.snapshot(preview), path, query: request.query, assets, publicUrl: config.publicUrl, offline: !!config.offline, ...extra });
    if (page.status === 404 && !preview) { const target = content.redirectFor(path); if (target) return reply.redirect(target, 301); }
    reply.code(extra.status || page.status).type('text/html; charset=utf-8').header('Vary', 'Accept-Encoding');
    if (preview || extra.form || request.query.sent) reply.header('Cache-Control', 'no-store');
    else {
      const etag = `"${createHash('sha1').update(page.html).digest('base64url')}"`;
      reply.header('Cache-Control', 'public, max-age=0, must-revalidate').header('ETag', etag);
      if (request.headers['if-none-match']?.replace(/^W\//, '') === etag) return reply.code(304).send();
    }
    return /\bgzip\b/.test(request.headers['accept-encoding'] || '') ? reply.header('Content-Encoding', 'gzip').send(gzipSync(page.html)) : reply.send(page.html);
  }

  app.post('/enquiry', { config: { rateLimit: { max: 8, timeWindow: '10 minutes' } } }, async (request, reply) => {
    const body = request.body && typeof request.body === 'object' ? request.body : {};
    const site = content.snapshot(); const back = /^\/(?!\/)[\w/-]*$/.test(body.from || '') ? body.from : '/contact';
    // "website" is hidden from people; only automated senders fill it in.
    if (body.website) return reply.redirect(`${back}?sent=1#form`, 303);
    const form = readEnquiry(body, site);
    if (!form.ok) return sendPageAt(back, request, reply, { form, status: 422 });
    storeEnquiry(db, form.values, site);
    return reply.redirect(`${back}?sent=1#form`, 303);
  });
  const sendPageAt = (path, request, reply, extra) => sendPage({ url: path, query: {}, headers: request.headers, cookies: request.cookies }, reply, extra);

  app.get('/*', (request, reply) => sendPage(request, reply));
  app.setNotFoundHandler((request, reply) => request.method === 'GET' && !request.url.startsWith('/api/') && !/^\/(media|assets-root|admin\/assets)\//.test(request.url) ? sendPage(request, reply) : reply.code(404).send({ error: 'Not found' }));

  app.setErrorHandler((error, request, reply) => {
    const code = error.statusCode || 500;
    if (code >= 500) request.log.error(error);
    const wantsPage = !request.url.startsWith('/api/');
    const message = code >= 500 ? 'Something went wrong on our side. Try again in a moment.' : code === 429 && wantsPage ? 'You have sent several messages in a short time. Please call us, or try again in ten minutes.' : error.validation ? 'Some of the information sent was not valid.' : error.message;
    if (wantsPage) return reply.code(code).type('text/html; charset=utf-8').send(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${code}</title><body style="font:18px/1.6 system-ui;max-width:34rem;margin:15vh auto;padding:0 1.5rem;color:#17332f"><h1 style="font-size:1.6rem">This page is unavailable</h1><p>${message.replace(/[<&]/g, '')}</p><p><a href="/" style="color:#00594f">Go to the homepage</a></p>`);
    reply.code(code).send({ error: message, ...(error.details ? { details: error.details } : {}) });
  });
  return app;
}
function decodePath(path) { try { path = decodeURIComponent(path); } catch { return '/_invalid'; } return path.length > 1 ? path.replace(/\/+$/, '') || '/' : path; }

// Runs against a temporary database: npm run build, then npm test
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { createApp } from '../src/app.js';
import { cleanHtml } from '../../shared/html.js';

let app, dir, owner; const password = 'a-long-test-passphrase';
const call = (session, method, url, payload) => app.inject({ method, url: `/api/admin${url}`, payload, headers: { ...(session ? { cookie: session.cookie, 'x-csrf-token': session.csrf } : {}) } });
const signIn = async (url, payload) => { const response = await app.inject({ method: 'POST', url: `/api/admin/auth/${url}`, payload }); assert.equal(response.statusCode, 200, response.body); return { cookie: response.headers['set-cookie'].split(';')[0], csrf: response.json().csrf }; };
const page = async (url, headers) => { const response = await app.inject({ url, headers }); return { status: response.statusCode, html: response.body, headers: response.headers }; };
const edit = async (type, id, change, publish = true, extra = {}) => { const doc = (await call(owner, 'GET', `/docs/${type}/${id}`)).json(); return call(owner, 'PUT', `/docs/${type}/${id}`, { data: { ...doc.data, ...change }, version: doc.version, publish, ...extra }); };
const upload = (buffer, name = 'photo.png', url = '/media') => { const mark = 'xxBOUNDARYxx'; return app.inject({ method: 'POST', url: `/api/admin${url}`, headers: { cookie: owner.cookie, 'x-csrf-token': owner.csrf, 'content-type': `multipart/form-data; boundary=${mark}` }, payload: Buffer.concat([Buffer.from(`--${mark}\r\nContent-Disposition: form-data; name="file"; filename="${name}"\r\nContent-Type: image/png\r\n\r\n`), buffer, Buffer.from(`\r\n--${mark}--\r\n`)]) }); };

before(async () => { dir = await mkdtemp(join(tmpdir(), 'hospital-')); app = await createApp({ config: { dataDir: dir, production: false, publicUrl: 'http://localhost:4000', setupToken: '' } }); owner = await signIn('setup', { name: 'Owner', email: 'owner@example.com', password }); });
after(async () => { await app.close(); await rm(dir, { recursive: true, force: true }); });

test('every internal link on the website works', async () => {
  const seen = new Set(['/']), queue = ['/']; const broken = [];
  while (queue.length) {
    const url = queue.pop(), result = await page(url); if (result.status !== 200) broken.push(`${result.status} ${url}`);
    if (!result.headers['content-type']?.includes('text/html')) continue;
    const ids = new Set([...result.html.matchAll(/ id="([^"]+)"/g)].map(match => match[1]));
    for (const [, raw] of result.html.matchAll(/(?:href|src)="(\/[^"]*|#[^"]*)"/g)) { const link = raw.replaceAll('&amp;', '&'), [path, hash] = link.split('#'); if (!path) { if (hash && !ids.has(hash)) broken.push(`${url} has no #${hash}`); } else if (!seen.has(path)) { seen.add(path); queue.push(path); } }
  }
  assert.deepEqual(broken, []); assert.ok(seen.size > 80, `only ${seen.size} links`);
});
test('the CMS refuses visitors, missing CSRF tokens and other origins', async () => {
  for (const [method, url] of [['GET', '/docs/pages'], ['GET', '/enquiries'], ['GET', '/media'], ['GET', '/users'], ['POST', '/docs/doctors'], ['DELETE', '/docs/doctors/x']]) assert.equal((await call(null, method, url)).statusCode, 401, url);
  assert.equal((await call({ cookie: owner.cookie, csrf: 'wrong' }, 'POST', '/docs/doctors', {})).statusCode, 403);
  assert.equal((await app.inject({ method: 'POST', url: '/enquiry', headers: { origin: 'https://evil.example', host: 'localhost' }, payload: {} })).statusCode, 403);
  assert.equal((await app.inject({ method: 'POST', url: '/api/admin/auth/setup', payload: { name: 'X', email: 'x@example.com', password } })).statusCode, 403);
  assert.equal((await app.inject({ method: 'POST', url: '/api/admin/auth/login', payload: { email: 'owner@example.com', password: 'wrong' } })).statusCode, 401);
});
test('drafts stay private until published, then appear without a rebuild', async () => {
  const doc = (await call(owner, 'POST', '/docs/doctors', { data: { name: 'Dr. Test Person' } })).json(); assert.equal(doc.data.slug, 'dr-test-person');
  assert.equal((await call(owner, 'PUT', `/docs/doctors/${doc.id}`, { data: doc.data, version: doc.version, publish: true })).statusCode, 400, 'required fields are enforced');
  assert.equal((await edit('doctors', doc.id, { designation: 'Consultant', departments: ['cardiology'] }, false)).statusCode, 200);
  assert.equal((await page('/doctors/dr-test-person')).status, 404); assert.equal((await page('/doctors/dr-test-person?preview=1')).status, 404); assert.equal((await page('/doctors/dr-test-person?preview=1', { cookie: owner.cookie })).status, 200);
  assert.equal((await edit('doctors', doc.id, {})).statusCode, 200); assert.match((await page('/departments/cardiology')).html, /Dr\. Test Person/);
  assert.equal((await edit('doctors', doc.id, { slug: 'dr-renamed' })).statusCode, 200); const moved = await page('/doctors/dr-test-person'); assert.equal(moved.status, 301); assert.equal(moved.headers.location, '/doctors/dr-renamed');
  assert.equal((await call(owner, 'PUT', `/docs/doctors/${doc.id}`, { data: doc.data, version: 1, publish: false })).statusCode, 409, 'stale edits are refused');
  assert.equal((await call(owner, 'POST', `/docs/doctors/${doc.id}/unpublish`)).statusCode, 200); assert.equal((await page('/doctors/dr-renamed')).status, 404);
  assert.equal((await call(owner, 'DELETE', `/docs/doctors/${doc.id}`)).statusCode, 200);
});
test('homepage sections can be changed, hidden and reordered', async () => {
  const home = (await call(owner, 'GET', '/docs/pages/home')).json(), sections = home.data.sections; sections[0].data.heading = 'A new heading <b>here</b>'; sections.find(item => item.type === 'centres').hidden = true; sections[0].data.stats[0].value = '42';
  assert.equal((await edit('pages', 'home', { sections: [sections[0], ...sections.slice(1).reverse()] })).statusCode, 200); const { html } = await page('/');
  assert.match(html, /A new heading &lt;b&gt;here&lt;\/b&gt;/); assert.doesNotMatch(html, /class="compacts"/); assert.match(html, /<dd>42<\/dd>/); assert.ok(html.indexOf('class="stories"') < html.indexOf('class="faces"'));
  const revisions = (await call(owner, 'GET', '/docs/pages/home/revisions')).json(); assert.equal(revisions.length, 1);
});
test('departments in use cannot be deleted, and unused links are cleaned up', async () => {
  assert.equal((await call(owner, 'DELETE', '/docs/departments/cardiology')).statusCode, 409); assert.equal((await call(owner, 'DELETE', '/docs/pages/about')).statusCode, 400);
  assert.equal((await call(owner, 'DELETE', '/docs/departments/paediatrics')).statusCode, 200); assert.deepEqual((await call(owner, 'GET', '/docs/doctors/sample-paediatrician')).json().data.departments, []); assert.equal((await page('/doctors')).status, 200);
});
test('photographs are checked, resized, replaced in place and protected while in use', async () => {
  assert.equal((await upload(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>1</script></svg>'), 'a.svg')).statusCode, 400); assert.equal((await upload(Buffer.from('not an image'))).statusCode, 400);
  const make = (width, color) => sharp({ create: { width, height: 800, channels: 3, background: color } }).png().toBuffer(); const added = await upload(await make(1200, '#00594f')); assert.equal(added.statusCode, 200, added.body); const item = added.json();
  const file = await app.inject({ url: item.url }); assert.equal(file.headers['content-type'], 'image/webp'); assert.match(file.headers['cache-control'], /immutable/);
  assert.equal((await edit('departments', 'cardiology', { image: item.id })).statusCode, 200); assert.equal((await call(owner, 'DELETE', `/media/${item.id}`)).statusCode, 409);
  const replaced = (await upload(await make(1000, '#a8261c'), 'b.png', `/media/${item.id}/replace`)).json(); assert.equal(replaced.id, item.id); assert.notEqual(replaced.url, item.url); assert.ok((await page('/departments/cardiology')).html.includes(`/media/${item.id}/2/`));
  assert.equal((await edit('departments', 'cardiology', { image: 'missing' })).statusCode, 400);
  assert.equal((await edit('departments', 'cardiology', { image: 'consultation' })).statusCode, 200); assert.equal((await call(owner, 'DELETE', `/media/${item.id}`)).statusCode, 200); assert.equal((await app.inject({ url: replaced.url })).statusCode, 404);
});
test('enquiries are validated, stored and visible only in the CMS', async () => {
  const send = fields => app.inject({ method: 'POST', url: '/enquiry', headers: { 'content-type': 'application/x-www-form-urlencoded' }, payload: new URLSearchParams({ kind: 'appointment', from: '/book-appointment', ...fields }).toString() });
  const bad = await send({ name: 'A"><script>', phone: '12', date: '2001-01-01' }); assert.equal(bad.statusCode, 422); assert.match(bad.body, /at least 10 digits/); assert.match(bad.body, /today or a later date/); assert.doesNotMatch(bad.body, /A"><script>/);
  const good = await send({ name: 'Test Visitor', phone: '+91 98765 43210', department: 'cardiology', message: 'Hello', consent: 'yes' }); assert.equal(good.statusCode, 303); assert.equal(good.headers.location, '/book-appointment?sent=1#form');
  await send({ name: 'Bot', phone: '9876543210', consent: 'yes', website: 'spam' }); assert.equal((await send({ name: 'Open Redirect', phone: '1', from: '//evil.example' })).statusCode, 422);
  const { items, total } = (await call(owner, 'GET', '/enquiries?status=new')).json(); assert.equal(total, 1); assert.equal(items[0].department, 'Cardiology'); assert.equal((await call(owner, 'PATCH', `/enquiries/${items[0].id}`, { status: 'closed', note: 'Called' })).json().status, 'closed');
});
test('editors cannot manage accounts, and removed accounts lose access', async () => {
  const added = await call(owner, 'POST', '/users', { name: 'Editor', email: 'editor@example.com', password, role: 'editor' }); assert.equal(added.statusCode, 200); const editor = await signIn('login', { email: 'editor@example.com', password });
  assert.equal((await call(editor, 'GET', '/docs/pages')).statusCode, 200); assert.equal((await call(editor, 'GET', '/users')).statusCode, 403); assert.equal((await call(editor, 'POST', '/users', { name: 'x', email: 'x@example.com', password, role: 'owner' })).statusCode, 403);
  await call(owner, 'PATCH', `/users/${added.json().id}`, { disabled: true }); assert.equal((await call(editor, 'GET', '/docs/pages')).statusCode, 401);
});
test('formatted text cannot carry scripts', () => {
  for (const attack of ['<script>alert(1)</script>', '<img src=x onerror=alert(1)>', '<a href="javascript:alert(1)">x</a>', '<a href="java&#115;cript:alert(1)">x</a>', '<p onclick=alert(1)>x</p>', '<svg><script>1</script></svg>', '<<script>script>alert(1)<</script>/script>', '<a href="//evil.example">x</a>', '<iframe src="https://evil.example">']) assert.doesNotMatch(cleanHtml(attack), /<(?!\/?(p|a|strong|em)\b)|<[^>]*(on\w+=|javascript:|\/\/evil)/i, attack);
  assert.equal(cleanHtml('<p>Fish &amp; chips &lt;b&gt; <b>bold</b> <a href="/contact" onclick="x">go</a></p>'), '<p>Fish &amp; chips &lt;b&gt; <strong>bold</strong> <a href="/contact">go</a></p>'); const once = cleanHtml('<div>a<ul><li>b</ul>'); assert.equal(cleanHtml(once), once);
});
test('going live hides sample content and starter contact details', async () => {
  assert.equal((await page('/robots.txt')).html, 'User-agent: *\nDisallow: /\n'); assert.match((await page('/')).html, /noindex/); assert.equal((await edit('settings', 'settings', { siteMode: 'live', name: 'Hospital Name' })).statusCode, 400, 'a real name is needed first');
  assert.equal((await edit('settings', 'settings', { siteMode: 'live', name: 'Test & Sons Hospital' })).statusCode, 200);
  for (const url of ['/', '/doctors', '/patient-stories', '/departments', '/gallery', '/about', '/contact', '/treatments', '/facilities', '/book-appointment']) { const { status, html } = await page(url); assert.equal(status, 200, url); assert.doesNotMatch(html, /class="sample"|Dr\. |150\+|Kavita|000 000|info@example\.com|\{hospital\}|noindex/, url); }
  assert.equal((await page('/doctors/sample-cardiologist')).status, 404); assert.match((await page('/about')).html, /Test &amp; Sons Hospital brings/); assert.match((await page('/robots.txt')).html, /Sitemap/); assert.doesNotMatch((await page('/sitemap.xml')).html, /sample/);
});

import { hashPassword, verifyPassword, passwordProblem, createSession, describe, authenticate, csrfMatches, cookieName } from './auth.js';
import { ContentError } from './content.js';
import { uploadLimit } from './media.js';
import { now, audit } from './db.js';
import { placeholders } from '../../shared/schema.js';

const emailPattern = '^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$';
const body = (properties, required = Object.keys(properties)) => ({ schema: { body: { type: 'object', additionalProperties: false, properties, required } } });
const string = (max, extra) => ({ type: 'string', maxLength: max, ...extra });

export function registerAdminApi(app, { db, content, media, config }) {
  const secure = config.production && config.publicUrl.startsWith('https:');
  const limited = (max, timeWindow = '15 minutes') => ({ config: { rateLimit: { max, timeWindow } } });
  const noUsers = () => !db.prepare('SELECT 1 FROM users LIMIT 1').get();
  const isLocal = request => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(request.ip);
  // The first account can be made on this computer in development, or with SETUP_TOKEN in production.
  const setupMode = request => !noUsers() ? null : config.setupToken ? 'token' : !config.production && isLocal(request) ? 'open' : null;

  app.register(async api => {
    api.addHook('onRequest', async (request, reply) => {
      reply.header('Cache-Control', 'no-store');
      request.session = authenticate(db, request);
      if (request.routeOptions.config?.open) return;
      if (!request.session) throw new ContentError(401, 'Please sign in');
      if (!['GET', 'HEAD'].includes(request.method) && !csrfMatches(request.session, request.headers['x-csrf-token'])) throw new ContentError(403, 'Your session has changed. Reload the page.');
      if (request.routeOptions.config?.owner && request.session.role !== 'owner') throw new ContentError(403, 'Only an owner can do this');
    });
    const user = request => request.session.user_id;

    // Sign-in
    api.get('/auth/status', { config: { open: true } }, async request => ({ setup: setupMode(request), session: request.session && describe(request.session) }));
    api.post('/auth/setup', { config: { open: true, rateLimit: { max: 5, timeWindow: '15 minutes' } }, ...body({ name: string(100, { minLength: 1 }), email: string(160, { pattern: emailPattern }), password: string(200), token: string(300) }, ['name', 'email', 'password']) }, async (request, reply) => {
      const mode = setupMode(request);
      if (!mode) throw new ContentError(403, 'Setup is not available');
      if (mode === 'token' && request.body.token !== config.setupToken) throw new ContentError(403, 'That setup code is not correct');
      const problem = passwordProblem(request.body.password); if (problem) throw new ContentError(400, problem);
      const password = await hashPassword(request.body.password);
      if (!noUsers()) throw new ContentError(403, 'Setup is not available');
      const { lastInsertRowid: id } = db.prepare("INSERT INTO users(name,email,password,role,created_at) VALUES(?,?,?,'owner',?)").run(request.body.name.trim(), request.body.email.trim(), password, now());
      audit(db, id, 'Created the owner account');
      return createSession(db, db.prepare('SELECT * FROM users WHERE id=?').get(id), reply, secure);
    });
    const failures = new Map();
    api.post('/auth/login', { config: { open: true, rateLimit: { max: 20, timeWindow: '15 minutes' } }, ...body({ email: string(160), password: string(200) }) }, async (request, reply) => {
      const email = request.body.email.trim().toLowerCase(); const record = failures.get(email);
      if (record && record.count >= 8 && record.until > Date.now()) throw new ContentError(429, 'Too many attempts. Wait 15 minutes, then try again.');
      const account = db.prepare('SELECT * FROM users WHERE email=? AND disabled=0').get(email);
      if (!await verifyPassword(request.body.password, account?.password)) {
        if (failures.size > 5000) failures.clear();
        failures.set(email, { count: (record?.until > Date.now() ? record.count : 0) + 1, until: Date.now() + 15 * 60_000 });
        throw new ContentError(401, 'The email or password is not correct');
      }
      failures.delete(email);
      db.prepare('UPDATE users SET last_login_at=? WHERE id=?').run(now(), account.id); audit(db, account.id, 'Signed in');
      return createSession(db, account, reply, secure);
    });
    api.post('/auth/logout', async (request, reply) => { db.prepare('DELETE FROM sessions WHERE token=?').run(request.session.token); reply.clearCookie(cookieName, { path: '/' }); return { ok: true }; });
    api.post('/auth/password', { ...limited(10), ...body({ current: string(200), password: string(200) }) }, async (request, reply) => {
      const account = db.prepare('SELECT * FROM users WHERE id=?').get(user(request));
      if (!await verifyPassword(request.body.current, account.password)) throw new ContentError(400, 'Your current password is not correct');
      const problem = passwordProblem(request.body.password); if (problem) throw new ContentError(400, problem);
      const password = await hashPassword(request.body.password);
      db.prepare('UPDATE users SET password=? WHERE id=?').run(password, account.id); db.prepare('DELETE FROM sessions WHERE user_id=?').run(account.id);
      audit(db, account.id, 'Changed their password'); return createSession(db, account, reply, secure);
    });

    // Content
    api.get('/docs/:type', async request => content.list(request.params.type));
    api.get('/docs/:type/:id', async request => content.read(request.params.type, request.params.id));
    api.post('/docs/:type', body({ data: { type: 'object' } }, []), async request => content.create(request.params.type, request.body.data || {}, user(request)));
    api.put('/docs/:type/:id', body({ data: { type: 'object' }, version: { type: 'integer' }, publish: { type: 'boolean' }, sample: { type: 'boolean' } }, ['data', 'version', 'publish']), async request => content.save(request.params.type, request.params.id, request.body, user(request)));
    api.post('/docs/:type/:id/duplicate', async request => content.duplicate(request.params.type, request.params.id, user(request)));
    api.post('/docs/:type/:id/unpublish', async request => content.unpublish(request.params.type, request.params.id, user(request)));
    api.delete('/docs/:type/:id', async request => { content.remove(request.params.type, request.params.id, user(request)); return { ok: true }; });
    api.get('/docs/:type/:id/usage', async request => content.usage(request.params.id, ['ref', 'refs']));
    api.post('/order/:type', body({ ids: { type: 'array', maxItems: 2000, items: string(64) } }), async request => { content.reorder(request.params.type, request.body.ids, user(request)); return { ok: true }; });
    api.get('/docs/:type/:id/revisions', async request => content.revisions(request.params.type, request.params.id));
    api.get('/docs/:type/:id/revisions/:revision', async request => content.revision(request.params.type, request.params.id, Number(request.params.revision)));

    // Media
    const file = async request => {
      const part = await request.file({ limits: { fileSize: uploadLimit, files: 1 } });
      if (!part) throw new ContentError(400, 'Choose a file to upload');
      try { return { buffer: await part.toBuffer(), name: part.filename }; } catch (error) { if (error.code === 'FST_REQ_FILE_TOO_LARGE') throw new ContentError(413, 'That image is larger than 15 MB. Export a smaller copy and try again.'); throw error; }
    };
    api.get('/media', async () => media.list());
    api.post('/media', async request => { const { buffer, name } = await file(request); const folder = String(request.query.folder || '').slice(0, 60); return media.add(buffer, { name: name.replace(/\.[^.]+$/, ''), folder }, user(request)); });
    api.post('/media/:id/replace', async request => media.replace(request.params.id, (await file(request)).buffer, user(request)));
    api.patch('/media/:id', body({ name: string(200, { minLength: 1 }), alt: string(300), folder: string(60), focusX: { type: 'number', minimum: 0, maximum: 100 }, focusY: { type: 'number', minimum: 0, maximum: 100 } }, []), async request => media.update(request.params.id, request.body, user(request)));
    api.get('/media/:id/usage', async request => media.usage(request.params.id));
    api.delete('/media/:id', async request => { await media.remove(request.params.id, user(request)); return { ok: true }; });

    // Enquiries
    api.get('/enquiries', async request => {
      const status = ['new', 'contacted', 'closed'].includes(request.query.status) ? request.query.status : null; const page = Math.max(1, Number(request.query.page) || 1), size = 30;
      const where = status ? 'WHERE status=?' : '', args = status ? [status] : [];
      return { items: db.prepare(`SELECT * FROM enquiries ${where} ORDER BY id DESC LIMIT ? OFFSET ?`).all(...args, size, (page - 1) * size), total: db.prepare(`SELECT COUNT(*) AS n FROM enquiries ${where}`).get(...args).n, page, size };
    });
    api.patch('/enquiries/:id', body({ status: { type: 'string', enum: ['new', 'contacted', 'closed'] }, note: string(2000) }, []), async request => {
      const item = db.prepare('SELECT * FROM enquiries WHERE id=?').get(request.params.id); if (!item) throw new ContentError(404, 'That enquiry no longer exists');
      db.prepare('UPDATE enquiries SET status=?,note=? WHERE id=?').run(request.body.status ?? item.status, request.body.note ?? item.note, item.id);
      audit(db, user(request), `Updated enquiry ${item.id}`); return db.prepare('SELECT * FROM enquiries WHERE id=?').get(item.id);
    });
    api.delete('/enquiries/:id', async request => { db.prepare('DELETE FROM enquiries WHERE id=?').run(request.params.id); audit(db, user(request), `Deleted enquiry ${request.params.id}`); return { ok: true }; });

    // Overview
    api.get('/overview', async () => {
      const site = content.snapshot(); const { settings } = site;
      const real = name => !!settings[name] && settings[name] !== placeholders[name];
      const count = sql => db.prepare(sql).get().n;
      return {
        live: site.live, name: settings.name, newEnquiries: count("SELECT COUNT(*) AS n FROM enquiries WHERE status='new'"), samples: db.prepare('SELECT type,COUNT(*) AS n FROM documents WHERE sample=1 GROUP BY type').all(), drafts: db.prepare('SELECT type,id,draft FROM documents WHERE published IS NULL OR published<>draft ORDER BY updated_at DESC LIMIT 8').all().map(row => { const data = JSON.parse(row.draft); return { type: row.type, id: row.id, title: data.name || data.title || 'Untitled' }; }),
        checks: [
          { done: real('name'), label: 'Enter the hospital name', to: 'settings' }, { done: !!settings.logo, label: 'Upload the logo', to: 'settings' },
          { done: real('phone') && real('emergencyPhone'), label: 'Add the main and emergency phone numbers', to: 'settings' }, { done: real('address') && real('email'), label: 'Add the address and email', to: 'settings' },
          { done: site.doctors.some(doctor => !doctor.sample), label: 'Publish your first doctor profile', to: 'doctors' }, { done: count('SELECT COUNT(*) AS n FROM media WHERE placeholder=1') === 0, label: 'Replace the placeholder photographs', to: 'media' },
          { done: count('SELECT COUNT(*) AS n FROM documents WHERE sample=1') === 0, label: 'Replace or confirm the items marked as sample', to: 'departments' }, { done: site.live, label: 'Set the website status to Live', to: 'settings' }
        ],
        activity: db.prepare('SELECT a.action,a.created_at AS createdAt,u.name FROM audit a LEFT JOIN users u ON u.id=a.user_id ORDER BY a.id DESC LIMIT 12').all()
      };
    });

    // Team
    const owner = { owner: true };
    const publicUser = row => ({ id: row.id, name: row.name, email: row.email, role: row.role, disabled: !!row.disabled, lastLoginAt: row.last_login_at });
    api.get('/users', { config: owner }, async () => db.prepare('SELECT * FROM users ORDER BY id').all().map(publicUser));
    api.post('/users', { config: owner, ...body({ name: string(100, { minLength: 1 }), email: string(160, { pattern: emailPattern }), password: string(200), role: { type: 'string', enum: ['owner', 'editor'] } }) }, async request => {
      const problem = passwordProblem(request.body.password); if (problem) throw new ContentError(400, problem);
      const password = await hashPassword(request.body.password);
      if (db.prepare('SELECT 1 FROM users WHERE email=?').get(request.body.email.trim())) throw new ContentError(400, 'Someone already uses that email');
      const { lastInsertRowid: id } = db.prepare('INSERT INTO users(name,email,password,role,created_at) VALUES(?,?,?,?,?)').run(request.body.name.trim(), request.body.email.trim(), password, request.body.role, now());
      audit(db, user(request), `Added ${request.body.role} account for ${request.body.name}`); return publicUser(db.prepare('SELECT * FROM users WHERE id=?').get(id));
    });
    api.patch('/users/:id', { config: owner, ...body({ role: { type: 'string', enum: ['owner', 'editor'] }, disabled: { type: 'boolean' }, password: string(200) }, []) }, async request => {
      const account = db.prepare('SELECT * FROM users WHERE id=?').get(request.params.id); if (!account) throw new ContentError(404, 'That account no longer exists');
      if (account.id === user(request)) throw new ContentError(400, 'Use Your account to change your own details');
      if (request.body.password !== undefined) { const problem = passwordProblem(request.body.password); if (problem) throw new ContentError(400, problem); }
      const password = request.body.password !== undefined ? await hashPassword(request.body.password) : account.password;
      db.prepare('UPDATE users SET role=?,disabled=?,password=? WHERE id=?').run(request.body.role ?? account.role, Number(request.body.disabled ?? !!account.disabled), password, account.id);
      if (request.body.disabled || request.body.password !== undefined) db.prepare('DELETE FROM sessions WHERE user_id=?').run(account.id);
      audit(db, user(request), `Changed the account of ${account.name}`); return publicUser(db.prepare('SELECT * FROM users WHERE id=?').get(account.id));
    });
  }, { prefix: '/api/admin' });
}

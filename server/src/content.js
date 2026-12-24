import { randomUUID } from 'node:crypto';
import { collections, singletons, typeOf, isSingleton, reservedSlugs, systemPages, emptyDoc, slugify, placeholders } from '../../shared/schema.js';
import { validate, walk } from '../../shared/validate.js';
import { now, audit } from './db.js';

export class ContentError extends Error {
  constructor(code, message, details) { super(message); this.statusCode = code; this.details = details; }
}
const keepRevisions = 25;
const escapeHtml = text => String(text).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function createContentStore(db) {
  const get = db.prepare('SELECT * FROM documents WHERE type=? AND id=?');
  const all = db.prepare('SELECT * FROM documents WHERE type=? ORDER BY position,created_at');
  let cache = {};
  const changed = () => { cache = {}; };

  const requireDoc = (type, id) => {
    if (!typeOf(type)) throw new ContentError(404, 'Unknown content type');
    const row = get.get(type, id);
    if (!row) throw new ContentError(404, 'This item no longer exists');
    return row;
  };
  const present = row => {
    const definition = typeOf(row.type);
    // Validating on read fills fields that were added to the schema after this was saved.
    const data = validate(definition.fields, JSON.parse(row.draft)).value;
    return {
      type: row.type, id: row.id, data, version: row.version, sample: !!row.sample, system: !!row.system, position: row.position, updatedAt: row.updated_at, publishedAt: row.published_at,
      status: !row.published ? 'draft' : row.published === row.draft ? 'published' : 'changed',
      path: definition.path({ ...data, key: row.id })
    };
  };

  function checkSlug(type, id, slug) {
    if (type === 'pages' && (reservedSlugs.includes(slug) || (systemPages.includes(slug) && slug !== id))) throw new ContentError(400, 'That web address is used by the website itself. Choose another.', [{ path: 'slug', message: 'This web address is reserved' }]);
    const taken = all.all(type).some(row => row.id !== id && [row.draft, row.published].some(json => json && JSON.parse(json).slug === slug));
    if (taken) throw new ContentError(400, 'Another item already uses that web address.', [{ path: 'slug', message: 'This web address is already in use' }]);
  }

  function checkReferences(type, data) {
    const problems = [];
    walk(typeOf(type).fields, data, (field, value) => {
      if (field.type === 'image' && value && !db.prepare('SELECT 1 FROM media WHERE id=?').get(value)) problems.push({ path: field.name, message: `${field.label}: that photograph is no longer in the media library` });
      if (field.type === 'ref' && value && !get.get(field.to, value)) problems.push({ path: field.name, message: `${field.label}: the linked item was deleted. Choose another.` });
    });
    if (problems.length) throw new ContentError(400, 'Some linked items are missing.', problems);
  }

  const slugsInUse = (type, id) => new Set([...(type === 'pages' ? [...reservedSlugs, ...systemPages] : []), ...all.all(type).filter(row => row.id !== id).flatMap(row => [row.draft, row.published]).filter(Boolean).map(json => JSON.parse(json).slug)]);
  /** Makes a web address from a title, adding a number if another item already has it. */
  function freeSlug(type, id, base) {
    const used = slugsInUse(type, id); let slug = base, n = 2;
    while (used.has(slug)) slug = `${base}-${n++}`;
    return slug;
  }

  const save = db.transaction((type, id, { data, version, sample, publish }, userId) => {
    const row = requireDoc(type, id), definition = typeOf(type);
    if (row.version !== version) throw new ContentError(409, 'Someone else saved this while you were editing. Reload to see their version before saving yours.');
    const title = data[definition.titleField];
    if (!data.slug && title && typeof title === 'string' && definition.fields.some(field => field.name === 'slug')) data = { ...data, slug: freeSlug(type, id, slugify(title) || id.slice(0, 8)) };
    const result = validate(definition.fields, data, { strict: publish });
    if (result.errors.length) throw new ContentError(400, publish ? 'Fix these before publishing.' : 'Fix these before saving.', result.errors);
    const value = result.value;
    if ('slug' in value) {
      if (row.system) value.slug = row.id;
      if (value.slug) checkSlug(type, id, value.slug);
    }
    if (type === 'settings' && publish && value.siteMode === 'live' && value.name === placeholders.name) throw new ContentError(400, 'Enter the hospital name before going live.', [{ path: 'name', message: 'Enter the real hospital name' }]);
    checkReferences(type, value);
    const json = JSON.stringify(value);
    if (publish) {
      const previous = row.published ? JSON.parse(row.published) : null;
      if (previous?.slug && previous.slug !== value.slug) db.prepare('INSERT INTO redirects VALUES(?,?,?) ON CONFLICT(type,slug) DO UPDATE SET doc_id=excluded.doc_id').run(type, previous.slug, id);
      if (value.slug) db.prepare('DELETE FROM redirects WHERE type=? AND slug=?').run(type, value.slug);
      db.prepare('INSERT INTO revisions(type,doc_id,data,user_id,created_at) VALUES(?,?,?,?,?)').run(type, id, json, userId, now());
      db.prepare('DELETE FROM revisions WHERE type=? AND doc_id=? AND id NOT IN (SELECT id FROM revisions WHERE type=? AND doc_id=? ORDER BY id DESC LIMIT ?)').run(type, id, type, id, keepRevisions);
    }
    const isSample = sample === undefined ? row.sample : Number(sample && !isSingleton(type) && !row.system);
    db.prepare('UPDATE documents SET draft=?,published=?,published_at=?,sample=?,version=version+1,updated_at=? WHERE type=? AND id=?')
      .run(json, publish ? json : row.published, publish ? now() : row.published_at, isSample, now(), type, id);
    audit(db, userId, `${publish ? 'Published' : 'Saved a draft of'} ${definition.singular || definition.label.toLowerCase()}${value[definition.titleField] ? `: ${value[definition.titleField]}` : ''}`);
    changed();
    return present(get.get(type, id));
  });

  function create(type, input, userId) {
    const definition = collections[type];
    if (!definition) throw new ContentError(404, 'Unknown content type');
    const id = randomUUID();
    const { value } = validate(definition.fields, { ...emptyDoc(definition.fields), ...input });
    if ('slug' in value) {
      const base = value.slug || slugify(value[definition.titleField]);
      value.slug = base && freeSlug(type, id, base);
    }
    const position = (db.prepare('SELECT MAX(position) AS top FROM documents WHERE type=?').get(type).top ?? -1) + 1;
    db.prepare('INSERT INTO documents(type,id,position,draft,created_at,updated_at) VALUES(?,?,?,?,?,?)').run(type, id, position, JSON.stringify(value), now(), now());
    audit(db, userId, `Created ${definition.singular}: ${value[definition.titleField] || 'untitled'}`);
    return present(get.get(type, id));
  }

  function duplicate(type, id, userId) {
    const definition = collections[type]; const row = requireDoc(type, id); const data = JSON.parse(row.draft);
    if (!definition) throw new ContentError(400, 'This cannot be duplicated');
    return create(type, { ...data, slug: '', [definition.titleField]: `${data[definition.titleField]} (copy)` }, userId);
  }

  function unpublish(type, id, userId) {
    const row = requireDoc(type, id);
    if (row.system || isSingleton(type)) throw new ContentError(400, 'This is part of the website structure and has to stay published.');
    db.prepare('UPDATE documents SET published=NULL,published_at=NULL,version=version+1,updated_at=? WHERE type=? AND id=?').run(now(), type, id);
    audit(db, userId, `Unpublished ${collections[type].singular}: ${JSON.parse(row.draft)[collections[type].titleField]}`);
    changed(); return present(get.get(type, id));
  }

  /** Every place that uses a document or photograph, so editors know what a deletion affects. */
  function usage(target, kinds) {
    const found = new Map();
    for (const type of [...Object.keys(collections), ...Object.keys(singletons)]) {
      const definition = typeOf(type);
      for (const row of all.all(type)) for (const json of new Set([row.draft, row.published].filter(Boolean))) {
        const data = JSON.parse(json);
        walk(definition.fields, data, (field, value) => {
          if (kinds.includes(field.type) && (value === target || (Array.isArray(value) && value.includes(target)))) found.set(`${type}/${row.id}`, { type, id: row.id, label: definition.label, title: data[definition.titleField] || definition.label });
        });
      }
    }
    return [...found.values()];
  }

  const remove = db.transaction((type, id, userId) => {
    const row = requireDoc(type, id);
    if (row.system || isSingleton(type)) throw new ContentError(400, 'This page is part of the website structure and cannot be deleted.');
    const title = JSON.parse(row.draft)[collections[type].titleField];
    // A single required link cannot be emptied silently; multi-select links can.
    const blocking = usage(id, ['ref']).filter(item => item.type === 'treatments');
    if (blocking.length) throw new ContentError(409, `${blocking.length} treatment${blocking.length > 1 ? 's belong' : ' belongs'} to this department. Move or delete ${blocking.length > 1 ? 'them' : 'it'} first.`, blocking.map(item => ({ path: '', message: item.title })));
    for (const item of usage(id, ['ref', 'refs'])) {
      const holder = get.get(item.type, item.id);
      const strip = json => {
        if (!json) return json; const data = JSON.parse(json);
        walk(typeOf(item.type).fields, data, (field, value, set) => { if (field.type === 'ref' && value === id) set(''); if (field.type === 'refs' && value.includes(id)) set(value.filter(entry => entry !== id)); });
        return JSON.stringify(data);
      };
      db.prepare('UPDATE documents SET draft=?,published=?,version=version+1 WHERE type=? AND id=?').run(strip(holder.draft), strip(holder.published), item.type, item.id);
    }
    db.prepare('DELETE FROM documents WHERE type=? AND id=?').run(type, id);
    db.prepare('DELETE FROM revisions WHERE type=? AND doc_id=?').run(type, id);
    db.prepare('DELETE FROM redirects WHERE type=? AND doc_id=?').run(type, id);
    audit(db, userId, `Deleted ${collections[type].singular}: ${title}`); changed();
  });

  const reorder = db.transaction((type, ids, userId) => {
    if (!collections[type]) throw new ContentError(404, 'Unknown content type');
    const known = all.all(type).map(row => row.id);
    if (ids.length !== known.length || known.some(id => !ids.includes(id))) throw new ContentError(409, 'The list changed while you were reordering. Reload and try again.');
    ids.forEach((id, index) => db.prepare('UPDATE documents SET position=? WHERE type=? AND id=?').run(index, type, id));
    audit(db, userId, `Reordered ${collections[type].label.toLowerCase()}`); changed();
  });

  function revisions(type, id) {
    requireDoc(type, id);
    return db.prepare('SELECT r.id,r.created_at AS createdAt,u.name FROM revisions r LEFT JOIN users u ON u.id=r.user_id WHERE r.type=? AND r.doc_id=? ORDER BY r.id DESC').all(type, id);
  }
  function revision(type, id, revisionId) {
    const row = db.prepare('SELECT data FROM revisions WHERE type=? AND doc_id=? AND id=?').get(type, id, revisionId);
    if (!row) throw new ContentError(404, 'That version no longer exists');
    return validate(typeOf(type).fields, JSON.parse(row.data)).value;
  }

  /** Everything the public website needs, resolved and cached until content changes. */
  function snapshot(preview = false) {
    const key = preview ? 'preview' : 'public';
    if (cache[key]) return cache[key];
    const read = row => { const json = preview ? row.draft : row.published; return json && validate(typeOf(row.type).fields, JSON.parse(json)).value; };
    const site = { preview, media: {} };
    for (const type of Object.keys(singletons)) site[type] = read(get.get(type, type)) || emptyDoc(singletons[type].fields);
    site.live = site.settings.siteMode === 'live';
    if (site.live) for (const [name, value] of Object.entries(placeholders)) if (name !== 'name' && site.settings[name] === value) site.settings[name] = '';
    const hospital = site.settings.name || 'Hospital';
    const fill = (fields, data) => walk(fields, data, (field, value, set) => {
      if (field.type === 'text' || field.type === 'textarea') { if (value.includes('{hospital}')) set(value.replaceAll('{hospital}', hospital)); }
      else if (field.type === 'richtext') { if (value.includes('{hospital}')) set(value.replaceAll('{hospital}', escapeHtml(hospital))); }
      else if (field.type === 'lines') set(value.map(line => line.replaceAll('{hospital}', hospital)));
    });
    for (const type of Object.keys(singletons)) fill(singletons[type].fields, site[type]);
    for (const [type, definition] of Object.entries(collections)) {
      site[type] = all.all(type).filter(row => preview || !(site.live && row.sample)).map(row => {
        const data = read(row); if (!data) return null;
        fill(definition.fields, data);
        return { ...data, id: row.id, sample: !!row.sample, system: !!row.system, updatedAt: row.updated_at, url: definition.path({ ...data, key: row.id }) };
      }).filter(Boolean);
    }
    for (const row of db.prepare('SELECT * FROM media').all()) site.media[row.id] = { id: row.id, alt: row.alt, width: row.width, height: row.height, widths: JSON.parse(row.widths), revision: row.revision, focus: [row.focus_x, row.focus_y] };
    return cache[key] = site;
  }

  function redirectFor(path) {
    const [, first, second] = path.split('/');
    const type = second ? { doctors: 'doctors', departments: 'departments', treatments: 'treatments', 'centres-of-excellence': 'centres', 'patient-stories': 'stories', 'health-library': 'articles' }[first] : 'pages';
    if (!type) return null;
    const row = db.prepare('SELECT doc_id FROM redirects WHERE type=? AND slug=?').get(type, second || first);
    return row ? snapshot()[type].find(item => item.id === row.doc_id)?.url || null : null;
  }

  return { list: type => { if (!typeOf(type)) throw new ContentError(404, 'Unknown content type'); return all.all(type).map(present); }, read: (type, id) => present(requireDoc(type, id)), save, create, duplicate, unpublish, usage, remove, reorder, revisions, revision, snapshot, redirectFor, changed };
}

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { collections, singletons, typeOf, emptyDoc } from '../../shared/schema.js';
import { validate } from '../../shared/validate.js';
import { root } from './config.js';
import { now } from './db.js';

/** Fills an empty database once. After that the CMS is the only source of content. */
export async function seedIfEmpty(db, media, content) {
  if (db.prepare('SELECT 1 FROM documents LIMIT 1').get()) return false;
  const { photographs, documents, singletonData } = await import('../../seed/content.js');
  for (const { file, ...details } of photographs) {
    if (!db.prepare('SELECT 1 FROM media WHERE id=?').get(details.id)) await media.add(await readFile(join(root, 'seed/images', file)), { ...details, placeholder: 1 });
  }
  const insert = db.prepare('INSERT INTO documents(type,id,position,draft,published,sample,system,created_at,updated_at,published_at) VALUES(?,?,?,?,?,?,?,?,?,?)');
  const add = (type, id, data, position, { sample = false, system = false } = {}) => {
    const fields = typeOf(type).fields;
    // Sample stories have no real patient, so the consent rule is checked only when an editor publishes.
    const { value, errors } = validate(fields.filter(field => !(sample && field.mustBeTrue)), { ...emptyDoc(fields), ...data }, { strict: true });
    if (errors.length) throw new Error(`Seed ${type}/${id}: ${errors.map(error => `${error.path} ${error.message}`).join('; ')}`);
    const json = JSON.stringify(validate(fields, value).value);
    insert.run(type, id, position, json, json, Number(sample), Number(system), now(), now(), now());
  };
  db.transaction(() => {
    for (const type of Object.keys(singletons)) add(type, type, singletonData[type] || {}, 0, { system: true });
    for (const type of Object.keys(collections)) (documents[type] || []).forEach(({ id, sample, system, ...data }, index) => add(type, id, data, index, { sample, system }));
  })();
  content.changed();
  return true;
}

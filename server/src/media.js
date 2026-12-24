import sharp from 'sharp';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile, rm, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { ContentError } from './content.js';
import { now, audit } from './db.js';

const sizes = [480, 960, 1600, 2400];
const formats = { jpeg: 'JPEG', png: 'PNG', webp: 'WebP', heif: 'AVIF' };
export const uploadLimit = 15 * 1024 * 1024;

/**
 * Uploads are re-encoded to WebP at several widths, which strips metadata such as GPS position.
 * Files live in DATA_DIR/media/<id>/<revision>/<width>.webp. Replacing a photograph keeps its id,
 * so every page that uses it updates, and raises the revision, so browsers fetch the new file.
 */
export function createMediaStore(db, dataDir, content, quota) {
  const dir = join(dataDir, 'media');
  const row = id => { const found = db.prepare('SELECT * FROM media WHERE id=?').get(id); if (!found) throw new ContentError(404, 'That photograph no longer exists'); return found; };
  const present = item => ({ id: item.id, name: item.name, alt: item.alt, folder: item.folder, width: item.width, height: item.height, bytes: item.bytes, focusX: item.focus_x, focusY: item.focus_y, placeholder: !!item.placeholder, createdAt: item.created_at, thumb: `/media/${item.id}/${item.revision}/${JSON.parse(item.widths)[0]}.webp`, url: `/media/${item.id}/${item.revision}/${JSON.parse(item.widths).at(-1)}.webp` });

  async function encode(buffer, id, revision) {
    let meta;
    try { meta = await sharp(buffer, { limitInputPixels: 50_000_000 }).metadata(); } catch { throw new ContentError(400, 'That file could not be read as an image. Use JPEG, PNG, WebP or AVIF.'); }
    if (!formats[meta.format]) throw new ContentError(400, 'Use a JPEG, PNG, WebP or AVIF image.');
    const turned = (meta.orientation || 1) >= 5; const width = turned ? meta.height : meta.width, height = turned ? meta.width : meta.height;
    const widths = [...new Set([...sizes.filter(size => size < width), Math.min(width, sizes.at(-1))])];
    const folder = join(dir, id, String(revision)); await mkdir(folder, { recursive: true });
    let bytes = 0;
    try {
      const outputs = await Promise.all(widths.map(size => sharp(buffer, { limitInputPixels: 50_000_000 }).rotate().resize({ width: size, withoutEnlargement: true }).webp({ quality: 80, effort: 4 }).toBuffer().then(data => [`${size}.webp`, data])));
      outputs.push(['share.jpg', await sharp(buffer, { limitInputPixels: 50_000_000 }).rotate().resize(1200, 630, { fit: 'cover' }).flatten({ background: '#ffffff' }).jpeg({ quality: 80 }).toBuffer()]);
      for (const [name, data] of outputs) { await writeFile(join(folder, name), data); bytes += data.length; }
    } catch (error) { await rm(folder, { recursive: true, force: true }); throw new ContentError(400, `That image could not be processed. ${error.message}`); }
    return { width, height, widths: JSON.stringify(widths), bytes };
  }
  const checkQuota = () => { if (db.prepare('SELECT COALESCE(SUM(bytes),0) AS total FROM media').get().total >= quota) throw new ContentError(413, 'The media library is full. Delete unused photographs first.'); };

  return {
    dir,
    list: () => db.prepare('SELECT * FROM media ORDER BY created_at DESC,id').all().map(present),
    async add(buffer, { name, alt = '', folder = '', placeholder = 0, focusY = 50, id = randomUUID() }, userId) {
      checkQuota();
      const info = await encode(buffer, id, 1);
      db.prepare('INSERT INTO media(id,name,alt,folder,width,height,widths,bytes,placeholder,focus_y,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)').run(id, String(name).slice(0, 200), alt, folder, info.width, info.height, info.widths, info.bytes, placeholder, focusY, now());
      if (userId) audit(db, userId, `Uploaded photograph: ${name}`);
      content.changed(); return present(row(id));
    },
    async replace(id, buffer, userId) {
      const current = row(id); checkQuota();
      const info = await encode(buffer, id, current.revision + 1);
      db.prepare('UPDATE media SET width=?,height=?,widths=?,bytes=?,revision=?,placeholder=0 WHERE id=?').run(info.width, info.height, info.widths, info.bytes, current.revision + 1, id);
      content.changed(); await rm(join(dir, id, String(current.revision)), { recursive: true, force: true });
      audit(db, userId, `Replaced photograph: ${current.name}`); return present(row(id));
    },
    update(id, patch, userId) {
      const current = row(id); const next = { name: current.name, alt: current.alt, folder: current.folder, focusX: current.focus_x, focusY: current.focus_y, ...patch };
      db.prepare('UPDATE media SET name=?,alt=?,folder=?,focus_x=?,focus_y=? WHERE id=?').run(next.name, next.alt, next.folder, Math.round(next.focusX), Math.round(next.focusY), id);
      audit(db, userId, `Updated photograph details: ${next.name}`); content.changed(); return present(row(id));
    },
    usage: id => { row(id); return content.usage(id, ['image']); },
    async remove(id, userId) {
      const current = row(id); const used = content.usage(id, ['image']);
      if (used.length) throw new ContentError(409, 'This photograph is still used on the website. Choose a different one there first.', used.map(item => ({ path: '', message: `${item.label}: ${item.title}` })));
      db.prepare('DELETE FROM media WHERE id=?').run(id); content.changed();
      await rm(join(dir, id), { recursive: true, force: true }); audit(db, userId, `Deleted photograph: ${current.name}`);
    },
    exists: async () => { try { return (await readdir(dir)).length > 0; } catch { return false; } }
  };
}

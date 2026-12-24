import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

/** Append new steps; never edit one that has shipped. PRAGMA user_version records progress. */
const migrations = [`
  CREATE TABLE users(
    id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE COLLATE NOCASE, password TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('owner','editor')), disabled INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, last_login_at TEXT);
  CREATE TABLE sessions(token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, csrf TEXT NOT NULL, expires_at INTEGER NOT NULL);
  CREATE TABLE documents(
    type TEXT NOT NULL, id TEXT NOT NULL, position INTEGER NOT NULL DEFAULT 0, draft TEXT NOT NULL, published TEXT,
    sample INTEGER NOT NULL DEFAULT 0, system INTEGER NOT NULL DEFAULT 0, version INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL, updated_at TEXT NOT NULL, published_at TEXT, PRIMARY KEY(type,id));
  CREATE INDEX documents_order ON documents(type,position);
  CREATE TABLE revisions(id INTEGER PRIMARY KEY, type TEXT NOT NULL, doc_id TEXT NOT NULL, data TEXT NOT NULL, user_id INTEGER REFERENCES users(id) ON DELETE SET NULL, created_at TEXT NOT NULL);
  CREATE INDEX revisions_doc ON revisions(type,doc_id,id);
  CREATE TABLE redirects(type TEXT NOT NULL, slug TEXT NOT NULL, doc_id TEXT NOT NULL, PRIMARY KEY(type,slug));
  CREATE TABLE media(
    id TEXT PRIMARY KEY, name TEXT NOT NULL, alt TEXT NOT NULL DEFAULT '', folder TEXT NOT NULL DEFAULT '', width INTEGER NOT NULL, height INTEGER NOT NULL,
    widths TEXT NOT NULL, bytes INTEGER NOT NULL, revision INTEGER NOT NULL DEFAULT 1, focus_x INTEGER NOT NULL DEFAULT 50, focus_y INTEGER NOT NULL DEFAULT 50,
    placeholder INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL);
  CREATE TABLE enquiries(
    id INTEGER PRIMARY KEY, kind TEXT NOT NULL, name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT NOT NULL DEFAULT '', department TEXT NOT NULL DEFAULT '', doctor TEXT NOT NULL DEFAULT '',
    preferred_date TEXT NOT NULL DEFAULT '', message TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new','contacted','closed')), note TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL);
  CREATE INDEX enquiries_status ON enquiries(status,id);
  CREATE TABLE audit(id INTEGER PRIMARY KEY, user_id INTEGER REFERENCES users(id) ON DELETE SET NULL, action TEXT NOT NULL, created_at TEXT NOT NULL);
`];

export function openDatabase(dataDir) {
  mkdirSync(dataDir, { recursive: true });
  const db = new Database(join(dataDir, 'content.sqlite'));
  db.pragma('journal_mode = WAL'); db.pragma('foreign_keys = ON'); db.pragma('busy_timeout = 5000');
  for (let step = db.pragma('user_version', { simple: true }); step < migrations.length; step++) {
    db.transaction(() => { db.exec(migrations[step]); db.pragma(`user_version = ${step + 1}`); })();
  }
  return db;
}
export const now = () => new Date().toISOString();
export const audit = (db, userId, action) => db.prepare('INSERT INTO audit(user_id,action,created_at) VALUES(?,?,?)').run(userId ?? null, action, now());

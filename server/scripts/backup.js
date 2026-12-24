// Copies the database and media into BACKUP_DIR (default DATA_DIR/backups): npm run backup
import { cp, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { loadConfig } from '../src/config.js';
import { openDatabase } from '../src/db.js';

const { dataDir } = loadConfig(); const db = openDatabase(dataDir);
const target = join(process.env.BACKUP_DIR || join(dataDir, 'backups'), new Date().toISOString().replace(/[:.]/g, '-'));
await mkdir(target, { recursive: true }); await db.backup(join(target, 'content.sqlite')); db.close();
if (existsSync(join(dataDir, 'media'))) await cp(join(dataDir, 'media'), join(target, 'media'), { recursive: true });
console.log(`Backup written to ${target}`);

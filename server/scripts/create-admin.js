// Creates an owner, or resets the password of an existing account: npm run admin:create
import { createInterface } from 'node:readline/promises';
import { loadConfig } from '../src/config.js';
import { openDatabase, now, audit } from '../src/db.js';
import { hashPassword, passwordProblem } from '../src/auth.js';

const db = openDatabase(loadConfig().dataDir);
const ask = createInterface({ input: process.stdin, output: process.stdout });
const email = (await ask.question('Email: ')).trim(); const existing = db.prepare('SELECT * FROM users WHERE email=?').get(email);
const name = existing ? existing.name : (await ask.question('Full name: ')).trim();
const password = await ask.question(`${existing ? 'New password' : 'Password'} (at least 12 characters, visible while typing): `); ask.close();
const problem = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? 'Enter a valid email' : !name ? 'Enter a name' : passwordProblem(password);
if (problem) { console.error(problem); process.exit(1); }
const hash = await hashPassword(password);
if (existing) { db.prepare('UPDATE users SET password=?,disabled=0 WHERE id=?').run(hash, existing.id); db.prepare('DELETE FROM sessions WHERE user_id=?').run(existing.id); audit(db, existing.id, 'Password reset from the server'); }
else db.prepare("INSERT INTO users(name,email,password,role,created_at) VALUES(?,?,?,'owner',?)").run(name, email, hash, now());
db.close(); console.log(existing ? 'Password changed.' : 'Owner account created.');

import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';

const derive = promisify(scrypt);
const params = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const lifetime = 8 * 60 * 60 * 1000;
export const cookieName = 'cms_session';
const hashToken = token => createHash('sha256').update(token).digest('hex');

export async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${(await derive(password, salt, 64, params)).toString('hex')}`;
}
export async function verifyPassword(password, stored) {
  // Unknown accounts still do the work, so response time does not reveal which emails exist.
  const [salt, key] = (stored || `${'0'.repeat(32)}:${'0'.repeat(128)}`).split(':');
  const candidate = await derive(password, salt, 64, params);
  return timingSafeEqual(candidate, Buffer.from(key, 'hex')) && Boolean(stored);
}
export const passwordProblem = password => typeof password !== 'string' || password.length < 12 ? 'Use a password of at least 12 characters' : password.length > 200 ? 'Use a shorter password' : new Set(password).size < 5 ? 'Use a less repetitive password' : null;

export function createSession(db, user, reply, secure) {
  const token = randomBytes(32).toString('hex'), csrf = randomBytes(32).toString('hex');
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now());
  db.prepare('INSERT INTO sessions VALUES(?,?,?,?)').run(hashToken(token), user.id, csrf, Date.now() + lifetime);
  reply.setCookie(cookieName, token, { httpOnly: true, secure, sameSite: 'strict', path: '/', maxAge: lifetime / 1000 });
  return describe({ ...user, csrf });
}
export const describe = session => ({ id: session.user_id ?? session.id, name: session.name, email: session.email, role: session.role, csrf: session.csrf });
export function authenticate(db, request) {
  const token = request.cookies[cookieName];
  if (!token) return null;
  return db.prepare('SELECT s.token,s.csrf,s.user_id,u.name,u.email,u.role FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND s.expires_at>? AND u.disabled=0').get(hashToken(token), Date.now()) || null;
}
export function csrfMatches(session, header) {
  const a = Buffer.from(String(header || '')), b = Buffer.from(session.csrf);
  return a.length === b.length && timingSafeEqual(a, b);
}

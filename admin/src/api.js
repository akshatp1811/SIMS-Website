import { useEffect, useState } from 'react';
let csrf = '', onSignedOut = () => {};
export const setCsrf = value => { csrf = value || ''; };
export const setSignedOutHandler = handler => { onSignedOut = handler; };

export async function api(path, { method = 'GET', body } = {}) {
  const form = body instanceof FormData; let response;
  try { response = await fetch(`/api/admin${path}`, { method, credentials: 'same-origin', headers: { ...(body && !form ? { 'Content-Type': 'application/json' } : {}), 'X-CSRF-Token': csrf }, body: body && !form ? JSON.stringify(body) : body }); } catch { throw new Error('The server could not be reached. Check your connection and try again.'); }
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && !path.startsWith('/auth/')) onSignedOut();
    throw Object.assign(new Error(result.error || 'Something went wrong. Try again.'), { status: response.status, details: result.details || [] });
  }
  return result;
}

// Lists are shared by every screen that links to them and refreshed after a change.
const cache = new Map(), listeners = new Set();
export function refresh(...keys) { (keys.length ? keys : [...cache.keys()]).forEach(key => cache.delete(key)); listeners.forEach(listener => listener()); }
export function useList(path) {
  const [, redraw] = useState(0);
  useEffect(() => { const listener = () => redraw(value => value + 1); listeners.add(listener); return () => { listeners.delete(listener); }; }, []);
  useEffect(() => { if (path && !cache.has(path)) { const pending = { data: cache.get(path)?.data }; cache.set(path, pending); api(path).then(data => { pending.data = data; listeners.forEach(listener => listener()); }).catch(problem => { pending.error = problem.message; listeners.forEach(listener => listener()); }); } });
  return { data: cache.get(path)?.data, error: cache.get(path)?.error };
}
export const dateTime = value => value ? new Date(value).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';

import { useEffect, useState } from 'react';
let dirty = false; const base = '/admin';
export const setDirty = value => { dirty = value; };
const mayLeave = () => !dirty || confirm('You have unsaved changes. Leave without saving?');
export function go(path) { if (!mayLeave()) return; dirty = false; history.pushState(null, '', base + path); dispatchEvent(new Event('route')); scrollTo(0, 0); }
const read = () => location.pathname.slice(base.length).split('/').filter(Boolean);
export function useRoute() {
  const [route, setRoute] = useState(read);
  useEffect(() => {
    let current = location.pathname;
    const changed = () => { current = location.pathname; setRoute(read()); };
    const back = () => { if (mayLeave()) { dirty = false; changed(); } else history.pushState(null, '', current); };
    const unload = event => { if (dirty) event.preventDefault(); };
    addEventListener('route', changed); addEventListener('popstate', back); addEventListener('beforeunload', unload);
    return () => { removeEventListener('route', changed); removeEventListener('popstate', back); removeEventListener('beforeunload', unload); };
  }, []);
  return route;
}

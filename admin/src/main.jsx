import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/manrope/wght.css';
import '@fontsource-variable/work-sans/wght.css';
import './admin.css';
import { collections, singletons } from '../../shared/schema.js';
import { api, setCsrf, setSignedOutHandler, useList } from './api.js';
import { CollectionScreen, EditorScreen } from './Content.jsx';
import { Library } from './Media.jsx';
import { go, setDirty, useRoute } from './navigation.js';
import { Account, Enquiries, Overview, SignIn, Team } from './Screens.jsx';

const groups = Object.entries(collections).reduce((map, [type, item]) => ({ ...map, [item.nav]: [...(map[item.nav] || []), [`/${type}`, item.label]] }), {});
groups.Website = [['/pages/home', 'Homepage'], ...groups.Website, ['/settings/settings', singletons.settings.label], ['/labels/labels', singletons.labels.label]];

function Shell({ session, onSession }) {
  const route = useRoute(), [first, second] = route, path = `/${route.join('/')}`; const { data: overview } = useList('/overview'); const [menu, setMenu] = useState(false);
  const item = (to, name, badge) => { const current = to === '/pages' ? first === 'pages' && second !== 'home' : to.split('/').length > 2 ? path === to : first === to.slice(1) || (to === '/' && !first); return <li key={to}><a href={`/admin${to}`} aria-current={current ? 'page' : undefined} onClick={event => { event.preventDefault(); setMenu(false); go(to); }}>{name}{badge ? <span className="badge">{badge}</span> : null}</a></li>; };
  const signOut = async () => { await api('/auth/logout', { method: 'POST' }).catch(() => {}); setDirty(false); onSession(null); };
  let screen;
  if (!first) screen = <Overview />; else if (first === 'enquiries') screen = <Enquiries />; else if (first === 'media') screen = <><header className="screen-head"><div><h1>Media library</h1><p>Photographs used across the website. Replacing a file updates every page that uses it.</p></div></header><Library /></>; else if (first === 'team' && session.role === 'owner') screen = <Team />; else if (first === 'account') screen = <Account session={session} onSession={onSession} />;
  else if (singletons[first]) screen = <EditorScreen key={first} type={first} id={first} />; else if (collections[first]) screen = second ? <EditorScreen key={path} type={first} id={second} /> : <CollectionScreen key={first} type={first} />; else screen = <p className="empty">That screen does not exist. Choose one from the menu.</p>;
  return <div className="shell"><aside className={menu ? 'side open' : 'side'}><div className="side-head"><a href="/admin" onClick={event => { event.preventDefault(); go('/'); }}><strong>{overview?.name || 'Website'}</strong><small>Website CMS</small></a><button type="button" className="menu-button" aria-expanded={menu} onClick={() => setMenu(!menu)}>Menu</button></div><nav aria-label="CMS"><ul>{item('/', 'Overview')}{item('/enquiries', 'Enquiries', overview?.newEnquiries)}{item('/media', 'Media library')}</ul>{Object.entries(groups).map(([name, items]) => <div key={name}><h2>{name}</h2><ul>{items.map(([to, label]) => item(to, label))}</ul></div>)}<div><h2>Access</h2><ul>{session.role === 'owner' && item('/team', 'Team')}{item('/account', 'Your account')}<li><button type="button" onClick={signOut}>Sign out</button></li></ul></div></nav></aside><main className="screen">{screen}</main></div>;
}

function App() {
  const [session, setSession] = useState(undefined), [problem, setProblem] = useState('');
  const accept = next => { setCsrf(next?.csrf); setSession(next); };
  useEffect(() => { setSignedOutHandler(() => accept(null)); api('/auth/status').then(result => accept(result.session || null)).catch(error => setProblem(error.message)); }, []);
  if (problem) return <p className="empty">{problem}</p>; if (session === undefined) return null;
  return session ? <Shell session={session} onSession={accept} /> : <SignIn onSession={accept} />;
}
createRoot(document.getElementById('root')).render(<App />);

import { useMemo, useRef, useState } from 'react';
import { api, refresh, useList } from './api.js';
import { Dialog, Loading, Problem } from './ui.jsx';

const accept = 'image/jpeg,image/png,image/webp,image/avif'; const kb = bytes => bytes > 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`;

export function Library({ onPick }) {
  const { data: items, error } = useList('/media'); const [search, setSearch] = useState(''), [folder, setFolder] = useState(''), [selected, setSelected] = useState(null), [progress, setProgress] = useState(''), [problem, setProblem] = useState(null), [dropping, setDropping] = useState(false);
  const folders = useMemo(() => [...new Set((items || []).map(item => item.folder).filter(Boolean))].sort(), [items]);
  if (!items) return <Loading error={error} />;
  async function upload(files) {
    setProblem(null); let done = 0; const failed = [];
    for (const file of files) {
      setProgress(`Uploading ${done + 1} of ${files.length}: ${file.name}`); const form = new FormData(); form.append('file', file);
      try { const added = await api(`/media?folder=${encodeURIComponent(folder)}`, { method: 'POST', body: form }); if (files.length === 1) setSelected(added.id); } catch (failure) { failed.push({ message: `${file.name}: ${failure.message}` }); } done++;
    }
    setProgress(''); refresh('/media'); if (failed.length) setProblem({ message: 'Some photographs were not uploaded.', details: failed });
  }
  const shown = items.filter(item => (!folder || item.folder === folder) && `${item.name} ${item.alt}`.toLowerCase().includes(search.toLowerCase())), current = items.find(item => item.id === selected);
  return <div className={`library${dropping ? ' dropping' : ''}`} onDragOver={event => { if (event.dataTransfer.types.includes('Files')) { event.preventDefault(); setDropping(true); } }} onDragLeave={() => setDropping(false)} onDrop={event => { if (event.dataTransfer.files.length) { event.preventDefault(); setDropping(false); upload([...event.dataTransfer.files]); } }}>
    <div className="toolbar"><input type="search" aria-label="Search photographs" placeholder="Search photographs" value={search} onChange={event => setSearch(event.target.value)} /><select aria-label="Folder" value={folder} onChange={event => setFolder(event.target.value)}><option value="">All folders</option>{folders.map(name => <option key={name}>{name}</option>)}</select><label className="primary file-button">Upload photographs<input type="file" accept={accept} multiple disabled={!!progress} onChange={event => { upload([...event.target.files]); event.target.value = ''; }} /></label></div>
    <p className="hint" role="status">{progress || 'JPEG, PNG, WebP or AVIF, up to 15 MB each. You can also drop files here.'}</p><Problem error={problem} />
    <div className={current ? 'library-body with-panel' : 'library-body'}><ul className="media-grid">{shown.map(item => <li key={item.id}><button type="button" aria-pressed={item.id === selected} onClick={() => setSelected(item.id)} onDoubleClick={() => onPick?.(item.id)}><img src={item.thumb} alt="" loading="lazy" style={{ objectPosition: `${item.focusX}% ${item.focusY}%` }} /><span>{item.name}</span>{item.placeholder && <small>Placeholder</small>}{!item.alt && <small>Needs a description</small>}</button></li>)}{!shown.length && <li className="hint">No photographs match. Clear the search or upload one.</li>}</ul>{current && <Details key={current.id + current.thumb} item={current} folders={folders} onPick={onPick} onGone={() => setSelected(null)} />}</div></div>;
}

function Details({ item, folders, onPick, onGone }) {
  const [form, setForm] = useState({ name: item.name, alt: item.alt, folder: item.folder, focusX: item.focusX, focusY: item.focusY }), [message, setMessage] = useState(''), [problem, setProblem] = useState(null), [busy, setBusy] = useState(false); const { data: usage } = useList(`/media/${item.id}/usage`); const image = useRef(null);
  const set = (name, value) => { setForm({ ...form, [name]: value }); setMessage(''); };
  async function act(task) { setBusy(true); setProblem(null); try { await task(); refresh('/media'); } catch (failure) { setProblem(failure); } finally { setBusy(false); } }
  const save = () => act(async () => { await api(`/media/${item.id}`, { method: 'PATCH', body: form }); setMessage('Saved'); });
  const point = event => { const box = image.current.getBoundingClientRect(); setForm({ ...form, focusX: Math.round((event.clientX - box.left) / box.width * 100), focusY: Math.round((event.clientY - box.top) / box.height * 100) }); };
  return <aside className="media-details"><div className="focus-picker" onClick={point}><img ref={image} src={item.url} alt="" /><i style={{ left: `${form.focusX}%`, top: `${form.focusY}%` }} /></div><p className="hint">Click the most important part of the picture. It stays in view when the picture is cropped.</p>
    <label>Description<textarea rows="2" value={form.alt} maxLength="300" onChange={event => set('alt', event.target.value)} /><small>Read aloud to people who cannot see the picture.</small></label><label>Name<input value={form.name} onChange={event => set('name', event.target.value)} /></label><label>Folder<input value={form.folder} list="folders" onChange={event => set('folder', event.target.value)} /><datalist id="folders">{folders.map(name => <option key={name} value={name} />)}</datalist></label><p className="hint">{item.width} × {item.height} pixels, {kb(item.bytes)} stored</p>
    <Problem error={problem} /><div className="button-row">{onPick && <button type="button" className="primary" disabled={busy} onClick={async () => { await save(); onPick(item.id); }}>Use this photograph</button>}<button type="button" className="secondary" disabled={busy || !form.name.trim()} onClick={save}>Save details</button><span role="status">{message}</span></div>
    <div className="button-row"><label className="secondary file-button">Replace file<input type="file" accept={accept} disabled={busy} onChange={event => { const file = event.target.files[0]; if (file) act(async () => { const body = new FormData(); body.append('file', file); await api(`/media/${item.id}/replace`, { method: 'POST', body }); }); }} /></label><button type="button" className="danger" disabled={busy} onClick={() => { if (confirm(`Delete "${item.name}" permanently? This cannot be undone.`)) act(async () => { await api(`/media/${item.id}`, { method: 'DELETE' }); onGone(); }); }}>Delete</button></div>
    <h3>Used in</h3>{usage?.length ? <ul className="simple-list">{usage.map(entry => <li key={entry.type + entry.id}><a href={`/admin/${entry.type}/${entry.id}`}>{entry.title}</a> <small>{entry.label}</small></li>)}</ul> : <p className="hint">{usage ? 'Not used on the website yet.' : 'Checking'}</p>}</aside>;
}

export const MediaPicker = ({ onPick, onClose }) => <Dialog title="Choose a photograph" wide onClose={onClose}><Library onPick={id => { onPick(id); onClose(); }} /></Dialog>;

import { useEffect, useRef, useState } from 'react';

export function Dialog({ title, onClose, wide, children }) {
  const ref = useRef(null);
  useEffect(() => { const dialog = ref.current; dialog.showModal(); return () => dialog.close(); }, []);
  return <dialog ref={ref} className={`dialog${wide ? ' wide' : ''}`} aria-label={title} onCancel={event => { event.preventDefault(); onClose(); }}><header><h2>{title}</h2><button type="button" className="plain-button" onClick={onClose}>Close</button></header><div className="dialog-body">{children}</div></dialog>;
}
export function Problem({ error, onRetry }) {
  if (!error) return null; const details = error.details?.filter(item => item.message) || [];
  return <div className="problem" role="alert"><p>{error.message || error}</p>{details.length > 0 && <ul>{details.slice(0, 12).map((item, index) => <li key={index}>{item.message}</li>)}</ul>}{onRetry && <button type="button" className="secondary" onClick={onRetry}>Reload</button>}</div>;
}
export const Loading = ({ error }) => error ? <Problem error={error} /> : <p className="loading" role="status">Loading</p>;
export const Status = ({ doc }) => <><span className={`status status-${doc.status}`}>{{ draft: 'Not published', published: 'Published', changed: 'Unpublished changes' }[doc.status]}</span>{doc.sample && <span className="status status-sample">Sample</span>}</>;

/** Moves items by arrow buttons or by dragging the handle. */
export function useDragOrder(onMove) {
  const from = useRef(null); const [over, setOver] = useState(null);
  return index => ({
    handle: { draggable: true, title: 'Drag to reorder', onDragStart: event => { from.current = index; event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', ''); }, onDragEnd: () => { from.current = null; setOver(null); } },
    row: { onDragOver: event => { if (from.current !== null) { event.preventDefault(); setOver(index); } }, onDrop: event => { if (from.current === null) return; event.preventDefault(); if (from.current !== index) onMove(from.current, index); from.current = null; setOver(null); }, 'data-over': over === index || undefined }
  });
}
export const moved = (items, from, to) => { const next = [...items]; next.splice(to, 0, ...next.splice(from, 1)); return next; };
export const Handle = props => <span className="handle" aria-hidden="true" {...props}><svg width="14" height="20" viewBox="0 0 14 20" fill="currentColor">{[4, 10, 16].flatMap(y => [4, 10].map(x => <circle key={`${x}${y}`} cx={x} cy={y} r="1.6" />))}</svg></span>;
export const Arrows = ({ index, count, move, label }) => <span className="arrows"><button type="button" aria-label={`Move ${label} up`} disabled={!index} onClick={() => move(index, index - 1)}>↑</button><button type="button" aria-label={`Move ${label} down`} disabled={index === count - 1} onClick={() => move(index, index + 1)}>↓</button></span>;

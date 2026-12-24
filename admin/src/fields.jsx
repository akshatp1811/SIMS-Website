import { useId, useState } from 'react';
import { blocks, collections, emptyDoc } from '../../shared/schema.js';
import { useList } from './api.js';
import { MediaPicker } from './Media.jsx';
import { RichText } from './RichText.jsx';
import { Arrows, Dialog, Handle, moved, useDragOrder } from './ui.jsx';

/** Renders the right control for each schema field. `errors` maps a field path to its message. */
export function Fields({ fields, data, onChange, path = '', errors, context }) {
  return fields.map(field => { const at = path ? `${path}.${field.name}` : field.name; return <Field key={field.name} field={field} value={data[field.name]} at={at} errors={errors} context={context} onChange={value => onChange({ ...data, [field.name]: value })} />; });
}

function Field({ field, value, onChange, at, errors, context }) {
  const id = useId(), error = errors[at], invalid = !!error;
  const help = field.lockFor === 'system' && context.system ? 'This page is part of the website structure, so its address is fixed.' : field.help;
  const note = <>{help && <small className="help">{help}</small>}{error && <small className="error-text">{error}</small>}</>;
  if (field.type === 'boolean') return <div className="field check"><label><input type="checkbox" checked={!!value} onChange={event => onChange(event.target.checked)} />{field.label}</label>{note}</div>;
  if (['list', 'blocks', 'refs', 'image'].includes(field.type)) { const Control = { list: ListField, blocks: BlocksField, refs: RefsField, image: ImageField }[field.type]; return <fieldset className={`field group-field${invalid ? ' invalid' : ''}`}><legend>{field.label}{field.required && <Required />}</legend>{note}<Control field={field} value={value} onChange={onChange} at={at} errors={errors} context={context} /></fieldset>; }
  const props = { id, value: value ?? '', 'aria-invalid': invalid || undefined, onChange: event => onChange(event.target.value) };
  let control;
  if (field.type === 'textarea') control = <textarea rows={field.max && field.max < 300 ? 3 : 4} {...props} />;
  else if (field.type === 'lines') control = <LinesField {...props} value={value} onChange={onChange} />;
  else if (field.type === 'richtext') control = <RichText id={id} label={field.label} value={value} onChange={onChange} invalid={invalid} />;
  else if (field.type === 'select') control = <select {...props}>{field.options.map(([option, label]) => <option key={option} value={option}>{label}</option>)}</select>;
  else if (field.type === 'ref') control = <RefField {...props} to={field.to} />;
  else if (field.type === 'number') control = <input type="number" min={field.min} max={field.max} {...props} />;
  else if (field.type === 'date') control = <input type="date" {...props} />;
  else if (field.type === 'url') control = <LinkField {...props} onValue={onChange} />;
  else if (field.type === 'slug') control = <input {...props} disabled={context.system} placeholder="Created automatically" spellCheck="false" />;
  else if (field.suggest) control = <SuggestField {...props} name={field.name} type={context.type} />;
  else control = <input type="text" {...props} />;
  return <div className={`field${invalid ? ' invalid' : ''}`}><label htmlFor={id}>{field.label}{field.required && <Required />}{field.max && field.type !== 'number' && <span className={`count${(value || '').length > field.max ? ' over' : ''}`}>{(value || '').length} / {field.max}</span>}</label>{control}{note}</div>;
}
const Required = () => <span className="required"> (required)</span>;

function LinesField({ value, onChange, ...props }) {
  const [text, setText] = useState(value.join('\n')); const shown = text.split('\n').map(line => line.trim()).filter(Boolean).join('\n') === value.join('\n') ? text : value.join('\n');
  return <textarea {...props} rows={Math.min(12, Math.max(3, value.length + 1))} value={shown} onChange={event => { setText(event.target.value); onChange(event.target.value.split('\n').map(line => line.trim()).filter(Boolean)); }} />;
}
function RefField({ to, ...props }) { const { data } = useList(`/docs/${to}`); const title = collections[to].titleField; return <select {...props}><option value="">None</option>{data?.map(item => <option key={item.id} value={item.id}>{item.data[title]}</option>)}</select>; }
function SuggestField({ name, type, ...props }) { const { data } = useList(`/docs/${type}`); const values = [...new Set((data || []).map(item => item.data[name]).filter(Boolean))]; return <><input type="text" list={`${props.id}-list`} {...props} /><datalist id={`${props.id}-list`}>{values.map(item => <option key={item} value={item} />)}</datalist></>; }

function LinkField({ onValue, ...props }) {
  const [open, setOpen] = useState(false);
  return <div className="link-field"><input type="text" spellCheck="false" {...props} /><button type="button" className="secondary" onClick={() => setOpen(true)}>Choose page</button>{open && <PageChooser onClose={() => setOpen(false)} onPick={url => { onValue(url); setOpen(false); }} />}</div>;
}
function PageChooser({ onPick, onClose }) {
  const [type, setType] = useState('pages'), [search, setSearch] = useState(''); const { data } = useList(`/docs/${type}`); const title = collections[type].titleField;
  return <Dialog title="Choose a page to link to" onClose={onClose}><div className="toolbar"><select aria-label="Type" value={type} onChange={event => setType(event.target.value)}>{['pages', 'departments', 'treatments', 'centres', 'doctors', 'stories', 'articles'].map(name => <option key={name} value={name}>{collections[name].label}</option>)}</select><input type="search" aria-label="Search" placeholder="Search" value={search} onChange={event => setSearch(event.target.value)} /></div><ul className="choose-list">{data?.filter(item => item.data[title].toLowerCase().includes(search.toLowerCase())).map(item => <li key={item.id}><button type="button" onClick={() => onPick(item.path)}>{item.data[title]}<small>{item.path}</small></button></li>)}</ul></Dialog>;
}

function ImageField({ value, onChange, field }) {
  const [open, setOpen] = useState(false); const { data } = useList('/media'); const image = data?.find(item => item.id === value);
  return <div className="image-field">{image ? <img src={image.thumb} alt={image.alt} /> : <div className="image-empty">{value && data ? 'This photograph was deleted' : 'No photograph'}</div>}<div><p>{image?.name}</p><div className="button-row"><button type="button" className="secondary" onClick={() => setOpen(true)}>{value ? 'Change' : 'Choose'} {field.label === 'Logo' ? 'logo' : 'photograph'}</button>{value && <button type="button" className="plain-button" onClick={() => onChange('')}>Remove</button>}</div></div>{open && <MediaPicker onPick={onChange} onClose={() => setOpen(false)} />}</div>;
}

function RefsField({ field, value, onChange }) {
  const { data } = useList(`/docs/${field.to}`); const [adding, setAdding] = useState(false), [search, setSearch] = useState(''); const title = collections[field.to].titleField; const move = (from, to) => onChange(moved(value, from, to)); const drag = useDragOrder(move);
  const name = id => data?.find(item => item.id === id)?.data[title];
  return <><ul className="chosen">{value.map((id, index) => { const props = drag(index); return <li key={id} {...props.row}><Handle {...props.handle} /><span>{data ? name(id) || 'Deleted item' : ''}</span><Arrows index={index} count={value.length} move={move} label={name(id)} /><button type="button" className="plain-button" onClick={() => onChange(value.filter(entry => entry !== id))}>Remove</button></li>; })}</ul><button type="button" className="secondary" onClick={() => setAdding(true)}>Choose {collections[field.to].label.toLowerCase()}</button>
    {adding && <Dialog title={`Choose ${collections[field.to].label.toLowerCase()}`} onClose={() => setAdding(false)}><div className="toolbar"><input type="search" aria-label="Search" placeholder="Search" value={search} onChange={event => setSearch(event.target.value)} /></div><ul className="choose-list">{data?.filter(item => item.data[title].toLowerCase().includes(search.toLowerCase())).map(item => <li key={item.id}><label><input type="checkbox" checked={value.includes(item.id)} onChange={event => onChange(event.target.checked ? [...value, item.id] : value.filter(entry => entry !== item.id))} />{item.data[title]}</label></li>)}</ul><button type="button" className="primary" onClick={() => setAdding(false)}>Done</button></Dialog>}</>;
}

const hasError = (errors, at) => Object.keys(errors).some(key => key.startsWith(`${at}.`));
function ListField({ field, value, onChange, at, errors, context }) {
  const [open, setOpen] = useState(null); const move = (from, to) => { onChange(moved(value, from, to)); setOpen(null); }; const drag = useDragOrder(move); const noun = field.noun || 'item';
  return <><ol className="items">{value.map((item, index) => { const props = drag(index), title = item[field.itemLabel] || `New ${noun}`, expanded = open === index; return <li key={index} {...props.row} className={hasError(errors, `${at}.${index}`) ? 'invalid' : ''}><div className="item-head"><Handle {...props.handle} /><button type="button" className="item-title" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : index)}>{title}</button><Arrows index={index} count={value.length} move={move} label={title} /><button type="button" className="plain-button" onClick={() => { onChange(value.filter((_, position) => position !== index)); setOpen(null); }}>Remove</button></div>{expanded && <div className="item-body"><Fields fields={field.of} data={item} path={`${at}.${index}`} errors={errors} context={context} onChange={next => onChange(value.map((entry, position) => position === index ? next : entry))} /></div>}</li>; })}</ol>
    {value.length < (field.max || 60) && <button type="button" className="secondary" onClick={() => { onChange([...value, emptyDoc(field.of)]); setOpen(value.length); }}>Add {noun}</button>}</>;
}

function BlocksField({ value, onChange, at, errors, context }) {
  const [open, setOpen] = useState(null), [adding, setAdding] = useState(false); const move = (from, to) => onChange(moved(value, from, to)); const drag = useDragOrder(move); const newId = () => crypto.randomUUID?.() || `s${Date.now()}`;
  const update = (index, patch) => onChange(value.map((entry, position) => position === index ? { ...entry, ...patch } : entry));
  return <><ol className="items sections">{value.map((block, index) => { const definition = blocks[block.type], props = drag(index), expanded = open === block.id; return <li key={block.id} {...props.row} className={`${hasError(errors, `${at}.${index}`) ? 'invalid' : ''}${block.hidden ? ' is-hidden' : ''}`}><div className="item-head"><Handle {...props.handle} /><button type="button" className="item-title" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : block.id)}><strong>{definition.label}</strong><span>{block.data.heading || definition.hint}{block.hidden && ' (hidden)'}</span></button><Arrows index={index} count={value.length} move={move} label={definition.label} /></div>
    {expanded && <div className="item-body"><div className="button-row section-actions"><button type="button" className="secondary" onClick={() => update(index, { hidden: !block.hidden })}>{block.hidden ? 'Show on page' : 'Hide from page'}</button><button type="button" className="secondary" onClick={() => { const copy = { ...structuredClone(block), id: newId() }; onChange([...value.slice(0, index + 1), copy, ...value.slice(index + 1)]); }}>Duplicate</button><button type="button" className="danger" onClick={() => { if (confirm(`Remove the "${definition.label}" section from this page?`)) onChange(value.filter(entry => entry.id !== block.id)); }}>Remove section</button></div><Fields fields={definition.fields} data={block.data} path={`${at}.${index}.data`} errors={errors} context={context} onChange={data => update(index, { data })} /></div>}</li>; })}</ol><button type="button" className="primary" onClick={() => setAdding(true)}>Add section</button>
    {adding && <Dialog title="Add a section" onClose={() => setAdding(false)}><ul className="choose-list">{Object.entries(blocks).map(([type, definition]) => <li key={type}><button type="button" onClick={() => { const id = newId(); onChange([...value, { id, type, hidden: false, data: emptyDoc(definition.fields) }]); setOpen(id); setAdding(false); }}><strong>{definition.label}</strong><small>{definition.hint}</small></button></li>)}</ul></Dialog>}</>;
}

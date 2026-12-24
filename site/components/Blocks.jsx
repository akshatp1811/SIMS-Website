import { useSite } from '../context.js';
import { byId, pick, tel } from '../data.js';
import { Actions, Faqs, FilterLinks, Heading, Icon, IconTile, Lines, Link, Paragraphs, Photo, Rich, SampleTag, SectionHead, Steps } from './ui.jsx';
import { ArticleEntry, CompactCard, DepartmentCard, DoctorFace, StoryCard, TreatmentRow } from './cards.jsx';
import { ContactDetails, EnquiryForm } from './Forms.jsx';

const chosen = (all, ids, fallback) => ids.length ? pick(all, ids) : fallback(all);
export const latest = articles => [...articles].sort((a, b) => b.date.localeCompare(a.date));

function Hero({ data }) {
  const { site } = useSite(); const stats = data.sample && site.live ? [] : data.stats.filter(item => item.value);
  return <section className="hero"><div className="wrap"><div className="hero-text">{data.badge && <p className="chip"><Icon name="check" size={18} />{data.badge}</p>}<Heading title={data.heading} accent={data.accent} /><Paragraphs text={data.text} className="lead" /><Actions items={data.actions} />
    {stats.length > 0 && <><dl className="hero-stats">{stats.map((item, index) => <div key={index}><dt>{item.label}</dt><dd>{item.value}</dd></div>)}</dl><SampleTag item={data} /></>}</div>
    {data.image && <div className="hero-photo"><Photo id={data.image} eager sizes="(max-width: 860px) 100vw, 50vw" />{data.cardTitle && <div className="photo-card"><span className="round"><Icon name="emergency" /></span><div><strong>{data.cardTitle}</strong>{site.settings.emergencyPhone ? <a href={tel(site.settings.emergencyPhone)}>{data.cardText || site.settings.emergencyPhone}</a> : <Paragraphs text={data.cardText} />}</div>{data.cardLink[0] && <Link className="card-link" href={data.cardLink[0].url}>{data.cardLink[0].label}<Icon name="arrow" size={18} /></Link>}</div>}</div>}</div></section>;
}
const Tasks = ({ data }) => data.items.length ? <section className="tasks"><div className="wrap"><ul>{data.items.map((item, index) => <li key={index}><Link href={item.url}><strong>{item.title}</strong><span>{item.text}</span></Link></li>)}</ul></div></section> : null;

function Departments({ data }) {
  const { site } = useSite(); const items = chosen(site.departments, data.items, all => all); if (!items.length) return null;
  return <section className="section"><div className="wrap"><SectionHead {...data} /><ul className="cards">{items.map(item => <DepartmentCard key={item.id} item={item} />)}</ul></div></section>;
}
/** Two tabs made from radio buttons, so they work from the keyboard and without scripts. */
function Centres({ data }) {
  const { site, t } = useSite(); const items = chosen(site.centres, data.items, all => all.slice(0, 3)), treatments = pick(site.treatments, data.treatments); if (!items.length) return null;
  const list = <ul className="compacts">{items.map(item => <CompactCard key={item.id} item={item} />)}</ul>;
  return <section className="section"><div className="wrap"><SectionHead {...data} centred />{treatments.length ? <div className="tabs"><input type="radio" name="care-tab" id="tab-centres" className="sr-only" defaultChecked /><input type="radio" name="care-tab" id="tab-procedures" className="sr-only" /><div className="tab-labels"><label htmlFor="tab-centres">{t('centresTab')}</label><label htmlFor="tab-procedures">{t('proceduresTab')}</label></div><div className="tab-panel">{list}</div><div className="tab-panel"><ul className="compacts">{treatments.map(item => <CompactCard key={item.id} item={item} icon={byId(site.departments, item.department)?.icon} />)}</ul></div></div> : list}</div></section>;
}
function Doctors({ data }) {
  const { site, t } = useSite(); const items = chosen(site.doctors, data.items, all => { const featured = all.filter(item => item.featured); return (featured.length ? featured : all).slice(0, 3); }); if (!items.length) return null;
  return <section className="section section-white"><div className="wrap"><SectionHead {...data} /><div className="faces">{items.map(item => <DoctorFace key={item.id} doctor={item} />)}<a className="face-more" href="/doctors"><span className="round round-sand"><Icon name="users" size={24} /></span>{t('viewDoctors')}</a></div></div></section>;
}
function Treatments({ data }) {
  const { site } = useSite(); const items = chosen(site.treatments, data.items, all => all.filter(item => item.advanced)).slice(0, 8); if (!items.length) return null;
  return <section className="section"><div className={`wrap${data.image ? ' split' : ''}`}><div><SectionHead {...data} /><ul className="rows">{items.map(item => <TreatmentRow key={item.id} item={item} />)}</ul></div>{data.image && <div className="split-photo"><Photo id={data.image} sizes="(max-width: 860px) 100vw, 45vw" /></div>}</div></section>;
}
function Stories({ data }) {
  const { site } = useSite(); const items = chosen(site.stories, data.items, all => all.slice(0, 3)); if (!items.length) return null; const looks = data.style === 'plain' ? ['text', 'text', 'text'] : ['aqua', 'overlay', 'cream'];
  return <section className={`section${data.style === 'plain' ? ' section-grey' : ''}`}><div className="wrap"><SectionHead {...data} /><div className="stories">{items.map((item, index) => <StoryCard key={item.id} story={item} look={looks[index % 3]} />)}</div></div></section>;
}
function Articles({ data }) {
  const { site } = useSite(); const items = chosen(site.articles, data.items, all => latest(all).slice(0, 3)); if (!items.length) return null;
  return <section className="section section-line"><div className="wrap"><SectionHead {...data} /><div className="articles">{items.map((item, index) => <ArticleEntry key={item.id} article={item} lead={index === 0} />)}</div></div></section>;
}
/** Facilities in a repeating pattern of four: photograph, details, photograph with caption, details with photograph. */
export function FacilityMosaic({ items }) {
  return <div className="facilities">{items.map((item, index) => { const look = item.image ? ['cover', 'cover', 'caption', 'beside'][index % 4] : 'notes';
    return <article key={item.id} className={`facility facility-${look}`}>{item.image && <div className="facility-photo"><Photo id={item.image} sizes="(max-width: 860px) 100vw, 60vw" /></div>}<div className="facility-text">{look === 'notes' && <IconTile name={item.icon} tone="white" />}{look === 'cover' && <p className="facility-label"><Icon name={item.icon} />{item.category}</p>}<h3>{item.name}<SampleTag item={item} /></h3><p>{item.summary}</p><Lines items={item.points} /></div></article>; })}</div>;
}
function Facilities({ data }) {
  const { site } = useSite(); const items = chosen(site.facilities, data.items, all => all.slice(0, 4)); if (!items.length) return null;
  return <section className="section"><div className="wrap"><SectionHead {...data} centred /><FacilityMosaic items={items} /></div></section>;
}
export function GalleryGrid() {
  const { site, query } = useSite(); const categories = [...new Set(site.gallery.map(item => item.category))]; const current = categories.includes(query.category) ? query.category : '';
  const items = site.gallery.filter(item => (!current || item.category === current) && site.media[item.image]);
  return <><FilterLinks values={categories} current={current} name="category" label="Gallery categories" /><ul className="gallery" data-gallery>{items.map(item => { const image = site.media[item.image]; return <li key={item.id}><a className="card" href={`/media/${image.id}/${image.revision}/${image.widths.at(-1)}.webp`} data-caption={item.title}><Photo id={item.image} sizes="(max-width: 600px) 100vw, 33vw" /><span className="gallery-text"><span className="label">{item.category}</span><strong>{item.title}</strong></span></a></li>; })}</ul></>;
}
const Gallery = ({ data }) => <section className="section"><div className="wrap"><SectionHead {...data} /><GalleryGrid /></div></section>;
const Split = ({ data }) => <section className="section"><div className={`wrap split${data.side === 'left' ? ' split-left' : ''}${data.image ? '' : ' split-plain'}`}><div className="split-text">{data.heading && <h2>{data.heading}</h2>}<Rich html={data.body} /><Lines items={data.points} /><Actions items={data.actions} /></div>{data.image && <div className="split-photo"><Photo id={data.image} sizes="(max-width: 860px) 100vw, 45vw" /></div>}</div></section>;
function Panel({ data }) {
  return <section className="section"><div className="wrap"><div className={`panel${data.image ? ' has-photo' : ''}`}><div><SampleTag item={data} />{data.heading && <h2>{data.heading}</h2>}<Paragraphs text={data.text} /><ul className="panel-points">{data.items.map((item, index) => <li key={index}><span className="round round-white"><Icon name={item.icon || 'check'} /></span><div><h3>{item.title}</h3><Paragraphs text={item.text} /></div></li>)}</ul></div>{data.image && <figure className="panel-photo"><Photo id={data.image} sizes="(max-width: 860px) 100vw, 40vw" />{(data.caption || data.captionLabel) && <figcaption>{data.captionLabel && <span className="label">{data.captionLabel}</span>}{data.caption}</figcaption>}</figure>}</div></div></section>;
}
const Text = ({ data }) => <section className="section"><div className="wrap aside-layout">{data.heading ? <h2>{data.heading}</h2> : <span />}<Rich html={data.body} /></div></section>;
function Stats({ data }) {
  const items = data.items.filter(item => item.value); if (!items.length) return null;
  return <section className={`stats stats-${data.style}`}><div className="wrap"><div className="stats-box">{data.heading && <h2>{data.heading}</h2>}<dl>{items.map((item, index) => <div key={index}><dt>{item.label}{item.source && <small>{item.source}</small>}</dt><dd>{item.value}</dd></div>)}</dl><SampleTag item={data} /></div></div></section>;
}
const Recognition = ({ data }) => data.items.length ? <section className="section"><div className="wrap aside-layout"><SectionHead {...data} /><ul className="recognition">{data.items.map((item, index) => <li key={index}>{item.image && <Photo id={item.image} sizes="120px" decorative />}<div><strong>{item.name}</strong><span>{item.detail}</span></div></li>)}</ul></div></section> : null;
const StepsBlock = ({ data }) => data.items.length ? <section className="section"><div className="wrap aside-layout"><SectionHead {...data} /><Steps items={data.items} /></div></section> : null;
const People = ({ data }) => data.items.length ? <section className="section"><div className="wrap"><SectionHead {...data} /><ul className="people">{data.items.map((item, index) => <li key={index}>{item.image && <Photo id={item.image} sizes="260px" />}<h3>{item.name}</h3><p className="muted">{item.role}</p><Paragraphs text={item.text} /></li>)}</ul></div></section> : null;
const Faq = ({ data }) => data.items.length ? <section className="section section-line"><div className="wrap aside-layout"><h2>{data.heading}</h2><Faqs items={data.items} /></div></section> : null;
const Contact = ({ data }) => <section className="section"><div className="wrap"><SectionHead {...data} /><ContactDetails /></div></section>;
const Form = ({ data }) => <section className="section"><div className="wrap aside-layout"><SectionHead {...data} /><EnquiryForm kind={data.kind} /></div></section>;
function Cta({ data }) {
  const { site } = useSite(); const phone = site.settings.appointmentPhone || site.settings.phone, { email } = site.settings; const photo = ['panel', 'open'].includes(data.style) && data.image, note = data.noteTitle && !(data.sample && site.live);
  const text = <><h2>{data.heading}</h2><Paragraphs text={data.text} />{data.style === 'open' && (phone || email) && <ul className="contact-lines">{phone && <li className="cta-phone"><Icon name="phone" /><a href={tel(phone)}>{phone}</a></li>}{email && <li><Icon name="mail" /><a href={`mailto:${email}`}>{email}</a></li>}</ul>}<Actions items={data.actions} /></>;
  return <section className={`cta cta-${data.style}`}><div className="wrap"><div className={`cta-box${photo ? ' has-photo' : ''}`}><div className="cta-text">{text}</div>{photo && <div className="cta-photo"><Photo id={data.image} sizes="(max-width: 860px) 100vw, 40vw" />{note && <div className="cta-note"><Icon name="check" /><div><strong>{data.noteTitle}</strong><SampleTag item={data} /><Paragraphs text={data.noteText} /></div></div>}</div>}</div></div></section>;
}

const views = { hero: Hero, tasks: Tasks, departments: Departments, centres: Centres, doctors: Doctors, treatments: Treatments, stories: Stories, articles: Articles, facilities: Facilities, gallery: Gallery, split: Split, panel: Panel, text: Text, stats: Stats, recognition: Recognition, steps: StepsBlock, people: People, faq: Faq, contact: Contact, form: Form, cta: Cta };
/** Whole sections marked as unconfirmed disappear once the site is live. */
const unconfirmed = ['stats', 'panel'];
export function Blocks({ sections }) {
  const { site } = useSite();
  return sections.filter(section => !section.hidden && !(site.live && section.data.sample && unconfirmed.includes(section.type))).map(section => { const View = views[section.type]; return View ? <View key={section.id} data={section.data} /> : null; });
}

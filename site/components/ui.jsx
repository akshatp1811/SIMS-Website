import { useSite } from '../context.js';
import { Icon } from './icons.jsx';
export { Icon, IconTile } from './icons.jsx';


const external = url => /^https?:/i.test(url);
export const Link = ({ href, children, ...rest }) => <a href={href} {...(external(href) ? { rel: 'noopener', target: '_blank' } : {})} {...rest}>{children}</a>;

export function mediaUrl(image, width) {
  const size = image.widths.find(candidate => candidate >= width) || image.widths.at(-1);
  return `/media/${image.id}/${image.revision}/${size}.webp`;
}
/** Responsive photograph from the media library. Renders nothing if the photograph is missing. */
export function Photo({ id, sizes = '100vw', eager = false, className, decorative = false }) {
  const { site } = useSite(); const image = site.media[id];
  if (!image) return null;
  return <img className={className} src={mediaUrl(image, 960)} srcSet={image.widths.map(width => `/media/${image.id}/${image.revision}/${width}.webp ${width}w`).join(', ')} sizes={sizes} width={image.width} height={image.height} alt={decorative ? '' : image.alt} style={{ objectPosition: `${image.focus[0]}% ${image.focus[1]}%` }} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined} decoding="async" />;
}
export const Rich = ({ html, className = '' }) => html ? <div className={`prose ${className}`} dangerouslySetInnerHTML={{ __html: html }} /> : null;
export const Paragraphs = ({ text, className }) => text ? text.split(/\n\s*\n|\n/).filter(Boolean).map((line, index) => <p key={index} className={className}>{line}</p>) : null;

export function Actions({ items, quiet = false }) {
  const usable = items?.filter(item => item.label && item.url);
  if (!usable?.length) return null;
  return <div className="actions">{usable.map((item, index) => <Link key={index} href={item.url} className={quiet ? 'text-link' : index ? 'button button-outline' : 'button'}>{item.label}</Link>)}</div>;
}
/** Labels starter content while the site is being set up. Sample items never appear once the site is live. */
export function SampleTag({ item }) { const { t } = useSite(); return item.sample ? <span className="sample">{t('sampleTag')}</span> : null; }

export const SectionHead = ({ heading, text, actions, centred, children }) => (heading || text) ? <header className={`section-head${centred ? ' centred' : ''}`}>{heading && <h2>{heading}</h2>}<Paragraphs text={text} className="section-intro" /><Actions items={actions} quiet />{children}</header> : null;
export const Lines = ({ items, className = 'ticks' }) => items?.length ? <ul className={className}>{items.map(item => <li key={item}>{item}</li>)}</ul> : null;
export const Faqs = ({ items }) => items?.length ? <div className="faqs">{items.map((item, index) => <details key={index}><summary>{item.question}<Icon name="chevron" /></summary><div className="faq-answer"><Paragraphs text={item.answer} /></div></details>)}</div> : null;
export const Steps = ({ items }) => items?.length ? <ol className="steps">{items.map((item, index) => <li key={index}><h3>{item.title}</h3><Paragraphs text={item.text} /></li>)}</ol> : null;

export function Trail({ items }) {
  const { site } = useSite(); if (!items.filter(Boolean).length) return null;
  return <nav className="trail" aria-label="Breadcrumb"><ol><li><a href="/">{site.pages.find(page => page.id === 'home').title}</a></li>{items.filter(Boolean).map(item => <li key={item.url}><a href={item.url}>{item.title}</a></li>)}</ol></nav>;
}
/** Two-part heading: the second part sits on its own line in teal. */
export const Heading = ({ title, accent }) => <h1>{title}{accent && <> <span className="accent">{accent}</span></>}</h1>;
export function PageHead({ title, accent, badge, intro, image, actions, opening = image ? 'split' : 'plain', trail = [], tag, children }) {
  const photo = image && ['split', 'photo', 'banner'].includes(opening);
  return <header className={`page-head opening-${photo || !['split', 'photo', 'banner'].includes(opening) ? opening : 'plain'}`}><div className="wrap"><div className="page-head-text"><Trail items={trail} />{badge && <p className="chip">{badge}</p>}{tag}<Heading title={title} accent={accent} /><Paragraphs text={intro} className="lead" /><Actions items={actions} />{children}</div>{photo && <div className="page-head-photo"><Photo id={image} eager sizes="(max-width: 860px) 100vw, 60vw" /></div>}</div></header>;
}
export function Pager({ total, size, page, params }) {
  const pages = Math.ceil(total / size); if (pages < 2) return null;
  const href = number => `?${new URLSearchParams({ ...params, page: number })}`;
  return <nav className="pager" aria-label="Pages">{Array.from({ length: pages }, (_, index) => index + 1).map(number => <a key={number} href={href(number)} aria-current={number === page ? 'page' : undefined}>{number}</a>)}</nav>;
}
export function paginate(items, query, size) {
  const page = Math.min(Math.max(1, parseInt(query.page, 10) || 1), Math.max(1, Math.ceil(items.length / size)));
  return { page, size, total: items.length, items: items.slice((page - 1) * size, page * size) };
}
/** Shows the first items of a list, with a link that adds more. */
export function LoadMore({ total, shown, params = {} }) {
  const { t } = useSite(); if (shown >= total) return null;
  return <p className="load-more"><a className="button button-sand" href={`?${new URLSearchParams({ ...params, show: shown + 6 })}`} data-keep-scroll><Icon name="chevron" />{t('loadMore')}</a></p>;
}
export const showCount = (query, size = 6) => Math.min(600, Math.max(size, parseInt(query.show, 10) || size));
/** Category links that filter a list. Works as ordinary page links. */
export function FilterLinks({ values, current, name, label, labels = {} }) {
  const { t } = useSite(); if (values.length < 2) return null;
  return <nav className="filter-links" aria-label={label}>{['', ...values].map(value => <a key={value} href={value ? `?${new URLSearchParams({ [name]: value })}` : '?'} aria-current={value === current ? 'true' : undefined}>{labels[value] || value || t('filterAll')}</a>)}</nav>;
}

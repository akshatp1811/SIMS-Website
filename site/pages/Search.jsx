import { useSite } from '../context.js';
import { page, search } from '../data.js';
import { Icon, PageHead, SampleTag } from '../components/ui.jsx';

const SearchForm = ({ query = '' }) => { const { offline, t } = useSite(); return offline ? null : <form action="/search" role="search" className="finder" data-finder><div className="search-box search-large"><label className="sr-only" htmlFor="q">{t('search')}</label><input id="q" name="q" type="search" defaultValue={query} placeholder={t('search')} /><button aria-label={t('search')}><Icon name="search" /></button></div><div data-results /></form>; };
export function SearchPage({ query }) {
  const { site, t } = useSite(); const results = search(site, query).slice(0, 60);
  return <><PageHead title={t('search')}><SearchForm query={query} /></PageHead><div className="wrap listing">{query && (results.length ? <ul className="results">{results.map(item => <li key={item.url}><p className="muted">{item.kind}</p><h2><a href={item.url}>{item.title}</a><SampleTag item={item} /></h2><p>{item.summary}</p></li>)}</ul> : <p className="empty" role="status">{t('noResults')}</p>)}</div></>;
}
export function NotFound() {
  const { site, t } = useSite();
  return <><PageHead title={t('notFoundTitle')} intro={t('notFoundText')}><SearchForm /></PageHead><div className="wrap listing"><ul className="index index-two">{['doctors', 'departments', 'treatments', 'contact'].map(id => page(site, id)).filter(Boolean).map(item => <li key={item.id}><a href={item.url}><span className="index-name">{item.title}</span><span className="index-note">{item.intro}</span></a></li>)}</ul></div></>;
}

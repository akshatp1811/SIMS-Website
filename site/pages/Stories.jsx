import { useSite } from '../context.js';
import { byId, formatDate, page, pick, readingTime } from '../data.js';
import { ArticleEntry, StoryMosaic } from '../components/cards.jsx';
import { latest } from '../components/Blocks.jsx';
import { FilterLinks, LoadMore, showCount, PageHead, Pager, paginate, Photo, Rich, SampleTag } from '../components/ui.jsx';

export function StoryList() {
  const { site, query, t } = useSite(); const names = [...new Set(site.stories.map(item => byId(site.departments, item.department)?.name).filter(Boolean))], current = names.includes(query.department) ? query.department : '';
  const items = site.stories.filter(item => !current || byId(site.departments, item.department)?.name === current); if (!site.stories.length) return <p className="empty">{t('noStories')}</p>;
  return <><FilterLinks values={names} current={current} name="department" label={t('filterDepartment')} /><StoryMosaic items={items.slice(0, showCount(query))} /><LoadMore total={items.length} shown={Math.min(items.length, showCount(query))} params={current ? { department: current } : {}} /></>;
}
const youtubeId = url => /^https:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/.exec(url)?.[1];
export function StoryPage({ item }) {
  const { site, t } = useSite(); const video = youtubeId(item.videoUrl); const links = [[site.departments, item.department], [site.doctors, item.doctor], [site.treatments, item.treatment]].map(([list, id]) => byId(list, id)).filter(Boolean);
  return <><PageHead title={item.title} trail={[page(site, 'patient-stories')]} tag={<SampleTag item={item} />} image={video ? '' : item.image} /><div className="wrap detail"><div className="detail-main"><blockquote className="pull"><p>{item.quote}</p><footer>{item.patientName}</footer></blockquote>{video && <iframe className="video" src={`https://www.youtube-nocookie.com/embed/${video}`} title={item.title} loading="lazy" allowFullScreen />}{!video && item.videoUrl && <p><a href={item.videoUrl} rel="noopener">Watch the video</a></p>}<Rich html={item.body} /><p className="medical-note">{t('medicalNote')}</p></div><aside className="detail-side">{links.length > 0 && <section><ul className="plain">{links.map(entry => <li key={entry.id}><a href={entry.url}>{entry.name}</a></li>)}</ul></section>}</aside></div></>;
}
export function ArticleList() {
  const { site, query } = useSite(); const categories = [...new Set(site.articles.map(item => item.category))], current = categories.includes(query.category) ? query.category : '';
  const shown = paginate(latest(site.articles).filter(item => !current || item.category === current), query, 12);
  return <><FilterLinks values={categories} current={current} name="category" label="Article categories" /><div className="articles articles-grid">{shown.items.map((item, index) => <ArticleEntry key={item.id} article={item} lead={index === 0 && shown.page === 1} />)}</div><Pager {...shown} params={current ? { category: current } : {}} /></>;
}
export function ArticlePage({ item }) {
  const { site, t } = useSite(); const reviewer = byId(site.doctors, item.reviewer), departments = pick(site.departments, item.departments), more = latest(site.articles).filter(entry => entry.id !== item.id).slice(0, 2);
  return <article><PageHead title={item.title} intro={item.summary} trail={[page(site, 'health-library')]} tag={<SampleTag item={item} />}><p className="byline">{item.author && <span>Written by {item.author}</span>}{reviewer && <span>Medically reviewed by <a href={reviewer.url}>{reviewer.name}</a></span>}<span>{formatDate(item.date)}</span><span>{readingTime(item.body)} min read</span></p></PageHead>
    <div className="wrap detail"><div className="detail-main">{item.image && <div className="article-hero"><Photo id={item.image} eager sizes="(max-width: 860px) 100vw, 760px" /></div>}<Rich html={item.body} /><p className="medical-note">{t('medicalNote')}</p></div><aside className="detail-side">{departments.length > 0 && <section><h2>{t('filterDepartment')}</h2><ul className="plain">{departments.map(entry => <li key={entry.id}><a href={entry.url}>{entry.name}</a></li>)}</ul></section>}{more.length > 0 && <section><h2>{t('relatedArticles')}</h2><ul className="plain">{more.map(entry => <li key={entry.id}><a href={entry.url}>{entry.title}</a></li>)}</ul></section>}</aside></div></article>;
}

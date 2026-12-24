import { useSite } from '../context.js';
import { byId, formatDate, pick, readingTime } from '../data.js';
import { Icon, IconTile, Photo, SampleTag } from './ui.jsx';

const Silhouette = () => <svg viewBox="0 0 160 190" aria-hidden="true" preserveAspectRatio="xMidYMax slice"><circle cx="80" cy="78" r="33" /><path d="M14 190c0-42 28-66 66-66s66 24 66 66z" /></svg>;
export const Portrait = ({ doctor, sizes = '200px', eager }) => <div className="portrait">{doctor.photo ? <Photo id={doctor.photo} sizes={sizes} eager={eager} /> : <Silhouette />}</div>;

export function DoctorEntry({ doctor }) {
  const { site, t } = useSite(); const departments = pick(site.departments, doctor.departments);
  return <article className="card doctor"><div className="doctor-photo"><Portrait doctor={doctor} sizes="(max-width: 700px) 100vw, 400px" />{departments[0] && <a className="chip" href={departments[0].url}>{departments[0].name}</a>}</div><div className="doctor-text"><SampleTag item={doctor} /><h3><a href={doctor.url}>{doctor.name}</a></h3><p className="doctor-role">{doctor.designation}</p>{doctor.summary && <p className="clamp">{doctor.summary}</p>}<p className="doctor-facts">{doctor.qualifications && <span className="pill">{doctor.qualifications}</span>}{doctor.experienceYears ? <span>{doctor.experienceYears} {t('years')}</span> : null}</p>
    {doctor.acceptsAppointments && <a className="button button-block" href={`/book-appointment?doctor=${doctor.id}#form`}>{t('bookWith')}<span className="sr-only"> with {doctor.name}</span></a>}</div></article>;
}
/** Photograph, department, name and role. Used on the homepage. */
export function DoctorFace({ doctor }) {
  const { site } = useSite(); const department = byId(site.departments, doctor.departments[0]);
  return <article className="face"><Portrait doctor={doctor} sizes="(max-width: 700px) 50vw, 300px" /><p className="face-tags">{department && <span className="pill">{department.name}</span>}<SampleTag item={doctor} /></p><h3><a href={doctor.url}>{doctor.name}</a></h3><p>{doctor.designation}</p></article>;
}
/** Also used for centres of excellence. */
export function DepartmentCard({ item }) {
  const { t } = useSite();
  return <li className="card linked"><IconTile name={item.icon} /><h3><a href={item.url}>{item.name}</a><SampleTag item={item} /></h3><p>{item.summary}</p><span className="card-link" aria-hidden="true">{t('viewDetails')}<Icon name="arrow" size={18} /></span></li>;
}
export function TreatmentCard({ item, icon }) {
  const { t } = useSite();
  return <li className="card linked"><IconTile name={icon} tone="bare" /><h3><a href={item.url}>{item.name}</a><SampleTag item={item} /></h3><p>{item.summary}</p><span className="card-link" aria-hidden="true">{t('viewDetails')}<Icon name="arrow" size={18} /></span></li>;
}
export const TreatmentRow = ({ item }) => <li className="linked row"><div><h4><a href={item.url}>{item.name}</a><SampleTag item={item} /></h4><p>{item.tagline || item.summary}</p></div><Icon name="arrow" /></li>;
export const CompactCard = ({ item, icon }) => <li className="linked compact"><IconTile name={icon || item.icon} tone="sand" /><div><h3><a href={item.url}>{item.name}</a><SampleTag item={item} /></h3><p>{item.tagline || item.summary}</p></div></li>;
export const IndexEntry = ({ item, note }) => <li><a href={item.url}><span className="index-name">{item.name}<SampleTag item={item} /></span><span className="index-note">{note ?? item.summary}</span></a></li>;
export const TreatmentIndex = ({ items }) => { const { site } = useSite(); return <ul className="index">{items.map(item => <IndexEntry key={item.id} item={item} note={byId(site.departments, item.department)?.name} />)}</ul>; };

const initials = name => name.split(/\s+/).map(word => word[0]).filter(Boolean).slice(0, 2).join('').toUpperCase();
function StoryBy({ story }) {
  const { site } = useSite(); const department = byId(site.departments, story.department);
  return <p className="story-by"><span className="avatar" aria-hidden="true">{initials(story.patientName)}</span><span><strong>{story.patientName}</strong>{department && <span>{department.name}</span>}</span></p>;
}
const VideoMark = ({ story }) => story.videoUrl ? <span className="play"><Icon name="play" size={28} /></span> : null;
/** One story as a card. Styles that need a photograph fall back to text when there is none. */
export function StoryCard({ story, look }) {
  const { t } = useSite(); const style = ['feature', 'photo', 'overlay'].includes(look) && !story.image ? 'text' : look;
  const title = <h3><a href={story.url}>{story.title}</a></h3>, more = <span className="card-link" aria-hidden="true">{t('readStory')}<Icon name="arrow" size={18} /></span>, picture = story.image && <Photo id={story.image} sizes="(max-width: 860px) 100vw, 60vw" />;
  if (style === 'feature' || style === 'photo') return <article className={`linked story story-${style}`}><div className="story-image">{picture}<VideoMark story={story} /></div><SampleTag item={story} />{title}<StoryLine story={story} /></article>;
  if (style === 'overlay') return <article className="linked story story-overlay">{picture}<VideoMark story={story} /><div><SampleTag item={story} />{title}<StoryLine story={story} /></div></article>;
  if (style === 'wide') return <article className="linked story story-wide">{picture && <div className="story-image">{picture}</div>}<div><SampleTag item={story} />{title}<blockquote>{story.quote}</blockquote>{more}</div></article>;
  if (style === 'sand') return <article className="linked story story-sand"><Icon name="quote" size={36} /><blockquote>{story.quote}</blockquote><div><SampleTag item={story} /><h3><a href={story.url} aria-label={story.title}>{story.patientName}</a></h3><StoryLine story={story} bare />{more}</div></article>;
  return <article className={`linked story story-${style}`}><SampleTag item={story} />{title}<blockquote>{story.quote}</blockquote><StoryBy story={story} /></article>;
}
function StoryLine({ story, bare }) {
  const { site } = useSite(); const department = byId(site.departments, story.department);
  return <p className="story-line">{!bare && <span>{story.patientName}</span>}{department && <strong>{department.name}</strong>}</p>;
}
const mosaic = ['feature', 'sand', 'photo', 'text', 'overlay', 'wide'];
export const StoryMosaic = ({ items }) => <div className="story-mosaic">{items.map((item, index) => <StoryCard key={item.id} story={item} look={mosaic[index % 6]} />)}</div>;
export function ArticleEntry({ article, lead = false }) {
  return <article className={`article${lead ? ' article-lead' : ''}`}>{article.image && <div className="article-image"><Photo id={article.image} decorative sizes={lead ? '(max-width: 860px) 100vw, 50vw' : '(max-width: 860px) 100vw, 30vw'} /></div>}<div><p className="muted">{article.category}</p><h3><a href={article.url}>{article.title}</a></h3><p>{article.summary}</p><p className="muted">{formatDate(article.date)}, {readingTime(article.body)} min read</p></div></article>;
}

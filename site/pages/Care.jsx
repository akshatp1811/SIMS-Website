import { useSite } from '../context.js';
import { byId, doctorsIn, page, pick } from '../data.js';
import { ArticleEntry, DepartmentCard, DoctorEntry, IndexEntry, TreatmentCard, TreatmentIndex, TreatmentRow } from '../components/cards.jsx';
import { Faqs, FilterLinks, Icon, IconTile, Lines, LoadMore, PageHead, Rich, SampleTag, SectionHead, showCount, Steps } from '../components/ui.jsx';

const Section = ({ id, title, children, show = true }) => show ? <section id={id}><h2>{title}</h2>{children}</section> : null;
/** Links to the parts of a long page that exist. */
const Contents = ({ items }) => items.length > 2 ? <nav className="contents" aria-label="On this page"><ul>{items.map(([id, label]) => <li key={id}><a href={`#${id}`}>{label}</a></li>)}</ul></nav> : null;
const bookLink = department => ({ url: `/book-appointment?department=${department.id}#form` });

export function DepartmentList({ page }) {
  const { site, query, t } = useSite(); const groups = [...new Set(site.departments.map(item => item.group))], current = groups.includes(query.type) ? query.type : '';
  const items = site.departments.filter(item => !current || item.group === current), shown = items.slice(0, showCount(query));
  return <><div className="head-row"><SectionHead heading={page.listHeading} text={page.listText} /><FilterLinks values={groups} current={current} name="type" label={t('filterDepartment')} /></div><ul className="cards">{shown.map(item => <DepartmentCard key={item.id} item={item} />)}</ul><LoadMore total={items.length} shown={shown.length} params={current ? { type: current } : {}} /></>;
}
export function DepartmentPage({ item }) {
  const { site, t } = useSite(); const treatments = site.treatments.filter(entry => entry.department === item.id), doctors = doctorsIn(site, item.id), articles = site.articles.filter(entry => entry.departments.includes(item.id)).slice(0, 3);
  const parts = [['conditions', t('conditions'), item.conditions.length], ['services', t('services'), item.services.length], ['treatments', t('departmentTreatments'), treatments.length], ['doctors', t('departmentDoctors'), doctors.length], ['when', t('whenToVisit'), item.whenToVisit], ['questions', t('questions'), item.faqs.length]].filter(part => part[2]);
  return <><PageHead title={item.name} intro={item.summary} image={item.image} trail={[page(site, 'departments')]} tag={<SampleTag item={item} />} actions={[{ label: t('bookWith'), ...bookLink(item) }, ...(item.phone ? [{ label: `${t('callUs')} ${item.phone}`, url: `tel:${item.phone.replace(/[^\d+]/g, '')}` }] : [])]} />
    <div className="wrap detail detail-contents"><aside className="detail-side"><Contents items={parts} /></aside><div className="detail-main"><Rich html={item.overview} className="prose-large" /><Section id="conditions" title={t('conditions')} show={item.conditions.length}><Lines items={item.conditions} className="ticks two" /></Section><Section id="services" title={t('services')} show={item.services.length}><Lines items={item.services} className="ticks two" /></Section>
      <Section id="treatments" title={t('departmentTreatments')} show={treatments.length}><ul className="index">{treatments.map(entry => <IndexEntry key={entry.id} item={entry} />)}</ul></Section><Section id="doctors" title={t('departmentDoctors')} show={doctors.length}><div className="doctors">{doctors.map(doctor => <DoctorEntry key={doctor.id} doctor={doctor} />)}</div></Section>
      <Section id="when" title={t('whenToVisit')} show={item.whenToVisit}><Rich html={item.whenToVisit} /></Section><Section id="questions" title={t('questions')} show={item.faqs.length}><Faqs items={item.faqs} /></Section><Section title={t('relatedArticles')} show={articles.length}><div className="articles articles-plain">{articles.map(article => <ArticleEntry key={article.id} article={article} />)}</div></Section><p className="medical-note">{t('medicalNote')}</p></div></div></>;
}

export function TreatmentList() {
  const { site, query, offline, t } = useSite(); const department = site.departments.find(item => item.slug === query.department), words = String(query.q || '').toLowerCase().split(/\s+/).filter(Boolean);
  const items = site.treatments.filter(item => (!department || item.department === department.id) && words.every(word => `${item.name} ${item.summary}`.toLowerCase().includes(word))).sort((a, b) => a.name.localeCompare(b.name));
  const letters = [...new Set(items.map(item => item.name[0].toUpperCase()))];
  return <>{!offline && <form className="filters" data-autosubmit><div className="field"><label htmlFor="q">{t('treatmentSearch')}</label><div className="search-box"><input id="q" name="q" type="search" defaultValue={query.q || ''} /><button aria-label={t('search')}><Icon name="search" /></button></div></div><div className="field"><label htmlFor="department">{t('filterDepartment')}</label><select id="department" name="department" defaultValue={department?.slug || ''}><option value="">{t('filterAll')}</option>{site.departments.map(item => <option key={item.id} value={item.slug}>{item.name}</option>)}</select></div></form>}
    {letters.length > 4 && <nav className="letters" aria-label="Jump to a letter">{letters.map(letter => <a key={letter} href={`#letter-${letter}`}>{letter}</a>)}</nav>}{items.length ? <div className="az">{letters.map(letter => <section key={letter} id={`letter-${letter}`}><h2>{letter}</h2><TreatmentIndex items={items.filter(item => item.name[0].toUpperCase() === letter)} /></section>)}</div> : <p className="empty">{t('noResults')}</p>}</>;
}
/** The first department is shown as cards, the others as compact rows side by side. */
export function AdvancedList({ page: current }) {
  const { site } = useSite(); const items = site.treatments.filter(item => item.advanced), library = page(site, 'treatments');
  const groups = site.departments.map(department => [department, items.filter(item => item.department === department.id)]).filter(([, list]) => list.length).sort(([a], [b]) => (b.id === items[0].department) - (a.id === items[0].department));
  return <><div className="head-row"><SectionHead heading={current.listHeading} text={current.listText} />{library && <a className="text-link" href={library.url}>{library.title}<Icon name="arrow" size={18} /></a>}</div><div className="procedures">{groups.map(([department, list], index) => <section key={department.id}><h3><IconTile name={department.icon} tone={index ? 'mint' : 'sand'} /><a href={department.url}>{department.name}</a></h3><ul className={index ? 'rows' : 'cards'}>{list.map(item => index ? <TreatmentRow key={item.id} item={item} /> : <TreatmentCard key={item.id} item={item} icon={department.icon} />)}</ul></section>)}</div></>;
}
export function TreatmentPage({ item }) {
  const { site, t } = useSite(); const department = byId(site.departments, item.department), doctors = site.doctors.filter(doctor => doctor.treatments.includes(item.id));
  const parts = [['why', t('treatmentWhy'), item.why], ['prepare', t('treatmentPreparation'), item.preparation], ['steps', t('treatmentSteps'), item.steps.length], ['recovery', t('treatmentRecovery'), item.recovery], ['risks', t('treatmentRisks'), item.risks], ['doctors', t('treatmentDoctors'), doctors.length], ['questions', t('questions'), item.faqs.length]].filter(part => part[2]);
  return <><PageHead title={item.name} intro={item.summary} image={item.image} trail={[page(site, 'treatments'), department && { url: department.url, title: department.name }]} tag={<SampleTag item={item} />} actions={department ? [{ label: t('bookWith'), ...bookLink(department) }] : []} />
    <div className="wrap detail detail-contents"><aside className="detail-side"><Contents items={parts} /></aside><div className="detail-main"><Rich html={item.overview} className="prose-large" /><Section id="why" title={t('treatmentWhy')} show={item.why}><Rich html={item.why} /></Section><Section id="prepare" title={t('treatmentPreparation')} show={item.preparation}><Rich html={item.preparation} /></Section><Section id="steps" title={t('treatmentSteps')} show={item.steps.length}><Steps items={item.steps} /></Section><Section id="recovery" title={t('treatmentRecovery')} show={item.recovery}><Rich html={item.recovery} /></Section><Section id="risks" title={t('treatmentRisks')} show={item.risks}><Rich html={item.risks} /></Section>
      <Section id="doctors" title={t('treatmentDoctors')} show={doctors.length}><div className="doctors">{doctors.map(doctor => <DoctorEntry key={doctor.id} doctor={doctor} />)}</div></Section><Section id="questions" title={t('questions')} show={item.faqs.length}><Faqs items={item.faqs} /></Section><p className="medical-note">{t('medicalNote')}</p></div></div></>;
}

export function CentreList() {
  const { site } = useSite();
  return <ul className="cards cards-two">{site.centres.map(item => <DepartmentCard key={item.id} item={item} />)}</ul>;
}
export function CentrePage({ item }) {
  const { site, t } = useSite(); const departments = pick(site.departments, item.departments), treatments = pick(site.treatments, item.treatments), doctors = site.doctors.filter(doctor => doctor.departments.some(id => item.departments.includes(id)));
  return <><PageHead title={item.name} intro={item.summary} image={item.image} trail={[page(site, 'centres-of-excellence')]} tag={<SampleTag item={item} />} actions={departments[0] ? [{ label: t('bookWith'), ...bookLink(departments[0]) }] : []} />
    <div className="wrap detail"><div className="detail-main"><Rich html={item.overview} className="prose-large" /><Section title={t('organised')} show={item.highlights.length}><dl className="highlights">{item.highlights.map((entry, index) => <div key={index}><dt>{entry.title}</dt><dd>{entry.text}</dd></div>)}</dl></Section><Section title={t('departmentTreatments')} show={treatments.length}><TreatmentIndex items={treatments} /></Section><Section title={t('departmentDoctors')} show={doctors.length}><div className="doctors">{doctors.map(doctor => <DoctorEntry key={doctor.id} doctor={doctor} />)}</div></Section><p className="medical-note">{t('medicalNote')}</p></div>
      <aside className="detail-side">{departments.length > 0 && <section><h2>{t('involved')}</h2><ul className="plain">{departments.map(entry => <li key={entry.id}><a href={entry.url}>{entry.name}</a></li>)}</ul></section>}</aside></div></>;
}

import { useSite } from '../context.js';
import { page, pick } from '../data.js';
import { DoctorEntry, Portrait, TreatmentIndex } from '../components/cards.jsx';
import { FilterLinks, Icon, Lines, LoadMore, Rich, SampleTag, showCount } from '../components/ui.jsx';

export function DoctorList() {
  const { site, query, offline, t } = useSite();
  const department = site.departments.find(item => item.slug === query.department), words = String(query.q || '').toLowerCase().split(/\s+/).filter(Boolean);
  const matches = site.doctors.filter(doctor => (!department || doctor.departments.includes(department.id)) && words.every(word => [doctor.name, doctor.designation, doctor.languages, doctor.summary, ...doctor.expertise, ...pick(site.departments, doctor.departments).map(item => item.name)].join(' ').toLowerCase().includes(word)));
  const shown = matches.slice(0, showCount(query)), labels = Object.fromEntries(site.departments.map(item => [item.slug, item.name])), staffed = site.departments.filter(item => site.doctors.some(doctor => doctor.departments.includes(item.id)));
  return <><div className="filter-bar"><FilterLinks values={staffed.map(item => item.slug)} labels={labels} current={department?.slug || ''} name="department" label={t('filterDepartment')} /><p className="result-count" role="status">{t('showing')} {shown.length} / {matches.length}</p>{!offline && <form role="search"><div className="search-box"><label className="sr-only" htmlFor="q">{t('doctorSearch')}</label><button aria-label={t('search')}><Icon name="search" /></button><input id="q" name="q" type="search" placeholder={t('doctorSearch')} defaultValue={query.q || ''} /></div></form>}</div>
    {shown.length ? <div className="doctors">{shown.map(doctor => <DoctorEntry key={doctor.id} doctor={doctor} />)}</div> : <p className="empty">{t(site.doctors.length ? 'noResults' : 'noDoctors')}</p>}<LoadMore total={matches.length} shown={shown.length} params={{ ...(query.q ? { q: query.q } : {}), ...(department ? { department: department.slug } : {}) }} /></>;
}

export function DoctorPage({ item }) {
  const { site, t } = useSite(); const departments = pick(site.departments, item.departments), treatments = pick(site.treatments, item.treatments);
  const facts = [[t('qualifications'), item.qualifications], [t('experience'), item.experienceYears && `${item.experienceYears} ${t('years')}`], [t('languages'), item.languages], [t('registration'), item.registration]].filter(([, value]) => value);
  return <><header className="page-head doctor-head"><div className="wrap"><Portrait doctor={item} sizes="(max-width: 860px) 60vw, 320px" eager /><div className="page-head-text"><nav className="trail" aria-label="Breadcrumb"><ol><li><a href="/doctors">{page(site, 'doctors').title}</a></li>{departments.map(entry => <li key={entry.id}><a href={entry.url}>{entry.name}</a></li>)}</ol></nav><SampleTag item={item} /><h1>{item.name}</h1><p className="lead">{item.designation}</p>
    {facts.length > 0 && <dl className="facts facts-inline">{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>}{item.acceptsAppointments && <div className="actions"><a className="button" href={`/book-appointment?doctor=${item.id}#form`}>{t('bookWith')}</a></div>}</div></div></header>
    <div className="wrap detail"><div className="detail-main">{(item.bio || item.summary) && <section><h2>{t('aboutDoctor')}</h2>{item.bio ? <Rich html={item.bio} /> : <p>{item.summary}</p>}</section>}{item.expertise.length > 0 && <section><h2>{t('expertise')}</h2><Lines items={item.expertise} className="ticks two" /></section>}{treatments.length > 0 && <section><h2>{t('departmentTreatments')}</h2><TreatmentIndex items={treatments} /></section>}</div>
      <aside className="detail-side">{item.schedule.length > 0 && <section><h2>{t('schedule')}</h2><dl className="facts">{item.schedule.map((entry, index) => <div key={index}><dt>{entry.days}</dt><dd>{entry.time}</dd></div>)}</dl></section>}{item.training.length > 0 && <section><h2>{t('training')}</h2><Lines items={item.training} className="plain" /></section>}{item.memberships.length > 0 && <section><h2>{t('memberships')}</h2><Lines items={item.memberships} className="plain" /></section>}</aside></div></>;
}

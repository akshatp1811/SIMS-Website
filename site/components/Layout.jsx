import { useSite } from '../context.js';
import { byId, tel } from '../data.js';
import { Icon, Link, Photo, mediaUrl } from './ui.jsx';

const isCurrent = (path, url) => url !== '/' && (path === url || path.startsWith(`${url}/`)) ? 'page' : undefined;

function Head({ route, assets, publicUrl }) {
  const { site, path, query } = useSite(); const { settings } = site;
  const title = route.title ? `${route.title} | ${settings.name}` : [settings.name, settings.descriptor].filter(Boolean).join(', ');
  const description = (route.description || settings.description || '').slice(0, 200), canonical = publicUrl + (path === '/' ? '/' : path);
  const share = site.media[route.image] || site.media[settings.shareImage]; const shareUrl = share && `${publicUrl}/media/${share.id}/${share.revision}/share.jpg`;
  const noindex = route.noindex || !site.live || site.preview || 'page' in query;
  return <head><meta charSet="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>{title}</title>
    {description && <meta name="description" content={description} />}{noindex ? <meta name="robots" content="noindex" /> : null}{route.status !== 404 && <link rel="canonical" href={canonical} />}
    <meta property="og:site_name" content={settings.name} /><meta property="og:title" content={route.title || settings.name} /><meta property="og:description" content={description} /><meta property="og:type" content={route.type === 'articles' ? 'article' : 'website'} /><meta property="og:url" content={canonical} />{shareUrl && <><meta property="og:image" content={shareUrl} /><meta name="twitter:card" content="summary_large_image" /></>}
    <meta name="theme-color" content="#006a65" /><link rel="icon" href="/icon.svg" type="image/svg+xml" />
    {assets.fonts.map(file => <link key={file} rel="preload" href={file} as="font" type="font/woff2" crossOrigin="" />)}{assets.styles.map(file => <link key={file} rel="stylesheet" href={file} />)}<script type="module" src={assets.script} />
    <StructuredData route={route} publicUrl={publicUrl} canonical={canonical} /></head>;
}

function StructuredData({ route, publicUrl, canonical }) {
  const { site } = useSite(); const { settings } = site; const { item, type } = route;
  const drop = object => Object.fromEntries(Object.entries(object).filter(([, value]) => value && (!Array.isArray(value) || value.length)));
  const hospital = drop({ '@type': 'Hospital', '@id': `${publicUrl}/#hospital`, name: settings.name, url: publicUrl, telephone: settings.phone, email: settings.email, address: settings.address?.replace(/\s*\n\s*/g, ', '), sameAs: settings.socials.map(link => link.url), logo: site.media[settings.logo] && publicUrl + mediaUrl(site.media[settings.logo], 480) });
  const graph = [hospital];
  if (route.trail) graph.push({ '@type': 'BreadcrumbList', itemListElement: [...route.trail.filter(Boolean), item].map((entry, index) => ({ '@type': 'ListItem', position: index + 1, name: entry.title || entry.name, item: publicUrl + entry.url })) });
  if (type === 'doctors') graph.push(drop({ '@type': 'Physician', name: item.name, url: canonical, medicalSpecialty: item.departments.map(id => byId(site.departments, id)?.name).filter(Boolean), description: item.summary, parentOrganization: { '@id': hospital['@id'] } }));
  if (type === 'articles') graph.push(drop({ '@type': 'Article', headline: item.title, datePublished: item.date, dateModified: item.updatedAt, description: item.summary, author: item.author && { '@type': 'Person', name: item.author }, publisher: { '@id': hospital['@id'] } }));
  const questions = item?.faqs || [];
  if (questions.length) graph.push({ '@type': 'FAQPage', mainEntity: questions.map(entry => ({ '@type': 'Question', name: entry.question, acceptedAnswer: { '@type': 'Answer', text: entry.answer } })) });
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c') }} />;
}

function Brand() {
  const { site } = useSite(); const { settings } = site;
  return <a className="brand" href="/">{site.media[settings.logo] ? <Photo id={settings.logo} eager sizes="220px" className="brand-logo" /> : <><svg width="36" height="36" viewBox="0 0 32 32" aria-hidden="true"><path d="M0 0h32v14a18 18 0 0 1-18 18H0z" fill="currentColor" /><path d="M13 8h6v5h5v6h-5v5h-6v-5H8v-6h5z" fill="#fff" /></svg><span>{settings.name}{settings.descriptor && <small>{settings.descriptor}</small>}</span></>}</a>;
}

function Navigation({ mobile }) {
  const { site, path } = useSite();
  return <ul className={mobile ? 'mobile-links' : 'nav-links'}>{site.settings.mainNav.map((item, index) => <li key={index}><Link href={item.url} aria-current={isCurrent(path, item.url)}>{item.label}</Link></li>)}</ul>;
}

function Header() {
  const { site, offline, t } = useSite(); const { settings } = site; const action = settings.headerAction[0];
  return <><div className="utility"><div className="wrap">{settings.announcement && <p>{settings.announcementUrl ? <Link href={settings.announcementUrl}>{settings.announcement}</Link> : settings.announcement}</p>}<ul>{settings.address && <li><Link href={settings.mapUrl || '/contact'}><Icon name="pin" size={18} />{t('location')}</Link></li>}{settings.phone && <li><a href={tel(settings.phone)}><Icon name="phone" size={18} />{settings.phone}</a></li>}{settings.utilityNav.map((item, index) => <li key={index}><Link href={item.url}>{item.label}</Link></li>)}</ul></div></div>
    <header className="site-header"><div className="wrap"><Brand /><nav className="main-nav" aria-label="Main"><Navigation /></nav><div className="header-tools">{!offline && <a className="icon-button" href="/search" aria-label={t('search')}><Icon name="search" /></a>}{action && <Link className="button header-action" href={action.url}>{action.label}</Link>}
      <details className="mobile-nav" data-mobile-nav><summary aria-label={t('menu')}><Icon name="menu" size={26} /><Icon name="close" size={26} /></summary><nav className="mobile-panel" aria-label="Mobile">{!offline && <form action="/search" role="search" className="search-box"><label className="sr-only" htmlFor="m-q">{t('search')}</label><input id="m-q" name="q" type="search" placeholder={t('search')} /><button aria-label={t('search')}><Icon name="search" /></button></form>}<Navigation mobile /><ul className="mobile-links minor">{settings.utilityNav.map((item, index) => <li key={index}><Link href={item.url}>{item.label}</Link></li>)}</ul>{action && <Link className="button" href={action.url}>{action.label}</Link>}</nav></details></div></div></header></>;
}

function Footer() {
  const { site, t } = useSite(); const { settings } = site; const year = new Date().getFullYear();
  return <footer className="site-footer"><div className="wrap footer-main"><div className="footer-about"><p className="footer-name">{settings.name}</p>{settings.footerText && <p>{settings.footerText}</p>}</div>
    {(settings.address || settings.phone || settings.email) && <address><h2>{t('contactInformation')}</h2><ul className="contact-lines">{settings.address && <li><Icon name="pin" /><span className="pre">{settings.address}</span></li>}{settings.phone && <li><Icon name="phone" /><a href={tel(settings.phone)}>{settings.phone}</a></li>}{settings.email && <li><Icon name="mail" /><a href={`mailto:${settings.email}`}>{settings.email}</a></li>}</ul></address>}
    {settings.footerColumns.map((column, index) => <nav key={index} aria-label={column.title}><h2>{column.title}</h2><ul>{column.links.map((item, at) => <li key={at}><Link href={item.url}>{item.label}</Link></li>)}</ul></nav>)}</div>
    <div className="wrap footer-end"><p>© {year} {settings.legalLine || settings.name}</p>{settings.socials.length > 0 && <ul>{settings.socials.map((item, index) => <li key={index}><Link href={item.url}>{item.label}</Link></li>)}</ul>}</div></footer>;
}

export function Layout({ route, assets, publicUrl, children }) {
  const { site, t } = useSite(); const { settings } = site;
  return <html lang="en-IN"><Head route={route} assets={assets} publicUrl={publicUrl} /><body><a className="skip" href="#main">Skip to content</a>
    {site.preview ? <p className="setup-note" role="status">Preview of saved drafts. Visitors do not see this version.</p> : null}
    <Header /><main id="main">{children}</main><Footer />
    <nav className="mobile-bar" aria-label="Quick contact">{settings.emergencyPhone && <a className="bar-emergency" href={tel(settings.emergencyPhone)}>{t('emergency')}</a>}{(settings.appointmentPhone || settings.phone) && <a href={tel(settings.appointmentPhone || settings.phone)}>{t('callUs')}</a>}{settings.headerAction[0] && <Link href={settings.headerAction[0].url}>{settings.headerAction[0].label}</Link>}</nav></body></html>;
}

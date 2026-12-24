import { htmlToText } from '../shared/html.js';

export const byId = (items, id) => items.find(item => item.id === id);
export const pick = (items, ids) => ids.map(id => byId(items, id)).filter(Boolean);
export const page = (site, id) => byId(site.pages, id);
export const formatDate = date => new Date(`${date}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export const readingTime = html => Math.max(1, Math.round(htmlToText(html).split(' ').length / 200));
export const tel = number => `tel:${number.replace(/[^\d+]/g, '')}`;
export const doctorsIn = (site, id) => site.doctors.filter(doctor => doctor.departments.includes(id));

const kinds = [['departments', 'Department', 'name', ['summary', 'conditions', 'services']], ['doctors', 'Doctor', 'name', ['designation', 'summary', 'expertise']], ['treatments', null, 'name', ['summary']], ['centres', 'Centre of excellence', 'name', ['summary']], ['articles', 'Article', 'title', ['summary', 'category']], ['pages', 'Page', 'title', ['intro', 'heading']]];

/** Every word must appear. Title matches rank above matches in the summary or lists. */
export function search(site, query) {
  const words = query.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(word => word.length > 1);
  if (!words.length) return [];
  const results = [];
  for (const [type, kind, titleField, fields] of kinds) for (const item of site[type]) {
    const title = item[titleField].toLowerCase(); const extra = type === 'doctors' ? pick(site.departments, item.departments).map(entry => entry.name) : [];
    const text = [title, ...fields.flatMap(field => item[field]), ...extra].join(' ').toLowerCase();
    if (!words.every(word => text.includes(word))) continue;
    const score = words.reduce((sum, word) => sum + (title.startsWith(word) ? 6 : title.includes(word) ? 4 : 1), 0) - (type === 'pages' ? 1 : 0);
    results.push({ score, title: item[titleField], url: item.url, kind: kind || item.kind, summary: item.summary || item.intro || '', sample: item.sample });
  }
  return results.sort((a, b) => b.score - a.score);
}

export const sitemap = site => [...site.pages, ...['departments', 'treatments', 'centres', 'doctors', 'stories', 'articles'].flatMap(type => site[type].filter(item => !item.sample))].map(({ url, updatedAt }) => ({ url, updatedAt }));

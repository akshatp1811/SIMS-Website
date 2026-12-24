import { renderToStaticMarkup } from 'react-dom/server';
import { SiteContext } from './context.js';
import { resolveRoute } from './routes.jsx';
import { Layout } from './components/Layout.jsx';
export { search, sitemap } from './data.js';

export const favicon = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path d="M0 0h32v14a18 18 0 0 1-18 18H0z" fill="#006a65"/><path d="M13 8h6v5h5v6h-5v5h-6v-5H8v-6h5z" fill="#fff"/></svg>';

/** Returns the finished HTML for a path. `offline` leaves out forms and search, for the static copy. */
export function render({ site, path, query, assets, publicUrl, form, offline = false }) {
  const route = resolveRoute(site, path, query);
  const context = { site, path, query, form, offline, sent: query.sent === '1', t: key => site.labels[key] };
  const html = renderToStaticMarkup(<SiteContext value={context}><Layout route={route} assets={assets} publicUrl={publicUrl}>{route.element}</Layout></SiteContext>);
  return { status: route.status || 200, html: `<!doctype html>${html}` };
}

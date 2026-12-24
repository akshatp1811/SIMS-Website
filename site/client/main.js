import '@fontsource-variable/manrope/wght.css';
import '@fontsource-variable/work-sans/wght.css';
import '../styles/site.css';

// Everything here improves pages that already work as plain HTML.
const all = (selector, root = document) => [...root.querySelectorAll(selector)];

// Menus: close on Escape, outside click, or when focus leaves.
for (const menu of all('[data-mobile-nav]')) {
  const close = () => { menu.open = false; };
  menu.addEventListener('toggle', () => { document.body.classList.toggle('menu-open', menu.open); });
  document.addEventListener('click', event => { if (menu.open && !menu.contains(event.target)) close(); });
  menu.addEventListener('keydown', event => { if (event.key === 'Escape' && menu.open) { close(); menu.querySelector('summary').focus(); } });
  menu.addEventListener('focusout', event => { if (event.relatedTarget && !menu.contains(event.relatedTarget)) close(); });
}
matchMedia('(min-width: 1101px)').addEventListener('change', () => all('[data-mobile-nav]').forEach(menu => { menu.open = false; }));

// Search page suggestions.
for (const form of all('[data-finder]')) {
  const input = form.querySelector('input'), box = form.querySelector('[data-results]'); let timer, request, active = -1;
  Object.entries({ role: 'combobox', 'aria-expanded': 'false', 'aria-controls': 'finder-list', 'aria-autocomplete': 'list' }).forEach(([name, value]) => input.setAttribute(name, value));
  const hide = () => { box.replaceChildren(); active = -1; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); };
  const show = items => {
    hide(); if (!items.length) return;
    const list = document.createElement('ul'); list.id = 'finder-list'; list.setAttribute('role', 'listbox');
    items.forEach((item, index) => {
      const row = document.createElement('li'); row.id = `finder-${index}`; row.setAttribute('role', 'option');
      const link = document.createElement('a'); link.href = item.url; link.tabIndex = -1; const kind = document.createElement('span'); kind.textContent = item.kind; link.append(item.title, kind); row.append(link); list.append(row);
    });
    box.append(list); input.setAttribute('aria-expanded', 'true');
  };
  input.addEventListener('input', () => {
    clearTimeout(timer); request?.abort(); const query = input.value.trim(); if (query.length < 2) return hide();
    timer = setTimeout(async () => { request = new AbortController(); try { const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`, { signal: request.signal }); if (response.ok) show(await response.json()); } catch { /* The search button still works. */ } }, 160);
  });
  input.addEventListener('keydown', event => {
    const rows = all('li', box); if (event.key === 'Escape') return hide(); if (!rows.length) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault(); active = (active + (event.key === 'ArrowDown' ? 1 : active < 0 ? 0 : -1) + rows.length) % rows.length;
      rows.forEach((row, index) => row.setAttribute('aria-selected', String(index === active))); input.setAttribute('aria-activedescendant', rows[active].id);
    } else if (event.key === 'Enter' && active >= 0) { event.preventDefault(); rows[active].querySelector('a').click(); }
  });
  form.addEventListener('focusout', event => { if (!form.contains(event.relatedTarget)) setTimeout(hide, 150); });
}

// "Load more" reloads the list; stay where the visitor was reading.
for (const link of all('[data-keep-scroll]')) link.addEventListener('click', () => sessionStorage.setItem('scroll', scrollY));
if (sessionStorage.getItem('scroll') && new URLSearchParams(location.search).has('show')) scrollTo({ top: Number(sessionStorage.getItem('scroll')), behavior: 'instant' });
sessionStorage.removeItem('scroll');

for (const form of all('[data-autosubmit]')) form.addEventListener('change', event => { if (event.target.matches('select')) form.requestSubmit(); });

// Enquiry form: limit the date to today onwards, prevent double sending, and move to errors.
for (const form of all('[data-enquiry]')) {
  const date = form.elements.date; const day = offset => { const value = new Date(Date.now() + offset * 86400000); return new Date(value - value.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  if (date) { date.min = day(0); date.max = day(180); }
  form.addEventListener('submit', () => { const button = form.querySelector('[type=submit]'); setTimeout(() => { button.disabled = true; button.setAttribute('aria-busy', 'true'); }); });
  form.querySelector('[aria-invalid], .consent.has-error input')?.focus();
}
addEventListener('pageshow', event => { if (event.persisted) all('[data-enquiry] [type=submit]').forEach(button => { button.disabled = false; button.removeAttribute('aria-busy'); }); });

// Gallery: open photographs in a dialog instead of a new page.
for (const gallery of all('[data-gallery]')) {
  const links = all('a', gallery); if (!links.length) continue;
  const dialog = document.createElement('dialog'); dialog.className = 'lightbox'; dialog.setAttribute('aria-label', 'Photograph');
  dialog.innerHTML = '<img alt=""><div><p aria-live="polite"></p><button type="button" data-step="-1">Previous</button><button type="button" data-step="1">Next</button><button type="button" data-close>Close</button></div>';
  document.body.append(dialog); let current = 0;
  const show = index => { current = (index + links.length) % links.length; const link = links[current]; const image = dialog.querySelector('img'); image.src = link.href; image.alt = link.querySelector('img').alt; dialog.querySelector('p').textContent = `${link.dataset.caption} (${current + 1} of ${links.length})`; };
  links.forEach((link, index) => link.addEventListener('click', event => { if (event.ctrlKey || event.metaKey) return; event.preventDefault(); show(index); dialog.showModal(); }));
  dialog.addEventListener('click', event => { const step = event.target.dataset?.step; if (step) show(current + Number(step)); else if (event.target === dialog || 'close' in (event.target.dataset || {})) dialog.close(); });
  dialog.addEventListener('keydown', event => { if (event.key === 'ArrowRight') show(current + 1); if (event.key === 'ArrowLeft') show(current - 1); });
}

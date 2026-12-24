/** Allowlist sanitiser. Output contains only the tags written here; everything else is escaped or dropped. */
const allowed = new Set(['p', 'h2', 'h3', 'ul', 'ol', 'li', 'strong', 'em', 'a', 'br', 'blockquote']);
const rename = { b: 'strong', i: 'em', div: 'p', h1: 'h2', h4: 'h3', h5: 'h3', h6: 'h3' };
const url = /^(\/(?!\/)|#|https?:\/\/|tel:|mailto:)[^\s<>"'\\]*$/i;
const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = text => text.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (whole, name) => {
  if (name[0] !== '#') return entities[name.toLowerCase()] ?? whole;
  const code = /^#x/i.test(name) ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
  return code >= 32 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff) ? String.fromCodePoint(code) : '';
});
const encode = text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function cleanHtml(input) {
  const source = String(input ?? '').replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|iframe|object|svg|math|template|title)\b[\s\S]*?(<\/\1\s*>|$)/gi, '');
  let out = ''; const stack = [];
  const close = name => { while (stack.length) { const top = stack.pop(); out += `</${top}>`; if (top === name) break; } };
  for (const token of source.split(/(<\/?[a-z][^>]*>)/gi)) {
    const tag = /^<(\/?)([a-z][a-z0-9]*)([^>]*)>$/i.exec(token);
    if (!tag) { out += encode(decode(token)); continue; }
    const name = rename[tag[2].toLowerCase()] || tag[2].toLowerCase();
    if (!allowed.has(name)) continue;
    if (name === 'br') { out += '<br>'; continue; }
    if (tag[1]) { if (stack.includes(name)) close(name); continue; }
    if (name === 'p' && stack.includes('p')) close('p');
    if (name === 'a') {
      const match = /href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i.exec(tag[3]);
      const href = decode(match?.[1] ?? match?.[2] ?? match?.[3] ?? '').trim();
      if (!url.test(href) || stack.includes('a')) continue;
      out += `<a href="${encode(href)}"${/^https?:/i.test(href) ? ' rel="noopener"' : ''}>`;
    } else out += `<${name}>`;
    stack.push(name);
  }
  while (stack.length) out += `</${stack.pop()}>`;
  return out.replace(/<(p|h2|h3|li|blockquote)>(\s|<br>)*<\/\1>/g, '').trim();
}
export const htmlToText = html => decode(String(html ?? '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');

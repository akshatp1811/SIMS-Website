import { blocks, emptyValue } from './schema.js';
import { cleanHtml, htmlToText } from './html.js';

const controlChars = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g;
export const safeUrl = value => /^(\/(?!\/)|#|https?:\/\/|tel:|mailto:)[^\s<>"\\]*$/i.test(value);
const limits = { text: 300, textarea: 3000, richtext: 60000, lines: 300, url: 1000, slug: 80 };

/**
 * Normalises data to the schema: unknown keys are dropped, missing keys get defaults,
 * rich text is sanitised. `strict` also enforces required fields and is used on publish.
 */
export function validate(fields, input, { strict = false } = {}) {
  const errors = [];
  const value = cleanFields(fields, input ?? {}, '', errors, strict);
  return { value, errors };
}

function cleanFields(fields, input, path, errors, strict) {
  const source = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  return Object.fromEntries(fields.map(field => {
    const at = path ? `${path}.${field.name}` : field.name;
    const raw = source[field.name];
    const value = raw === undefined || raw === null ? structuredClone(emptyValue(field)) : cleanField(field, raw, at, errors, strict);
    if (strict && field.required && isEmpty(field, value)) errors.push({ path: at, message: `Fill in: ${field.label}` });
    if (strict && field.mustBeTrue && value !== true) errors.push({ path: at, message: `Confirm: ${field.label}` });
    return [field.name, value];
  }));
}

const isEmpty = (field, value) => value === null || (Array.isArray(value) ? !value.length : field.type === 'richtext' ? !htmlToText(value).trim() : typeof value === 'string' ? !value.trim() : false);

function cleanField(field, raw, at, errors, strict) {
  const fail = message => { errors.push({ path: at, message: `${field.label}: ${message}` }); return emptyValue(field); };
  const string = max => {
    const value = String(raw).replace(controlChars, '');
    if (value.length > max) errors.push({ path: at, message: `${field.label} must be ${max} characters or fewer` });
    return value;
  };
  switch (field.type) {
    case 'text': case 'textarea': return typeof raw === 'object' ? fail('must be text') : string(field.max || limits[field.type]).trim();
    case 'richtext': return cleanHtml(string(limits.richtext));
    case 'slug': {
      const value = string(limits.slug).trim();
      return !value || /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value) ? value : fail('use lowercase letters, numbers and hyphens');
    }
    case 'url': {
      const value = string(limits.url).trim();
      return !value || safeUrl(value) ? value : fail('must start with / or https://');
    }
    case 'date': return raw === '' || (/^\d{4}-\d{2}-\d{2}$/.test(raw) && !Number.isNaN(Date.parse(raw))) ? raw : fail('is not a valid date');
    case 'number': {
      if (raw === '') return null;
      const value = Number(raw);
      return Number.isFinite(value) && value >= (field.min ?? -Infinity) && value <= (field.max ?? Infinity) ? value : fail(`must be a number from ${field.min ?? 0} to ${field.max ?? 'any'}`);
    }
    case 'boolean': return raw === true;
    case 'select': return field.options.some(([option]) => option === raw) ? raw : emptyValue(field);
    case 'image': case 'ref': return raw === '' || /^[\w-]{1,64}$/.test(raw) ? raw : fail('is not a valid selection');
    case 'refs': return Array.isArray(raw) ? [...new Set(raw.filter(id => typeof id === 'string' && /^[\w-]{1,64}$/.test(id)))].slice(0, 200) : fail('must be a list');
    case 'lines': return Array.isArray(raw) ? raw.map(line => String(line).replace(controlChars, '').trim().slice(0, limits.lines)).filter(Boolean).slice(0, 60) : fail('must be a list');
    case 'list': {
      if (!Array.isArray(raw)) return fail('must be a list');
      const max = field.max || 60;
      if (raw.length > max) errors.push({ path: at, message: `${field.label}: use ${max} or fewer` });
      return raw.slice(0, max).map((item, index) => cleanFields(field.of, item, `${at}.${index}`, errors, strict));
    }
    case 'blocks': {
      if (!Array.isArray(raw)) return fail('must be a list');
      return raw.slice(0, 40).filter(block => block && Object.hasOwn(blocks, block.type)).map((block, index) => ({
        id: /^[\w-]{1,64}$/.test(block.id || '') ? block.id : `s${index}-${Math.random().toString(36).slice(2, 8)}`,
        type: block.type, hidden: block.hidden === true,
        // A hidden section may be left unfinished.
        data: cleanFields(blocks[block.type].fields, block.data, `${at}.${index}.data`, errors, strict && block.hidden !== true)
      }));
    }
    default: return fail('has an unknown type');
  }
}

/** Calls visit(field, value, set) for every field in a document, including nested ones. */
export function walk(fields, data, visit) {
  for (const field of fields) {
    const value = data?.[field.name];
    if (value === undefined) continue;
    visit(field, value, next => { data[field.name] = next; });
    if (field.type === 'list') value.forEach(item => walk(field.of, item, visit));
    if (field.type === 'blocks') value.forEach(block => blocks[block.type] && walk(blocks[block.type].fields, block.data, visit));
  }
}

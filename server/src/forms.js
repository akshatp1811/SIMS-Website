import { now } from './db.js';

const clean = (value, max) => String(value ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim().slice(0, max);

/** Validates a public enquiry. Returns the values to show again and any errors, keyed by field. */
export function readEnquiry(body, site, today = new Date()) {
  const values = { kind: body.kind === 'appointment' ? 'appointment' : 'contact', name: clean(body.name, 120), phone: clean(body.phone, 30), email: clean(body.email, 160), department: clean(body.department, 64), doctor: clean(body.doctor, 64), date: clean(body.date, 10), message: clean(body.message, 2000), consent: body.consent === 'yes' };
  const errors = {};
  if (values.name.length < 2) errors.name = 'Enter your full name';
  const digits = values.phone.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15 || /[^\d\s+()-]/.test(values.phone)) errors.phone = 'Enter a phone number with at least 10 digits';
  if (values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) errors.email = 'Enter an email address like name@example.com, or leave it empty';
  if (values.kind === 'contact' && values.message.length < 5) errors.message = 'Tell us how we can help';
  if (values.date) {
    // Dates are compared in Indian time, where the hospital's visitors are.
    const day = offset => new Date(today.getTime() + 5.5 * 3600_000 + offset * 86400_000).toISOString().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(values.date) || Number.isNaN(Date.parse(values.date))) errors.date = 'Choose a valid date';
    else if (values.date < day(0)) errors.date = 'Choose today or a later date';
    else if (values.date > day(180)) errors.date = 'Choose a date within the next six months';
  }
  if (!values.consent) errors.consent = 'Tick the box so we can contact you';
  if (values.department && !site.departments.some(item => item.id === values.department)) values.department = '';
  if (values.doctor && !site.doctors.some(item => item.id === values.doctor)) values.doctor = '';
  return { values, errors, ok: !Object.keys(errors).length };
}
export function storeEnquiry(db, values, site) {
  const named = (type, id) => site[type].find(item => item.id === id)?.name || '';
  db.prepare('INSERT INTO enquiries(kind,name,phone,email,department,doctor,preferred_date,message,created_at) VALUES(?,?,?,?,?,?,?,?,?)')
    .run(values.kind, values.name, values.phone, values.email, named('departments', values.department), named('doctors', values.doctor), values.date, values.message, now());
}

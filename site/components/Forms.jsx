import { useSite } from '../context.js';
import { tel } from '../data.js';
import { Icon } from './ui.jsx';

function Field({ name, label, error, children, wide }) {
  return <div className={`field${error ? ' has-error' : ''}${wide ? ' wide' : ''}`}><label htmlFor={`f-${name}`}>{label}</label>{children}{error && <p className="field-error" id={`e-${name}`}>{error}</p>}</div>;
}

/** Contact and appointment form. It is an ordinary form post, so it works without JavaScript. */
export function EnquiryForm({ kind }) {
  const { site, path, query, form, sent, offline, t } = useSite();
  const appointment = kind === 'appointment', values = form?.values || { department: byIdParam(site.departments, query.department), doctor: byIdParam(site.doctors, query.doctor) }, errors = form?.errors || {};
  const emergency = site.settings.emergencyPhone;
  if (offline) return <div className="form-done" id="form"><h3>Online requests are not open yet.</h3><p>This form will be available when the full website launches.</p></div>;
  if (sent) return <div className="form-done" id="form" role="status"><h3>{t(appointment ? 'formSuccessAppointment' : 'formSuccessContact')}</h3></div>;
  const props = name => ({ id: `f-${name}`, name, defaultValue: values[name] || '', 'aria-invalid': errors[name] ? true : undefined, 'aria-describedby': errors[name] ? `e-${name}` : undefined });
  const options = items => <><option value="">{t('formAny')}</option>{items.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</>;
  return <form className="enquiry" id="form" method="post" action="/enquiry#form" data-enquiry noValidate={!!form}>
    <input type="hidden" name="kind" value={kind} /><input type="hidden" name="from" value={path} />
    <p className="trap" aria-hidden="true"><label>Leave this empty<input name="website" tabIndex="-1" autoComplete="off" /></label></p>
    {emergency && <p className="form-emergency wide"><Icon name="phone" />{t('formEmergency')} <a href={tel(emergency)}>{emergency}</a></p>}
    {form && !form.ok && <p className="form-problem wide" role="alert">Check the highlighted fields and send again.</p>}
    <Field name="name" label={t('formName')} error={errors.name}><input {...props('name')} autoComplete="name" required minLength="2" maxLength="120" /></Field>
    <Field name="phone" label={t('formPhone')} error={errors.phone}><input {...props('phone')} type="tel" autoComplete="tel" required maxLength="30" /></Field>
    <Field name="email" label={t('formEmail')} error={errors.email}><input {...props('email')} type="email" autoComplete="email" maxLength="160" /></Field>
    <Field name="department" label={t('formDepartment')}><select {...props('department')}>{options(site.departments)}</select></Field>
    {appointment && <><Field name="doctor" label={t('formDoctor')}><select {...props('doctor')}>{options(site.doctors.filter(doctor => doctor.acceptsAppointments))}</select></Field>
      <Field name="date" label={t('formDate')} error={errors.date}><input {...props('date')} type="date" /></Field></>}
    <Field wide name="message" label={t('formMessage')} error={errors.message}><textarea {...props('message')} rows="5" maxLength="2000" required={!appointment} /></Field>
    <div className={`field wide consent${errors.consent ? ' has-error' : ''}`}><label><input type="checkbox" name="consent" value="yes" required defaultChecked={!!values.consent} aria-describedby={errors.consent ? 'e-consent' : undefined} /><span>{t('formConsent')} <a href="/privacy">{site.pages.find(page => page.id === 'privacy')?.title}</a></span></label>{errors.consent && <p className="field-error" id="e-consent">{errors.consent}</p>}</div>
    <div className="wide form-end"><button className="button" type="submit">{t(appointment ? 'formSubmitAppointment' : 'formSubmitContact')}</button>{appointment && <p className="muted">{t('formNote')}</p>}</div>
  </form>;
}
const byIdParam = (items, value) => items.some(item => item.id === value) ? value : '';

export function ContactDetails() {
  const { site, t } = useSite(); const { phone, emergencyPhone, appointmentPhone, whatsapp, email, address, mapUrl, mapEmbed, hours } = site.settings;
  const embed = /^https:\/\/www\.google\.com\/maps\/embed\?/.test(mapEmbed) ? mapEmbed : '';
  return <div className={`contact${embed ? ' has-map' : ''}`}><dl className="facts">
    {emergencyPhone && <div className="fact-emergency"><dt>{t('emergency')}</dt><dd><a href={tel(emergencyPhone)}>{emergencyPhone}</a></dd></div>}
    {appointmentPhone && <div><dt>Appointments</dt><dd><a href={tel(appointmentPhone)}>{appointmentPhone}</a></dd></div>}
    {phone && <div><dt>Reception</dt><dd><a href={tel(phone)}>{phone}</a></dd></div>}
    {whatsapp && <div><dt>WhatsApp</dt><dd><a href={`https://wa.me/${whatsapp.replace(/\D/g, '')}`} rel="noopener">{whatsapp}</a></dd></div>}
    {email && <div><dt>Email</dt><dd><a href={`mailto:${email}`}>{email}</a></dd></div>}
    {address && <div><dt>Address</dt><dd className="pre">{address}{mapUrl && <><br /><a href={mapUrl} rel="noopener">{t('directions')}</a></>}</dd></div>}
    {hours.map(item => <div key={item.label}><dt>{item.label}</dt><dd>{item.time}</dd></div>)}</dl>
    {embed && <iframe className="map" src={embed} title="Map" loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />}</div>;
}

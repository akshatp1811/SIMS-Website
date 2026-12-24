/**
 * The content model. One definition drives three things:
 *   - the CMS editing screens (admin/)
 *   - server-side validation (shared/validate.js)
 *   - reference and media usage checks (server/src/content.js)
 * To add a field or a content type, add it here. No other CMS code changes.
 */
const f = (name, type, label, extra = {}) => ({ name, type, label, ...extra });
const text = (name, label, extra) => f(name, 'text', label, extra);
const area = (name, label, extra) => f(name, 'textarea', label, extra);
const rich = (name, label, extra) => f(name, 'richtext', label, extra);
const image = (name, label = 'Photograph', extra) => f(name, 'image', label, extra);
const bool = (name, label, extra) => f(name, 'boolean', label, extra);
const lines = (name, label, extra) => f(name, 'lines', label, extra);
const list = (name, label, of, extra) => f(name, 'list', label, { of, ...extra });
const refs = (name, label, to, extra) => f(name, 'refs', label, { to, ...extra });
const ref = (name, label, to, extra) => f(name, 'ref', label, { to, ...extra });
const select = (name, label, options, extra) => f(name, 'select', label, { options, ...extra });

const linkFields = [text('label', 'Button or link text', { required: true }), f('url', 'url', 'Link', { required: true, help: 'A page on this site such as /doctors, or a full address starting with https://' })];
const links = (name, label, max = 2) => list(name, label, linkFields, { max, itemLabel: 'label', noun: 'link' });
const faqs = list('faqs', 'Common questions', [text('question', 'Question', { required: true }), area('answer', 'Answer', { required: true })], { itemLabel: 'question', noun: 'question', group: 'Questions' });
const seo = [
  text('seoTitle', 'Search title', { group: 'Search engines', help: 'Shown in Google results. Leave empty to use the page title.', max: 70 }),
  area('seoDescription', 'Search description', { group: 'Search engines', help: 'One or two sentences. Leave empty to use the summary.', max: 170 })
];
const slug = f('slug', 'slug', 'Web address', { required: true, help: 'The last part of the page link. Leave empty to create it from the name. Changing it later redirects the old link.' });

const accent = text('accent', 'Second part of the heading', { help: 'Optional. Shown on its own line in teal.' });
const badge = text('badge', 'Small label above the heading', { max: 40 });
/** Unconfirmed content: labelled while the site is in setup, removed once it is live. */
const unconfirmed = bool('sample', 'Not confirmed yet: label as sample and hide once the website is live');
const icon = select('icon', 'Icon', [['', 'None'], ['heart', 'Heart'], ['bone', 'Bone'], ['brain', 'Brain'], ['child', 'Child'], ['stomach', 'Stomach'], ['shield', 'Shield'], ['kidney', 'Kidneys'], ['stethoscope', 'Stethoscope'], ['scan', 'Scan'], ['emergency', 'Emergency'], ['mother', 'Women\'s health'], ['robot', 'Robotic arm'], ['microscope', 'Microscope'], ['records', 'Records'], ['users', 'People'], ['calendar', 'Calendar']]);
const figures = [text('value', 'Figure', { help: 'For example 250 or 24/7. Leave empty until it is verified.' }), text('label', 'What it counts', { required: true })];

/** Sections an editor can add to any page. */
export const blocks = {
  hero: { label: 'Homepage opening', hint: 'Large heading, photograph, buttons and figures', fields: [
    badge, text('heading', 'Heading', { required: true }), accent, area('text', 'Introduction'), image('image'), links('actions', 'Buttons'),
    list('stats', 'Figures', figures, { max: 3, itemLabel: 'label', noun: 'figure' }), unconfirmed,
    text('cardTitle', 'Card on the photograph: title'), text('cardText', 'Card on the photograph: text'), list('cardLink', 'Card on the photograph: link', linkFields, { max: 1, itemLabel: 'label', noun: 'link' })
  ] },
  tasks: { label: 'Quick actions', hint: 'A strip of the things visitors come to do', fields: [
    list('items', 'Actions', [text('title', 'Title', { required: true }), text('text', 'Short description'), f('url', 'url', 'Link', { required: true })], { max: 4, itemLabel: 'title', noun: 'action' })
  ] },
  departments: { label: 'Departments index', hint: 'List of departments', fields: [text('heading', 'Heading'), area('text', 'Introduction'), refs('items', 'Departments to show', 'departments', { help: 'Leave empty to show all.' }), links('actions', 'Links')] },
  centres: { label: 'Centres of excellence', hint: 'Tabs for centres and procedures', fields: [text('heading', 'Heading'), area('text', 'Introduction'), refs('items', 'Centres to show', 'centres', { help: 'Leave empty to show the first three.' }), refs('treatments', 'Procedures in the second tab', 'treatments', { help: 'Leave empty to leave out the tab.' }), links('actions', 'Links')] },
  doctors: { label: 'Doctors', hint: 'Featured or chosen doctors', fields: [text('heading', 'Heading'), area('text', 'Introduction'), refs('items', 'Doctors to show', 'doctors', { help: 'Leave empty to show doctors marked as featured.' })] },
  treatments: { label: 'Treatments and procedures', hint: 'A list on a dark green panel', fields: [text('heading', 'Heading'), area('text', 'Introduction'), refs('items', 'Treatments to show', 'treatments', { help: 'Leave empty to show advanced procedures.' }), image('image'), links('actions', 'Links')] },
  stories: { label: 'Patient stories', hint: 'Quotations from published stories', fields: [text('heading', 'Heading'), area('text', 'Introduction'), refs('items', 'Stories to show', 'stories', { help: 'Leave empty to show the first three.' }), select('style', 'Style', [['colour', 'Coloured cards'], ['plain', 'White cards on grey']], { default: 'colour' }), links('actions', 'Links')] },
  articles: { label: 'Health articles', hint: 'Latest or chosen articles', fields: [text('heading', 'Heading'), area('text', 'Introduction'), refs('items', 'Articles to show', 'articles', { help: 'Leave empty to show the latest.' }), links('actions', 'Links')] },
  facilities: { label: 'Facilities', hint: 'Photographs of the building and equipment', fields: [text('heading', 'Heading'), area('text', 'Introduction'), refs('items', 'Facilities to show', 'facilities', { help: 'Leave empty to show the first four.' }), links('actions', 'Links')] },
  gallery: { label: 'Photo gallery', hint: 'Photographs with category filters', fields: [text('heading', 'Heading'), area('text', 'Introduction')] },
  split: { label: 'Text with photograph', hint: 'A paragraph beside a picture', fields: [
    text('heading', 'Heading'), rich('body', 'Text'), lines('points', 'Points', { help: 'One per line. Optional.' }), image('image'),
    select('side', 'Photograph position', [['right', 'Right'], ['left', 'Left']], { default: 'right' }), links('actions', 'Buttons')
  ] },
  panel: { label: 'Highlighted panel', hint: 'Points with icons beside a captioned photograph', fields: [
    text('heading', 'Heading'), area('text', 'Introduction'), list('items', 'Points', [text('title', 'Title', { required: true }), area('text', 'Description'), icon], { max: 4, itemLabel: 'title', noun: 'point' }), image('image'), text('captionLabel', 'Small label under the photograph'), text('caption', 'Caption'), unconfirmed
  ] },
  text: { label: 'Text', hint: 'Headings, paragraphs and lists', fields: [text('heading', 'Heading'), rich('body', 'Text', { required: true })] },
  stats: { label: 'Statistics', hint: 'Verified figures only. Empty figures stay hidden.', fields: [
    text('heading', 'Heading'), list('items', 'Figures', [...figures, text('source', 'Source or date', { help: 'For example "As of March 2026"' })], { max: 5, itemLabel: 'label', noun: 'figure' }),
    select('style', 'Style', [['band', 'Full-width sand band'], ['panel', 'Rounded panel with large figures'], ['lines', 'Between two lines']], { default: 'band' }), unconfirmed
  ] },
  recognition: { label: 'Accreditations and awards', hint: 'Hidden until at least one is added', fields: [
    text('heading', 'Heading'), area('text', 'Introduction'), list('items', 'Accreditations', [text('name', 'Name', { required: true }), text('detail', 'Awarded by, year or certificate number'), image('image', 'Logo')], { itemLabel: 'name', noun: 'accreditation' })
  ] },
  steps: { label: 'Steps', hint: 'What happens, in order', fields: [text('heading', 'Heading'), area('text', 'Introduction'), list('items', 'Steps', [text('title', 'Step', { required: true }), area('text', 'Description')], { itemLabel: 'title', noun: 'step' })] },
  people: { label: 'Leadership', hint: 'Management or board members', fields: [text('heading', 'Heading'), area('text', 'Introduction'), list('items', 'People', [text('name', 'Name', { required: true }), text('role', 'Role'), area('text', 'Short profile'), image('image')], { itemLabel: 'name', noun: 'person' })] },
  faq: { label: 'Questions and answers', hint: 'Questions that open to show an answer', fields: [text('heading', 'Heading'), list('items', 'Questions', [text('question', 'Question', { required: true }), area('answer', 'Answer', { required: true })], { itemLabel: 'question', noun: 'question' })] },
  contact: { label: 'Contact details and map', hint: 'Uses the details in Site settings', fields: [text('heading', 'Heading'), area('text', 'Introduction')] },
  form: { label: 'Enquiry form', hint: 'Messages arrive in the Enquiries inbox', fields: [text('heading', 'Heading'), area('text', 'Introduction'), select('kind', 'Form', [['contact', 'General enquiry'], ['appointment', 'Appointment request']], { default: 'contact' })] },
  cta: { label: 'Call to action', hint: 'A closing invitation with buttons', fields: [text('heading', 'Heading', { required: true }), area('text', 'Text'), select('style', 'Style', [['teal', 'Teal band'], ['grey', 'Grey band'], ['panel', 'Grey panel with photograph'], ['open', 'Photograph with phone number and email']], { default: 'teal' }), image('image', 'Photograph', { help: 'Used by the two styles with a photograph.' }), links('actions', 'Buttons'), text('noteTitle', 'Card on the photograph: title'), text('noteText', 'Card on the photograph: text'), bool('sample', 'The card is not confirmed yet: hide it once the website is live')] }
};

export const collections = {
  pages: {
    label: 'Pages', singular: 'page', nav: 'Website', titleField: 'title', path: d => d.key === 'home' ? '/' : `/${d.slug}`, intro: 'Every page on the website. Open one to change its headings, photographs and sections.',
    fields: [
      text('title', 'Page name', { required: true, help: 'Used in menus and the browser tab.' }), { ...slug, lockFor: 'system' },
      { ...badge, group: 'Page opening' }, text('heading', 'Heading', { group: 'Page opening', help: 'Leave empty on the homepage, which uses its opening section.' }), { ...accent, group: 'Page opening' }, area('intro', 'Introduction', { group: 'Page opening' }), image('image', 'Photograph', { group: 'Page opening' }),
      select('opening', 'Style', [['plain', 'Text only'], ['centred', 'Text only, centred'], ['split', 'Photograph beside the text'], ['photo', 'Wide photograph behind the text'], ['banner', 'Rounded banner with photograph']], { group: 'Page opening', default: 'plain' }), { ...links('actions', 'Buttons'), group: 'Page opening' },
      text('listHeading', 'Heading above the list', { group: 'Page opening', help: 'Only used on pages with a list, such as Departments.' }), area('listText', 'Text above the list', { group: 'Page opening' }),
      f('sections', 'blocks', 'Sections', { group: 'Sections', help: 'Sections appear on the page in this order. On listing pages they follow the list.' }), ...seo
    ]
  },
  doctors: {
    label: 'Doctors', singular: 'doctor', nav: 'Hospital', titleField: 'name', subtitleField: 'designation', imageField: 'photo', path: d => `/doctors/${d.slug}`, intro: 'Profiles shown in the doctor directory and on department pages.',
    fields: [
      text('name', 'Full name', { required: true, help: 'Include the title, for example Dr. Asha Verma.' }), slug, image('photo', 'Photograph', { help: 'A portrait works best, at least 800 pixels wide.' }), text('designation', 'Designation', { required: true, help: 'For example Senior Consultant, Cardiology' }),
      refs('departments', 'Departments', 'departments', { required: true }), text('qualifications', 'Qualifications', { group: 'Credentials', help: 'Exactly as registered, for example MBBS, MD, DM (Cardiology)' }), f('experienceYears', 'number', 'Years of experience', { group: 'Credentials', min: 0, max: 70 }), text('registration', 'Medical council registration number', { group: 'Credentials' }),
      lines('training', 'Education and training', { group: 'Credentials', help: 'One per line' }), lines('memberships', 'Memberships', { group: 'Credentials', help: 'One per line' }),
      area('summary', 'Short introduction', { group: 'Profile', max: 260 }), rich('bio', 'About the doctor', { group: 'Profile' }), lines('expertise', 'Areas of expertise', { group: 'Profile', help: 'One per line' }), refs('treatments', 'Treatments performed', 'treatments', { group: 'Profile' }), text('languages', 'Languages spoken', { group: 'Profile' }),
      list('schedule', 'Consultation hours', [text('days', 'Days', { required: true }), text('time', 'Time', { required: true })], { group: 'Availability', itemLabel: 'days', noun: 'session' }), bool('acceptsAppointments', 'Patients can request an appointment', { group: 'Availability', default: true }), bool('featured', 'Feature on the homepage', { group: 'Availability' }), ...seo
    ]
  },
  departments: {
    label: 'Departments', singular: 'department', nav: 'Hospital', titleField: 'name', subtitleField: 'group', imageField: 'image', path: d => `/departments/${d.slug}`, intro: 'Clinical departments. Doctors and treatments are linked to them.',
    fields: [
      text('name', 'Name', { required: true }), slug, icon, select('group', 'Type', [['Medical', 'Medical'], ['Surgical', 'Surgical'], ['Diagnostics and support', 'Diagnostics and support']], { default: 'Medical' }), area('summary', 'Summary', { required: true, max: 240 }), image('image'),
      rich('overview', 'About the department', { group: 'Details' }), lines('conditions', 'Conditions treated', { group: 'Details', help: 'One per line' }), lines('services', 'Services offered', { group: 'Details', help: 'One per line' }), rich('whenToVisit', 'When to see a specialist', { group: 'Details' }), text('phone', 'Direct phone number', { group: 'Details' }), faqs, ...seo
    ]
  },
  treatments: {
    label: 'Treatments and procedures', singular: 'treatment', nav: 'Hospital', titleField: 'name', subtitleField: 'kind', imageField: 'image', path: d => `/treatments/${d.slug}`, intro: 'Treatments, operations and tests, each linked to a department.',
    fields: [
      text('name', 'Name', { required: true }), slug, ref('department', 'Department', 'departments', { required: true }), select('kind', 'Type', [['Procedure', 'Procedure'], ['Treatment', 'Treatment'], ['Test', 'Test']], { default: 'Procedure' }), bool('advanced', 'List on the Procedures page'), text('tagline', 'Short line', { max: 60, help: 'A few words for compact lists, such as Keyhole ligament repair.' }), area('summary', 'Summary', { required: true, max: 240 }), image('image'),
      rich('overview', 'What it is', { group: 'Details' }), rich('why', 'Why it may be recommended', { group: 'Details' }), rich('preparation', 'How to prepare', { group: 'Details' }), list('steps', 'What happens', [text('title', 'Step', { required: true }), area('text', 'Description')], { group: 'Details', itemLabel: 'title', noun: 'step' }), rich('recovery', 'Recovery', { group: 'Details' }), rich('risks', 'Risks to discuss', { group: 'Details' }), faqs, ...seo
    ]
  },
  centres: {
    label: 'Centres of excellence', singular: 'centre', nav: 'Hospital', titleField: 'name', imageField: 'image', path: d => `/centres-of-excellence/${d.slug}`, intro: 'Programmes that bring several departments together.',
    fields: [
      text('name', 'Name', { required: true }), slug, icon, text('tagline', 'Short line', { max: 60, help: 'A few words for compact cards.' }), area('summary', 'Summary', { required: true, max: 260 }), image('image'), rich('overview', 'About the centre', { group: 'Details' }), list('highlights', 'How care is organised', [text('title', 'Title', { required: true }), area('text', 'Description')], { group: 'Details', itemLabel: 'title', noun: 'point' }),
      refs('departments', 'Departments involved', 'departments', { group: 'Linked content' }), refs('treatments', 'Treatments offered', 'treatments', { group: 'Linked content' }), ...seo
    ]
  },
  facilities: {
    label: 'Facilities', singular: 'facility', nav: 'Hospital', titleField: 'name', subtitleField: 'category', imageField: 'image', path: () => '/facilities', intro: 'Spaces and equipment shown on the Facilities page.',
    fields: [text('name', 'Name', { required: true }), text('category', 'Category', { required: true, suggest: true, help: 'For example Critical care, Imaging, Inpatient stay' }), area('summary', 'Description', { required: true }), lines('points', 'Details', { help: 'One per line. Optional.' }), icon, image('image')]
  },
  stories: {
    label: 'Patient stories', singular: 'story', nav: 'Stories and articles', titleField: 'title', subtitleField: 'patientName', imageField: 'image', path: d => `/patient-stories/${d.slug}`, intro: 'Only publish a story when the patient has agreed in writing.',
    fields: [
      text('title', 'Headline', { required: true }), slug, text('patientName', 'Patient name or initials', { required: true }), bool('consent', 'The patient has given written consent to publish this story', { mustBeTrue: true, help: 'Required before publishing.' }), area('quote', 'Quotation', { required: true, max: 400 }), image('image'), f('videoUrl', 'url', 'Video link', { help: 'A YouTube link. Optional.' }),
      ref('department', 'Department', 'departments'), ref('doctor', 'Treated by', 'doctors'), ref('treatment', 'Treatment', 'treatments'), rich('body', 'Full story'), ...seo
    ]
  },
  articles: {
    label: 'Health articles', singular: 'article', nav: 'Stories and articles', titleField: 'title', subtitleField: 'category', imageField: 'image', path: d => `/health-library/${d.slug}`, intro: 'Articles in the health library.',
    fields: [
      text('title', 'Title', { required: true }), slug, text('category', 'Category', { required: true, suggest: true }), f('date', 'date', 'Date', { required: true }), area('summary', 'Summary', { required: true, max: 260 }), image('image'), rich('body', 'Article', { required: true }),
      text('author', 'Written by', { group: 'Review' }), ref('reviewer', 'Medically reviewed by', 'doctors', { group: 'Review' }), refs('departments', 'Related departments', 'departments', { group: 'Review' }), ...seo
    ]
  },
  gallery: {
    label: 'Gallery', singular: 'photograph', nav: 'Stories and articles', titleField: 'title', subtitleField: 'category', imageField: 'image', path: () => '/gallery', intro: 'Photographs on the Gallery page.',
    fields: [text('title', 'Title', { required: true }), text('category', 'Category', { required: true, suggest: true }), image('image', 'Photograph', { required: true })]
  }
};

export const singletons = {
  settings: {
    label: 'Site settings', path: () => '/', intro: 'Name, contact details, menus and launch status.',
    fields: [
      select('siteMode', 'Website status', [['setup', 'In setup: sample content is shown and labelled, search engines are asked to stay away'], ['live', 'Live: sample content is hidden, search engines are welcome']], { group: 'Launch', default: 'setup' }),
      text('name', 'Hospital name', { group: 'Identity', required: true, help: 'Write {hospital} anywhere in your text to insert this name.' }), text('descriptor', 'Line under the name', { group: 'Identity' }), image('logo', 'Logo', { group: 'Identity', help: 'PNG or WebP with a transparent background. Replaces the name in the header.' }), image('shareImage', 'Sharing image', { group: 'Identity', help: 'Shown when a link is shared on WhatsApp or social media.' }), area('description', 'Search description', { group: 'Identity', max: 170 }),
      text('phone', 'Main phone', { group: 'Contact' }), text('emergencyPhone', 'Emergency phone', { group: 'Contact' }), text('appointmentPhone', 'Appointments phone', { group: 'Contact' }), text('whatsapp', 'WhatsApp number', { group: 'Contact', help: 'With country code, digits only' }), text('email', 'Email', { group: 'Contact' }), area('address', 'Address', { group: 'Contact' }), f('mapUrl', 'url', 'Directions link', { group: 'Contact', help: 'The Google Maps share link' }), f('mapEmbed', 'url', 'Map embed address', { group: 'Contact', help: 'In Google Maps choose Share, Embed a map, and paste only the address that starts with https://www.google.com/maps/embed' }),
      list('hours', 'Opening hours', [text('label', 'Service', { required: true }), text('time', 'Hours', { required: true })], { group: 'Contact', itemLabel: 'label', noun: 'entry' }),
      { ...links('socials', 'Social media', 8), group: 'Contact' },
      text('announcement', 'Announcement', { group: 'Announcement', help: 'A short notice at the top of every page. Leave empty to hide it.' }), f('announcementUrl', 'url', 'Announcement link', { group: 'Announcement' }),
      { ...links('mainNav', 'Main menu', 8), group: 'Menus' }, { ...links('utilityNav', 'Top bar links', 4), group: 'Menus' }, list('headerAction', 'Header button', linkFields, { max: 1, itemLabel: 'label', noun: 'button', group: 'Menus' }),
      list('footerColumns', 'Footer columns', [text('title', 'Column title', { required: true }), list('links', 'Links', linkFields, { max: 10, itemLabel: 'label', noun: 'link' })], { max: 4, itemLabel: 'title', noun: 'column', group: 'Menus' }), area('footerText', 'Footer text', { group: 'Menus' }), text('legalLine', 'Copyright line', { group: 'Menus' })
    ]
  },
  labels: {
    label: 'Labels and form text', path: () => '/', intro: 'Small pieces of text used across the website: headings on detail pages, buttons and form messages.',
    fields: Object.entries({
      'Buttons and links': { viewProfile: 'View profile', bookWith: 'Book appointment', viewDetails: 'View details', viewDoctors: 'View all doctors', loadMore: 'Load more', readStory: 'Read full story', readArticle: 'Read article', viewAll: 'View all', search: 'Search', menu: 'Menu', close: 'Close', directions: 'Get directions', callUs: 'Call', emergency: 'Emergency', location: 'Location', contactInformation: 'Contact information' },
      'Lists and filters': { filterDepartment: 'Department', filterAll: 'All', showing: 'Showing', centresTab: 'Specialities', proceduresTab: 'Procedures', doctorSearch: 'Search doctors', treatmentSearch: 'Search treatments', noResults: 'Nothing matches that search. Try a different word, or call us and we will help.', noDoctors: 'Doctor profiles are being added. Call us and we will connect you with the right specialist.', noStories: 'Patient stories will appear here once they are published.', sampleTag: 'Sample' },
      'Doctor pages': { aboutDoctor: 'About', expertise: 'Areas of expertise', training: 'Education and training', memberships: 'Memberships', schedule: 'Consultation hours', languages: 'Languages', experience: 'Experience', years: 'years', registration: 'Registration', qualifications: 'Qualifications' },
      'Department and treatment pages': { conditions: 'Conditions we treat', services: 'Services', whenToVisit: 'When to see a specialist', departmentTreatments: 'Treatments and procedures', departmentDoctors: 'Doctors in this department', treatmentWhy: 'Why it may be recommended', treatmentPreparation: 'How to prepare', treatmentSteps: 'What happens', treatmentRecovery: 'Recovery', treatmentRisks: 'Risks to discuss with your doctor', treatmentDoctors: 'Doctors who perform this', questions: 'Common questions', involved: 'Departments involved', organised: 'How care is organised', relatedArticles: 'Related articles', medicalNote: 'This page is general information. It does not replace advice from your doctor.' },
      'Forms': { formName: 'Full name', formPhone: 'Phone number', formEmail: 'Email (optional)', formDepartment: 'Department', formDoctor: 'Preferred doctor', formAny: 'No preference', formDate: 'Preferred date', formMessage: 'How can we help?', formConsent: 'I agree to {hospital} using these details to contact me about this request.', formSubmitContact: 'Send message', formSubmitAppointment: 'Request appointment', formNote: 'This is a request, not a confirmed booking. Our team will call you to confirm a time.', formEmergency: 'For a medical emergency, call instead of using this form.', formSuccessContact: 'Your message has been sent. We will get back to you.', formSuccessAppointment: 'Your request has been sent. We will call you to confirm a time.' },
      'Not found page': { notFoundTitle: 'We could not find that page', notFoundText: 'It may have moved. Search the site, or start from one of these pages.' }
    }).flatMap(([group, items]) => Object.entries(items).map(([name, value]) => (value.length > 70 ? area : text)(name, value, { group, default: value, isLabel: true })))
  }
};

export const systemPages = ['home', 'about', 'doctors', 'departments', 'treatments', 'advanced-procedures', 'centres-of-excellence', 'patient-stories', 'health-library', 'facilities', 'gallery', 'contact', 'book-appointment', 'patients-and-visitors', 'privacy', 'terms'];
export const reservedSlugs = ['admin', 'api', 'media', 'assets', 'search', 'enquiry', 'sitemap.xml', 'robots.txt', 'health', 'favicon.ico'];
export const typeOf = type => collections[type] || singletons[type];
export const isSingleton = type => Object.hasOwn(singletons, type);

export function emptyValue(field) {
  if (field.default !== undefined) return field.default;
  if (['list', 'blocks', 'refs', 'lines'].includes(field.type)) return [];
  if (field.type === 'boolean') return false;
  if (field.type === 'number') return null;
  return '';
}
export const emptyDoc = fields => Object.fromEntries(fields.map(field => [field.name, structuredClone(emptyValue(field))]));
export const slugify = value => String(value).normalize('NFKD').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);

/** Starter contact details. They are visible during setup and left out once the site is live. */
export const placeholders = { name: 'Hospital Name', phone: '000 0000 0000', emergencyPhone: '000 000', appointmentPhone: '000 0000 0000', email: 'info@example.com', address: 'Hospital address\nCity, State, PIN code' };

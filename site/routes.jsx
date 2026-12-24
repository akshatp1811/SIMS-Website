import { page } from './data.js';
import { ContentPage } from './pages/ContentPage.jsx';
import { DoctorList, DoctorPage } from './pages/Doctors.jsx';
import { DepartmentList, DepartmentPage, TreatmentList, AdvancedList, TreatmentPage, CentreList, CentrePage } from './pages/Care.jsx';
import { StoryList, StoryPage, ArticleList, ArticlePage } from './pages/Stories.jsx';
import { FacilityList, GalleryList } from './pages/Places.jsx';
import { SearchPage, NotFound } from './pages/Search.jsx';

// Pages whose main content is a list. Their heading, introduction and extra sections come from the CMS.
const listings = { doctors: DoctorList, departments: DepartmentList, treatments: TreatmentList, 'advanced-procedures': AdvancedList, 'centres-of-excellence': CentreList, 'patient-stories': StoryList, 'health-library': ArticleList, facilities: FacilityList, gallery: GalleryList };
const details = {
  doctors: ['doctors', DoctorPage, 'summary', 'photo'], departments: ['departments', DepartmentPage], treatments: ['treatments', TreatmentPage], 'centres-of-excellence': ['centres', CentrePage], 'patient-stories': ['stories', StoryPage, 'quote'], 'health-library': ['articles', ArticlePage]
};

export function resolveRoute(site, path, query) {
  const [, first = '', second, extra] = path.split('/');
  if (!extra && second && details[first]) {
    const [type, View, summary = 'summary', image = 'image'] = details[first];
    const item = site[type].find(entry => entry.slug === second);
    if (item) return { type, item, title: item.seoTitle || item.name || item.title, description: item.seoDescription || item[summary], image: item[image], trail: [page(site, first)], element: <View item={item} />, noindex: item.sample };
  }
  if (path === '/search') return { title: site.labels.search, noindex: true, element: <SearchPage query={String(query.q || '').slice(0, 80)} /> };
  if (!second) {
    const item = first ? site.pages.find(entry => entry.slug === first && entry.id !== 'home') : page(site, 'home');
    if (item) return { type: 'page', item, title: item.seoTitle || (first ? item.title : ''), description: item.seoDescription || item.intro, image: item.image, element: <ContentPage page={item} Listing={listings[item.id]} /> };
  }
  return { status: 404, noindex: true, title: site.labels.notFoundTitle, element: <NotFound /> };
}

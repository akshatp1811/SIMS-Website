import { useSite } from '../context.js';
import { FacilityMosaic, GalleryGrid } from '../components/Blocks.jsx';
import { FilterLinks, SectionHead } from '../components/ui.jsx';

export function FacilityList({ page }) {
  const { site, query } = useSite(); const categories = [...new Set(site.facilities.map(item => item.category))], current = categories.includes(query.category) ? query.category : '';
  return <><SectionHead heading={page.listHeading} text={page.listText} centred />{site.facilities.length > 6 && <FilterLinks values={categories} current={current} name="category" label="Facility categories" />}<FacilityMosaic items={site.facilities.filter(item => !current || item.category === current)} /></>;
}
export const GalleryList = GalleryGrid;

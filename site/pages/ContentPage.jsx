import { Blocks } from '../components/Blocks.jsx';
import { PageHead } from '../components/ui.jsx';

export function ContentPage({ page, Listing }) {
  const opensWithHero = page.sections.find(section => !section.hidden)?.type === 'hero';
  return <>{!opensWithHero && <PageHead title={page.heading || page.title} accent={page.accent} badge={page.badge} intro={page.intro} image={page.image} opening={page.opening} actions={page.actions} />}{Listing && <div className="wrap listing"><Listing page={page} /></div>}<Blocks sections={page.sections} /></>;
}

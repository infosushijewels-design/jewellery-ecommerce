import ExploreCollectionsCarousel from './ExploreCollectionsCarousel';
import { getPublicHomepageCollections } from '@/lib/supabase/public';
import { FALLBACK_COLLECTION_CARDS } from '@/lib/homepageCollections';

/** The 4th card is fixed in code: Admin edits to its title, subtitle, link and image are ignored. */
const { title, subtitle, href, image_url } = FALLBACK_COLLECTION_CARDS.find((card) => card.id === 'bridal')!;
const MANGALSUTRA_CARD = { title, subtitle, href, image_url };

/** Server wrapper: fetches admin-managed cards (Admin → Homepage Collections) and
 *  hands them to the client carousel. Falls back to the 5 originally-hardcoded
 *  cards until migration 040 is applied (see lib/homepageCollections.ts). */
export default async function ExploreCollections() {
  const items = await getPublicHomepageCollections();
  const cards = items.map((item) =>
    item.title === 'Bridal Sets' || item.title === 'Mangalsutra' || item.sort_order === 4
      ? { ...item, ...MANGALSUTRA_CARD }
      : item,
  );
  return <ExploreCollectionsCarousel items={cards} />;
}

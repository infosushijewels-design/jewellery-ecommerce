/** "Explore Our Collections" carousel cards — shown on the homepage, managed in Admin → Homepage Collections. */
export interface CollectionCard {
  id: string;
  title: string;
  subtitle: string | null;
  image_url: string;
  href: string;
  is_active: boolean;
  sort_order: number;
}

/** Shown until migration 040 is applied (same 5 cards it seeds, in the same order). */
export const FALLBACK_COLLECTION_CARDS: CollectionCard[] = [
  { id: 'necklaces', title: 'Necklaces', subtitle: 'Layered & Chokers', image_url: '/images/Luxe%20Floral%20Necklace%20Beauty%20Portrait.png', href: '/category/necklaces', is_active: true, sort_order: 1 },
  { id: 'earrings', title: 'Earrings', subtitle: 'Solitaires & Drops', image_url: '/images/Glamorous%20Gold%20Teardrop%20Earrings%20Portrait.png', href: '/category/earrings', is_active: true, sort_order: 2 },
  { id: 'officewear', title: 'Office Wear', subtitle: 'Minimal & Daily', image_url: '/images/Elegant%20Portrait%20with%20Gold%20Jewelry.png', href: '/search?q=minimal', is_active: true, sort_order: 3 },
  { id: 'bridal', title: 'Mangalsutra', subtitle: 'Modern & Diamond', image_url: '/images/b23dbb55-e18e-43e0-86d6-06dd3ae8d423.png', href: '/category/mangalsutra-dc84', is_active: true, sort_order: 4 },
  { id: 'rings', title: 'Rings', subtitle: 'Bands & Cocktails', image_url: '/images/Elegant%20Ring%20Beauty%20Portrait.png', href: '/category/rings', is_active: true, sort_order: 5 },
];

export function sortCollectionCards(cards: CollectionCard[]): CollectionCard[] {
  return [...cards].sort((a, b) => a.sort_order - b.sort_order);
}

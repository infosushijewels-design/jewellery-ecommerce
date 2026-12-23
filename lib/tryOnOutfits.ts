/**
 * Ready-made outfits a customer can try their jewellery with. The browser only ever sends an outfit id; the server
 * looks the id up here, so nobody can make it fetch an arbitrary image.
 * Each image is a garment-only crop (no face) in /public/images/tryon-outfits/.
 */
import type { TryOnZone } from './tryOnModels';

export interface TryOnOutfit {
  id: string;
  label: string;
  imageUrl: string;
  alt: string;
  /** Zones this outfit suits: it must leave that part of the body bare. */
  zones: TryOnZone[];
}

const outfit = (id: string, label: string, alt: string, zones: TryOnZone[]): TryOnOutfit => ({
  id,
  label,
  alt,
  zones,
  imageUrl: `/images/tryon-outfits/${id}.jpg`,
});

// Neck pieces need an open neckline; wrist pieces need a short or rolled sleeve. Ear and ring pieces show fine in any outfit.
export const TRY_ON_OUTFITS: TryOnOutfit[] = [
  outfit('golden-saree-blouse', 'Golden Saree', 'Golden saree with a scoop-neck blouse', ['neck']),
  outfit('espresso-velvet-off-shoulder', 'Velvet Evening', 'Espresso velvet off-shoulder dress', ['neck']),
  outfit('ivory-knit-v-neck', 'Ivory Knit', 'Ivory ribbed knit top with a wide neckline', ['neck']),
  outfit('champagne-satin-drape', 'Champagne Satin', 'Champagne satin off-shoulder drape', ['neck']),
  outfit('ivory-blazer-set', 'Ivory Blazer', 'Ivory linen blazer over a scoop-neck top', ['neck']),
  outfit('linen-rolled-sleeve', 'Linen Shirt', 'Cream linen shirt with a rolled sleeve', ['wrist']),
  outfit('cream-sleeveless-top', 'Cream Sleeveless', 'Cream sleeveless scoop-neck top', ['wrist']),
];

export function getOutfitsForZone(zone: TryOnZone): TryOnOutfit[] {
  return TRY_ON_OUTFITS.filter((o) => o.zones.includes(zone));
}

/** Returns the outfit only if it exists and suits this zone. */
export function findOutfit(id: string, zone: TryOnZone): TryOnOutfit | null {
  return TRY_ON_OUTFITS.find((o) => o.id === id && o.zones.includes(zone)) ?? null;
}

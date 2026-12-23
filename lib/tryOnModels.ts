/** Preset try-on models for customers who don't want to upload their own photo. */

export type TryOnZone = 'neck' | 'ear' | 'wrist' | 'hand';

export interface TryOnModel {
  id: string;
  label: string;
  imageUrl: string;
  alt: string;
}

export interface TryOnZoneConfig {
  zone: TryOnZone;
  label: string;
  subtitle: string;
  /** Label of the "adjust my outfit" option for this zone; null when there is nothing to adjust. */
  adjustLabel: string | null;
  /** Finishes "Please upload ..." in messages asking for a better photo. */
  photoHint: string;
  models: TryOnModel[];
}

const model = (zone: TryOnZone, n: number, alt: string): TryOnModel => ({
  id: `${zone}-${n}`,
  label: `Model ${n}`,
  imageUrl: `/images/tryon-models/${zone}-${n}.png`,
  alt,
});

// Every photo must be completely jewellery-free, otherwise the AI mixes it with the product.
export const TRY_ON_ZONES: Record<TryOnZone, TryOnZoneConfig> = {
  neck: {
    zone: 'neck',
    label: 'Or try on a neck model',
    subtitle: 'Choose a neck model',
    adjustLabel: 'Adjust my neckline if it hides the jewellery',
    photoHint: 'a photo where your neck and collarbone are clearly visible',
    models: [1, 2].map((n) => model('neck', n, `Neck and collarbone portrait, model ${n}`)),
  },
  ear: {
    zone: 'ear',
    label: 'Or try on an ear model',
    subtitle: 'Choose an ear model',
    adjustLabel: 'Tuck my hair back if it hides my ears',
    photoHint: 'a side-profile photo with your ear clearly visible',
    models: [1, 2, 3].map((n) => model('ear', n, `Side profile with visible ear, model ${n}`)),
  },
  wrist: {
    zone: 'wrist',
    label: 'Or try on a wrist model',
    subtitle: 'Choose a wrist model',
    adjustLabel: 'Roll up my sleeve if it covers my wrist',
    photoHint: 'a photo showing your bare wrist and forearm',
    models: [1, 2].map((n) => model('wrist', n, `Hand and wrist, model ${n}`)),
  },
  hand: {
    zone: 'hand',
    label: 'Or try on a hand model',
    subtitle: 'Choose a hand model',
    adjustLabel: null,
    photoHint: 'a photo showing your hand with the fingers clearly visible',
    models: [1, 2, 3].map((n) => model('hand', n, `Hand and fingers close-up, model ${n}`)),
  },
};

// Order matters: "Necklace & Earring Set" is a neck piece, and "Stud Ring" is a ring.
// Word boundaries keep "earring" from matching "ring".
const ZONE_PATTERNS: [RegExp, TryOnZone][] = [
  [/\b(necklaces?|pendants?|mangalsutras?|chokers?|haar)\b/i, 'neck'],
  [/\b(ear[\s-]?rings?|jhumkas?|jhumkis?)\b/i, 'ear'],
  [/\b(bangles?|bracelets?|kadas?)\b/i, 'wrist'],
  [/\b(rings?|solitaires?|bands?)\b/i, 'hand'],
  [/\b(studs?|drops?|hoops?)\b/i, 'ear'],
];

function matchZone(text: string): TryOnZone | null {
  return ZONE_PATTERNS.find(([pattern]) => pattern.test(text))?.[1] ?? null;
}

/** The category decides; the title is only used when the category says nothing. Defaults to neck. */
export function getTryOnZone(category: string | null | undefined, productTitle: string): TryOnZoneConfig {
  return TRY_ON_ZONES[matchZone(category ?? '') ?? matchZone(productTitle) ?? 'neck'];
}

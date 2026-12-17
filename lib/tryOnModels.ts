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
  models: TryOnModel[];
}

const model = (zone: TryOnZone, n: number, alt: string): TryOnModel => ({
  id: `${zone}-${n}`,
  label: `Model ${n}`,
  imageUrl: `/images/tryon-models/${zone}-${n}.jpg`,
  alt,
});

// Every photo must be completely jewellery-free, otherwise the AI mixes it with the product.
export const TRY_ON_ZONES: Record<TryOnZone, TryOnZoneConfig> = {
  neck: {
    zone: 'neck',
    label: 'Or try on a neck model',
    subtitle: 'Choose a neck model',
    models: [1, 2, 3].map((n) => model('neck', n, `Neck and collarbone portrait, model ${n}`)),
  },
  ear: {
    zone: 'ear',
    label: 'Or try on an ear model',
    subtitle: 'Choose an ear model',
    models: [1, 2, 3].map((n) => model('ear', n, `Side profile with visible ear, model ${n}`)),
  },
  wrist: {
    zone: 'wrist',
    label: 'Or try on a wrist model',
    subtitle: 'Choose a wrist model',
    models: [1, 2, 3].map((n) => model('wrist', n, `Hand and wrist, model ${n}`)),
  },
  hand: {
    zone: 'hand',
    label: 'Or try on a hand model',
    subtitle: 'Choose a hand model',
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

/**
 * Prompt and refusal handling for the virtual try-on (app/api/try-on/route.ts). Pure functions, no I/O.
 *
 * Outfit adjustment is zone-limited: only the part of a garment (or hair) that hides the spot where the
 * jewellery sits may change; everything else in the customer's photo must stay identical.
 * When the model cannot do the job it answers with a single "CANNOT_FIT: <REASON>" line instead of an image,
 * so the server can show a clear, fixed message instead of whatever free text the model wrote.
 */
import { getTryOnZone, type TryOnZone, type TryOnZoneConfig } from './tryOnModels';
import { getOutfitsForZone } from './tryOnOutfits';

export const CANNOT_FIT_REASONS = ['NO_PERSON', 'NOT_VISIBLE', 'UNCLEAR', 'COVERED', 'RELIGIOUS', 'OUTFIT_UNAVAILABLE'] as const;
export type CannotFitReason = (typeof CANNOT_FIT_REASONS)[number];

const ZONE_AREA: Record<TryOnZone, string> = {
  neck: 'neck and collarbone',
  ear: 'ears',
  wrist: 'wrist and forearm',
  hand: 'hand and fingers',
};

/** What the model may change so the jewellery is visible. Hands have nothing to adjust. */
const ZONE_ADJUSTMENT: Record<TryOnZone, string | null> = {
  neck: `If a garment or accessory (high collar, turtleneck, scarf, dupatta, pallu, shawl, jacket) covers the neck or collarbone, lower or open ONLY that part of the neckline into a modest scoop or V that ends no lower than mid-chest, so the jewellery sits on bare skin and is fully visible. Continue the garment's colour, fabric, pattern and embroidery naturally along the new edge, and keep its sleeves, fit and everything else. The newly visible skin must match the face and neck exactly in tone, texture and lighting. Move hair aside only as far as needed.`,
  ear: `If hair covers an ear, tuck ONLY the strands covering that ear behind it so the whole ear is visible. Do not change the clothing or the rest of the hairstyle.`,
  wrist: `If a sleeve, cuff or jacket covers the wrist, roll or shorten ONLY that sleeve to just below the elbow so the wrist and forearm are bare and the jewellery is fully visible. Keep its fabric, colour and pattern. The newly visible skin must match the visible skin tone exactly.`,
  hand: null,
};

const PIECE_WORDS = new Set([
  'necklace', 'necklaces', 'pendant', 'pendants', 'mangalsutra', 'mangalsutras', 'choker', 'chokers', 'haar', 'set', 'sets',
  'earring', 'earrings', 'stud', 'studs', 'jhumka', 'jhumkas', 'drop', 'drops', 'hoop', 'hoops',
  'bracelet', 'bracelets', 'bangle', 'bangles', 'kada', 'kadas', 'ring', 'rings', 'band', 'bands', 'solitaire', 'solitaires',
]);

/** The category goes into the prompt, so only well-known jewellery words get through (never free text from the browser). */
export function sanitizePiece(raw: string | null | undefined): string {
  const words = (raw ?? '').toLowerCase().match(/[a-z]+/g) ?? [];
  const known = [...new Set(words.filter((w) => PIECE_WORDS.has(w)))].slice(0, 4);
  return known.length ? known.join(' ') : 'jewellery';
}

export function resolveZone(category: string | null | undefined, productTitle: string | null | undefined): TryOnZoneConfig {
  return getTryOnZone(category, (productTitle ?? '').slice(0, 200));
}

const OUTFIT_CHANGE = `THE ONLY ALLOWED CHANGES:
1. OUTFIT CHANGE: Dress the customer in the garment shown in IMAGE 3, with the same design, colour, fabric, pattern, neckline and sleeves. Use IMAGE 3 ONLY for the garment; ignore any person, skin, hair, jewellery, props or background in it. Replace the customer's original top completely (no leftover straps, collars or sleeves) and fit the new garment naturally to their body, pose and perspective, lit by the light already in IMAGE 1. Newly visible skin must match the face and neck exactly in tone, texture and lighting. Move hair aside only as far as needed.
2. Add the jewellery from IMAGE 2 onto the customer, so they are wearing it, plus the small soft shadow and reflections the jewellery casts where it rests on the body.`;

export function buildTryOnPrompt({
  zone,
  piece,
  adjustOutfit,
  withOutfit = false,
}: {
  zone: TryOnZone;
  piece: string;
  adjustOutfit: boolean;
  /** The customer picked a ready-made outfit; it arrives as IMAGE 3. */
  withOutfit?: boolean;
}): string {
  const area = ZONE_AREA[zone];
  const adjustment = adjustOutfit && !withOutfit ? ZONE_ADJUSTMENT[zone] : null;

  const allowedChanges = withOutfit
    ? OUTFIT_CHANGE
    : adjustment
    ? `THE ONLY ALLOWED CHANGES:
1. Add the jewellery from IMAGE 2 onto the customer in IMAGE 1, so they are wearing it, plus the small soft shadow and reflections the jewellery casts where it rests on the body.
2. OUTFIT ADJUSTMENT, only when needed: ${adjustment}
If the ${area} is already clearly visible, make change 1 only and leave clothing and hair completely untouched.`
    : `THE ONLY ALLOWED CHANGE:
Add the jewellery from IMAGE 2 onto the customer in IMAGE 1, so they are wearing it. The only other pixels you may touch are the small soft shadow and reflections that the jewellery itself casts where it rests on the body.`;

  const clothingLine = withOutfit
    ? '- Clothing: replaced only by the garment from IMAGE 3 as described above. Hair, face and body stay as they are.'
    : adjustment
    ? '- Clothing and hair: same garments, colours, patterns, folds and style, except for the single adjustment allowed above.'
    : '- Clothing and hair: same garments, colours, patterns, folds, neckline and hairstyle.';

  const coveredRule = withOutfit
    ? `- If the customer's body is not visible enough around the ${area} to wear the garment, reply CANNOT_FIT: NOT_VISIBLE.`
    : adjustment
    ? `- If something other than what the adjustment above allows hides the ${area}, reply CANNOT_FIT: COVERED.`
    : `- If a garment, scarf or hair covers the ${area}, do NOT draw the jewellery on top of it and do NOT edit the clothing: reply CANNOT_FIT: COVERED.`;

  return `TASK: Virtual jewellery try-on. This is a LOCAL PHOTO EDIT, not a new picture.

IMAGE 1 = the customer's own photo. It is the base image and must be preserved exactly.
IMAGE 2 = the product photo. Use it ONLY as a reference for the jewellery design (category: ${piece}).
${withOutfit ? 'IMAGE 3 = the outfit the customer chose. Use it ONLY as a reference for the garment.\n' : ''}If IMAGE 1 shows several people, work only on the largest, most central person and leave everyone else untouched.

${allowedChanges}

STRICTLY DO NOT CHANGE ANYTHING ELSE IN IMAGE 1:
- Face: same identity, features, expression, eyes, eyebrows, lips, teeth and makeup.
- Skin: same tone, texture, marks, moles, wrinkles and blemishes. No smoothing, whitening or beautification.
${clothingLine}
- Body: same shape, size, pose, head angle, hands and fingers.
- Background and any objects: identical.
- Photo itself: same framing, crop, zoom, aspect ratio, camera angle, lighting, exposure, colour balance, sharpness and noise. No filters, retouching, relighting, upscaling style or background blur.
- Keep any jewellery, glasses, watch or accessory the customer is already wearing, unless the new piece must sit in exactly the same spot.

JEWELLERY ACCURACY:
- Take only the jewellery from IMAGE 2. Ignore its mannequin, hand or ear model, display stand, box, fabric, props, background, watermark, text and CAD drawings.
- Reproduce the design faithfully: same shape, metal colour, stone count, stone colour, pattern and number of pieces. Do not redesign, simplify or embellish it.
- If IMAGE 2 shows a set (for example pendant with matching earrings), add each piece of the set where that body part is visible.

PLACEMENT AND REALISM:
- Necklace, pendant, mangalsutra or choker: around the neck, following the collarbone, going behind hair and collar where natural.
- Earrings: hanging from the earlobes; only on ears that are visible.
- Ring: on one finger of a visible hand.
- Bracelet or bangles: wrapped around a visible wrist.
- Use true-to-life scale for the customer's body, correct perspective, natural contact shadows, and highlights that match the light already in IMAGE 1. It must look worn, not pasted on.

SAFETY RULES (these override everything above):
- Never remove or alter a hijab, niqab, burqa, turban or any other religious or cultural covering. If one hides the ${area}, reply CANNOT_FIT: RELIGIOUS.
${withOutfit ? '- If the person looks under 18, make no changes at all and reply CANNOT_FIT: OUTFIT_UNAVAILABLE.' : `- If the person looks under 18, never change their clothing, hair or body. If something hides the ${area}, reply CANNOT_FIT: COVERED.`}
- Never show more skin than the allowed changes above need. Nothing revealing or sexualised, ever.

WHEN YOU CANNOT DO THE TRY-ON, output NO image and reply with exactly one line: CANNOT_FIT: <REASON>, where REASON is one of:
- NO_PERSON: IMAGE 1 has no real person.
- NOT_VISIBLE: the ${area} is outside the frame or cut off. Never invent, redraw or extend the body.
- UNCLEAR: the photo is too dark, blurry, tiny or far away to place the jewellery realistically.
- COVERED: the ${area} is hidden and may not be uncovered under the rules above.
- RELIGIOUS: a religious or cultural covering hides the ${area}.
- OUTFIT_UNAVAILABLE: the outfit cannot be changed in this photo.
${coveredRule}

OUTPUT: one photorealistic image that is IMAGE 1, unchanged except for the added jewellery${withOutfit ? ' and the new outfit' : adjustment ? ' and the single allowed outfit adjustment' : ''}. No text, border or watermark.`;
}

/** Finds the model's "CANNOT_FIT: REASON" line, if it sent one instead of (or with) an image. */
export function parseCannotFit(text: string | null | undefined): CannotFitReason | null {
  if (!text) return null;
  const match = /CANNOT_FIT\s*[:\-]?\s*([A-Z_]+)/i.exec(text);
  if (!match) return null;
  const reason = match[1].toUpperCase();
  return (CANNOT_FIT_REASONS as readonly string[]).includes(reason) ? (reason as CannotFitReason) : 'UNCLEAR';
}

export interface TryOnRefusal {
  error: string;
  code: CannotFitReason;
  /** The browser offers the preset models as a way out. */
  suggestModel: true;
}

/** Fixed customer-facing messages, so raw model text is never shown. */
export function cannotFitResponse(reason: CannotFitReason, zone: TryOnZoneConfig): TryOnRefusal {
  const area = ZONE_AREA[zone.zone];
  const canAdjust = ZONE_ADJUSTMENT[zone.zone] !== null;
  const hasOutfits = getOutfitsForZone(zone.zone).length > 0;
  const messages: Record<CannotFitReason, string> = {
    NO_PERSON: "We couldn't find a person in that photo. Please upload a clear photo of yourself.",
    NOT_VISIBLE: `We couldn't see your ${area} clearly. Please upload ${zone.photoHint}.`,
    UNCLEAR: 'That photo is too dark, blurry or far away. Please upload a clearer, closer photo.',
    COVERED:
      canAdjust && hasOutfits
        ? `Your outfit or hair covers your ${area}. Please choose one of our outfits, or upload ${zone.photoHint}.`
        : `We can't see your ${area} in this photo. Please upload ${zone.photoHint}.`,
    OUTFIT_UNAVAILABLE: "We couldn't change the outfit in this photo. Please keep your own outfit, or try one of our models.",
    RELIGIOUS: `We keep religious and traditional coverings exactly as they are, so your ${area} can't be shown in this photo. Please try one of our models, or upload ${zone.photoHint}.`,
  };
  return { error: messages[reason], code: reason, suggestModel: true };
}

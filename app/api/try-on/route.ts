import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { createServiceRoleClient } from '@/lib/supabase/serviceRole';
import { clientIpHash, recentCount } from '@/lib/requestGuard';
import {
  DEFAULT_GEMINI_FALLBACK_MODEL,
  DEFAULT_GEMINI_MODEL,
  classifyGeminiError,
  resolveTrustedImageUrl,
  sniffImageType,
  trustedImageHosts,
  type GeminiFailure,
} from '@/lib/tryOnSecurity';
import { findOutfit } from '@/lib/tryOnOutfits';
import { buildTryOnPrompt, cannotFitResponse, parseCannotFit, resolveZone, sanitizePiece } from '@/lib/tryOnPrompt';

// Image generation is slower than the old JSON-only analysis call, so this stays close to the platform ceiling.
export const maxDuration = 60;

const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8MB (selfie and product photo)
const GEMINI_TIMEOUT_MS = 30_000; // ceiling for a single attempt — a stuck call should fail over quickly
const TOTAL_BUDGET_MS = 55_000; // everything must finish inside maxDuration
const MIN_RETRY_MS = 12_000; // no point starting the backup model with less than this left
const IMAGE_FETCH_TIMEOUT_MS = 8_000;
const RATE_LIMITS = { perIpPerHour: 10, globalPerHour: 300 };

function jsonError(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

/** Downloads a product photo from a trusted host only: no redirects, a time limit, a size cap, and it must really be an image. */
async function fetchProductImage(url: URL) {
  const res = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(IMAGE_FETCH_TIMEOUT_MS) });
  if (!res.ok) throw new Error(`Could not fetch product image (${res.status})`);
  const declared = Number(res.headers.get('content-length') ?? 0);
  if (declared > MAX_IMAGE_BYTES) throw new Error('Product image is too large');
  const bytes = new Uint8Array(await res.arrayBuffer());
  if (bytes.length > MAX_IMAGE_BYTES) throw new Error('Product image is too large');
  const sniffed = sniffImageType(bytes);
  if (!sniffed) throw new Error('Product image is not a supported image type');
  return { mimeType: sniffed.mimeType, data: Buffer.from(bytes).toString('base64') };
}

type GeneratedImage = { mimeType: string; data: string };

// Outfit pictures never change, so each server instance downloads one only once.
const outfitImageCache = new Map<string, { mimeType: string; data: string }>();


/** Asks one model to generate the composite, giving up after GEMINI_TIMEOUT_MS. */
async function generateWith(
  ai: GoogleGenAI,
  modelName: string,
  selfie: { mimeType: string; data: string },
  product: { mimeType: string; data: string },
  prompt: string,
  timeoutMs: number,
  outfit: { mimeType: string; data: string } | null = null
): Promise<{ image: GeneratedImage | null; text: string | null }> {
  const interaction = await ai.interactions.create(
    {
      model: modelName,
      input: [
        { type: 'image', mime_type: selfie.mimeType, data: selfie.data },
        { type: 'image', mime_type: product.mimeType, data: product.data },
        ...(outfit ? [{ type: 'image' as const, mime_type: outfit.mimeType, data: outfit.data }] : []),
        { type: 'text', text: prompt },
      ],
      // JPEG at 1K keeps the JSON reply well under Vercel's ~4.5MB response limit (a 2K PNG can exceed it).
      response_format: { type: 'image', mime_type: 'image/jpeg', image_size: '1K' },
    },
    { timeout_ms: timeoutMs }
  );

  if (interaction.status === 'failed') {
    const detail = interaction.errors?.[0]?.message || interaction.output_text || 'Generation failed';
    throw new Error(detail);
  }

  const outputImage = interaction.output_image;
  return {
    image: outputImage?.data ? { mimeType: outputImage.mime_type || 'image/jpeg', data: outputImage.data } : null,
    text: interaction.output_text ?? null,
  };
}

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.error('GEMINI_API_KEY is not set.');
      return jsonError('Virtual try-on is not configured yet.', 500);
    }

    const formData = await req.formData();
    const selfie = formData.get('selfie');
    const productImageUrl = formData.get('productImageUrl');
    const category = formData.get('category');
    const productTitle = formData.get('productTitle');
    const outfitId = formData.get('outfitId');
    // Outfit adjustment is opt-in per request and can be switched off for everyone with TRY_ON_ADJUST_OUTFIT=off
    const wantsAdjustment = formData.get('adjustOutfit') === '1' && process.env.TRY_ON_ADJUST_OUTFIT !== 'off';

    if (!(selfie instanceof File)) return jsonError('A selfie image is required.', 400);
    if (typeof productImageUrl !== 'string' || !productImageUrl) return jsonError('A product image URL is required.', 400);
    if (selfie.size > MAX_IMAGE_BYTES) return jsonError('Selfie image is too large. Please use a photo under 8MB.', 413);

    // The selfie must really be a photo (checked from its bytes, not the label the browser sent).
    const selfieBytes = new Uint8Array(await selfie.arrayBuffer());
    const selfieType = sniffImageType(selfieBytes);
    if (!selfieType) return jsonError('Please upload a JPG, PNG, WebP or HEIC photo.', 415);

    // The product photo may only come from our own storage / trusted hosts — the server never fetches arbitrary URLs.
    const imageUrl = resolveTrustedImageUrl(productImageUrl, new URL(req.url).origin, trustedImageHosts(process.env));
    if (!imageUrl) return jsonError('That product image cannot be used for the try-on.', 400);

    // Rate limit: each accepted request costs Gemini quota. Counted per visitor (hashed IP) and across the whole site.
    const admin = createServiceRoleClient();
    if (admin) {
      const ipHash = clientIpHash(req, process.env.SUPABASE_SERVICE_ROLE_KEY!);
      const [mine, everyone] = await Promise.all([
        ipHash ? recentCount(admin, 'try_on_requests', { column: 'ip_hash', value: ipHash }, 60) : Promise.resolve(0),
        recentCount(admin, 'try_on_requests', null, 60),
      ]);
      if (mine >= RATE_LIMITS.perIpPerHour || everyone >= RATE_LIMITS.globalPerHour) {
        return NextResponse.json(
          { error: 'You have tried on a lot of pieces just now. Please wait a little while and try again.' },
          { status: 429, headers: { 'Retry-After': '600' } }
        );
      }
      const { error: logError } = await admin.from('try_on_requests').insert({ ip_hash: ipHash });
      if (logError) console.error('Try-on rate-limit log failed:', logError.message);
      if (Math.random() < 0.05) {
        await admin.from('try_on_requests').delete().lt('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());
      }
    } else {
      console.warn('SUPABASE_SERVICE_ROLE_KEY is not set — try-on is running without rate limiting.');
    }

    let productImage;
    try {
      productImage = await fetchProductImage(imageUrl);
    } catch (err) {
      console.error('Try-on: product image unavailable:', err);
      return jsonError('We could not load this product photo for the try-on. Please try again.', 502);
    }

    const ai = new GoogleGenAI({ apiKey });
    const categoryName = typeof category === 'string' && category.trim() ? category.trim() : null;
    const zone = resolveZone(categoryName, typeof productTitle === 'string' ? productTitle : null);
    // A ready-made outfit is chosen by id from our own list, and replaces the "adjust my outfit" option
    let outfit = null;
    if (typeof outfitId === 'string' && outfitId) {
      outfit = findOutfit(outfitId, zone.zone);
      if (!outfit) return jsonError('That outfit is not available for this piece.', 400);
    }
    const adjustOutfit = !outfit && wantsAdjustment && zone.adjustLabel !== null;
    const prompt = buildTryOnPrompt({ zone: zone.zone, piece: sanitizePiece(categoryName), adjustOutfit, withOutfit: outfit !== null });

    let outfitImage: { mimeType: string; data: string } | null = null;
    if (outfit) {
      outfitImage = outfitImageCache.get(outfit.id) ?? null;
      if (!outfitImage) {
        try {
          const outfitUrl = resolveTrustedImageUrl(outfit.imageUrl, new URL(req.url).origin, trustedImageHosts(process.env));
          if (!outfitUrl) throw new Error('Outfit URL not trusted');
          outfitImage = await fetchProductImage(outfitUrl);
          outfitImageCache.set(outfit.id, outfitImage);
        } catch (err) {
          console.error('Try-on: outfit image unavailable:', err);
          return jsonError('We could not load that outfit. Please keep your own outfit or try again.', 502);
        }
      }
    }

    // Primary model, then ONE retry on the backup if it is overloaded, rate limited, retired or too slow.
    const primary = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
    const fallback = process.env.GEMINI_FALLBACK_MODEL?.trim() || DEFAULT_GEMINI_FALLBACK_MODEL;
    const models = fallback && fallback !== primary ? [primary, fallback] : [primary];

    const startedAt = Date.now();
    const selfieInline = { mimeType: selfieType.mimeType, data: Buffer.from(selfieBytes).toString('base64') };
    let result: { image: GeneratedImage | null; text: string | null } | null = null;
    const failures: GeminiFailure[] = [];
    for (const modelName of models) {
      const remaining = TOTAL_BUDGET_MS - (Date.now() - startedAt);
      if (failures.length > 0 && remaining < MIN_RETRY_MS) break;
      try {
        result = await generateWith(ai, modelName, selfieInline, productImage, prompt, Math.min(GEMINI_TIMEOUT_MS, remaining), outfitImage);
        break;
      } catch (err) {
        const failure = classifyGeminiError(err);
        failures.push(failure);
        console.error(`Try-on: model "${modelName}" failed (${failure.kind}):`, err instanceof Error ? err.message : err);
        if (!failure.retryable) break;
      }
    }

    if (result === null) {
      const has = (kind: GeminiFailure['kind']) => failures.some((f) => f.kind === kind);
      const lastFailure: { kind: GeminiFailure['kind'] } = { kind: has('blocked') ? 'blocked' : has('no_quota') ? 'no_quota' : has('busy') ? 'busy' : has('timeout') ? 'timeout' : 'other' };
      if (lastFailure.kind === 'blocked') return jsonError('That photo could not be used. Please try a different one.', 422);
      if (lastFailure.kind === 'no_quota') {
        console.error('Try-on: this Gemini API key has no image quota. Enable billing for its Google AI Studio project.');
        return jsonError('Virtual try-on is unavailable at the moment. Please check back later.', 503);
      }
      if (lastFailure.kind === 'timeout') return jsonError('The try-on took too long. Please try again.', 504);
      if (lastFailure.kind === 'busy') return jsonError('The try-on is very busy right now. Please try again in a minute.', 503);
      return jsonError('Something went wrong generating your try-on. Please try again.', 500);
    }

    // The model says "CANNOT_FIT: <reason>" when it can't (or must not) do the try-on; show our own fixed message for it.
    const refusal = parseCannotFit(result.text);
    if (refusal) return NextResponse.json(cannotFitResponse(refusal, zone, adjustOutfit), { status: 422 });
    if (!result.image) {
      return NextResponse.json(
        { error: 'Could not generate a try-on for that photo. Please try a clearer one.', code: 'NO_IMAGE', suggestModel: true },
        { status: 422 }
      );
    }

    return NextResponse.json({ image: `data:${result.image.mimeType};base64,${result.image.data}`, adjusted: adjustOutfit, outfit: outfit?.id ?? null });
  } catch (err) {
    console.error('Try-on generation error:', err);
    return jsonError('Something went wrong generating your try-on. Please try again.', 500);
  }
}

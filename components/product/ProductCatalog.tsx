"use client";

import React, { useCallback, useMemo } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import ProductCard from '@/components/product/ProductCard';
import Pagination from '@/components/ui/Pagination';
import FilterSidebar, {
  MetalKey,
  GemstoneKey,
  METAL_OPTIONS,
  GEMSTONE_OPTIONS,
} from '@/components/product/FilterSidebar';
import { Database } from '@/lib/supabase/database.types';
import { STYLE_FILTERS, matchesStyle } from '@/lib/catalogSearch';

type Product = Database['public']['Tables']['products']['Row'];
export type CatalogCategory = { id: string; name: string; slug: string };

/** "bangles" → "bangle", "necklaces" → "necklace" (for matching product titles) */
const singular = (word: string) => word.toLowerCase().replace(/(es|s)$/, '');

/**
 * Does a product belong to the category in ?category=<slug>?
 * Prefers the product's real category; falls back to its title for
 * products that haven't been assigned one yet.
 */
function matchesCategory(product: Product, slug: string, categoriesById: Map<string, CatalogCategory>) {
  const wanted = singular(slug);
  const category = product.category_id ? categoriesById.get(product.category_id) : undefined;
  if (category) {
    // Exact match only — "earrings" must not match "rings"
    return singular(category.slug) === wanted || singular(category.name) === wanted;
  }
  // Whole-word match on the title, e.g. "Gold Bangles" but not "Earrings" for "ring"
  return new RegExp(`\\b${wanted}(e?s)?\\b`, 'i').test(product.title);
}

// Materials are free text and often list several metals, e.g.
// "18K &14K YELLOW & ROSE &WHITE GOLD GOLD & DIAMOND", so match each
// colour on its own word and let one product belong to several metals.
const METAL_MATCHERS: Record<MetalKey, RegExp> = {
  '18k-yellow': /\byellow\b/i,
  '18k-rose': /\brose\b|\bblush\b/i,
  '18k-white': /\bwhite\b/i,
  '22k-gold': /\b22\s?k/i,
  platinum: /\bplatinum\b/i,
};

const PAGE_SIZE = 12;

const GEMSTONE_KEYWORDS = ['pearl', 'emerald', 'ruby', 'sapphire', 'gemstone', 'gem'];

function classifyMetals(material: string): MetalKey[] {
  return (Object.keys(METAL_MATCHERS) as MetalKey[]).filter((key) => METAL_MATCHERS[key].test(material));
}

function classifyGemstone(product: Product): GemstoneKey {
  const haystack = `${product.material} ${product.certification ?? ''} ${product.title}`.toLowerCase();
  // 'dimaond' = the misspelling used in the product data ("Gold & Dimaond")
  if (haystack.includes('diamond') || haystack.includes('dimaond')) return 'solitaire';
  if (GEMSTONE_KEYWORDS.some((token) => haystack.includes(token))) return 'gemstone';
  return 'plain-gold';
}

export default function ProductCatalog({
  products,
  categories = [],
  filterVariant = 'default',
  styleOptions,
}: {
  products: Product[];
  /** Needed for ?category= filtering (e.g. New Arrivals → Latest Bangles) */
  categories?: CatalogCategory[];
  /** 'chips' renders pill-style filters (Rings page) */
  filterVariant?: 'default' | 'chips';
  /** Style chips shown with the chips variant (keys from STYLE_FILTERS) */
  styleOptions?: { key: string; label: string }[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const metalParam = searchParams.get('metal');
  const gemParam = searchParams.get('gem');
  const categoryParam = searchParams.get('category');
  const styleParam = searchParams.get('style');
  const styleLabel = styleParam ? STYLE_FILTERS[styleParam]?.label ?? null : null;
  const categoriesById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const categoryLabel = categoryParam
    ? categories.find((c) => c.slug.toLowerCase() === categoryParam.toLowerCase())?.name ||
      categoryParam.charAt(0).toUpperCase() + categoryParam.slice(1).replace(/-/g, ' ')
    : null;
  const selectedMetals = useMemo(
    () => (metalParam?.split(',').filter(Boolean) as MetalKey[]) || [],
    [metalParam]
  );
  const selectedGemstones = useMemo(
    () => (gemParam?.split(',').filter(Boolean) as GemstoneKey[]) || [],
    [gemParam]
  );

  const updateParams = useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      params.delete('page'); // any filter change starts again from page 1
      Object.entries(updates).forEach(([key, value]) => {
        if (value) params.set(key, value);
        else params.delete(key);
      });
      const query = params.toString();
      router.replace(`${pathname}${query ? `?${query}` : ''}`, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  const handleMetalToggle = (key: MetalKey) => {
    const next = selectedMetals.includes(key)
      ? selectedMetals.filter((m) => m !== key)
      : [...selectedMetals, key];
    updateParams({ metal: next.length > 0 ? next.join(',') : null });
  };

  const handleGemstoneToggle = (key: GemstoneKey) => {
    const next = selectedGemstones.includes(key)
      ? selectedGemstones.filter((g) => g !== key)
      : [...selectedGemstones, key];
    updateParams({ gem: next.length > 0 ? next.join(',') : null });
  };

  const handleClearAll = () => {
    updateParams({ metal: null, gem: null, category: null, style: null });
  };

  // Category narrows the base set; the sidebar filters apply on top
  const scoped = useMemo(
    () =>
      products.filter(
        (p) => (!categoryParam || matchesCategory(p, categoryParam, categoriesById)) && (!styleParam || matchesStyle(p, styleParam, [categoriesById.get(p.category_id ?? '')?.name ?? '']))
      ),
    [products, categoryParam, styleParam, categoriesById]
  );

  const classified = useMemo(
    () =>
      scoped.map((product) => ({
        product,
        metalKeys: classifyMetals(product.material),
        gemstoneKey: classifyGemstone(product),
      })),
    [scoped]
  );

  const metalCounts = useMemo(() => {
    const counts = {} as Record<MetalKey, number>;
    METAL_OPTIONS.forEach((option) => {
      counts[option.key] = classified.filter((item) => item.metalKeys.includes(option.key)).length;
    });
    return counts;
  }, [classified]);

  const gemstoneCounts = useMemo(() => {
    const counts = {} as Record<GemstoneKey, number>;
    GEMSTONE_OPTIONS.forEach((option) => {
      counts[option.key] = classified.filter((item) => item.gemstoneKey === option.key).length;
    });
    return counts;
  }, [classified]);

  const filteredProducts = useMemo(() => {
    return classified
      .filter(({ metalKeys }) => selectedMetals.length === 0 || metalKeys.some((key) => selectedMetals.includes(key)))
      .filter(({ gemstoneKey }) => selectedGemstones.length === 0 || selectedGemstones.includes(gemstoneKey))
      .map(({ product }) => product);
  }, [classified, selectedMetals, selectedGemstones]);

  // Only one page of cards (and images) is rendered at a time; the page lives in ?page=
  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const currentPage = Math.min(Math.max(1, Number(searchParams.get('page')) || 1), totalPages);
  const pageProducts = filteredProducts.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const goToPage = (next: number) => {
    const params = new URLSearchParams(searchParams.toString());
    if (next > 1) params.set('page', String(next));
    else params.delete('page');
    const query = params.toString();
    router.push(`${pathname}${query ? `?${query}` : ''}`);
  };

  const activeFilterCount =
    selectedMetals.length + selectedGemstones.length + (categoryParam ? 1 : 0) + (styleLabel ? 1 : 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <FilterSidebar
        selectedMetals={selectedMetals}
        onMetalToggle={handleMetalToggle}
        metalCounts={metalCounts}
        selectedGemstones={selectedGemstones}
        onGemstoneToggle={handleGemstoneToggle}
        gemstoneCounts={gemstoneCounts}
        resultCount={filteredProducts.length}
        activeFilterCount={activeFilterCount}
        onClearAll={handleClearAll}
        variant={filterVariant}
        styleOptions={styleOptions}
        selectedStyle={styleParam}
        onStyleToggle={(key) => updateParams({ style: styleParam === key ? null : key })}
      />

      <section aria-label="Catalog" className="lg:col-span-9">
        {(categoryLabel || styleLabel) && (
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant mr-1">Showing</span>
            {categoryLabel && (
              <button
                onClick={() => updateParams({ category: null })}
                className="inline-flex items-center gap-1.5 bg-surface-container-low border border-outline-variant/60 text-primary text-sm px-3 py-1.5 rounded-full hover:border-primary transition-colors"
                aria-label={`Remove ${categoryLabel} filter`}
              >
                {categoryLabel}
                <span className="material-symbols-outlined text-base">close</span>
              </button>
            )}
            {styleLabel && (
              <button
                onClick={() => updateParams({ style: null })}
                className="inline-flex items-center gap-1.5 bg-surface-container-low border border-outline-variant/60 text-primary text-sm px-3 py-1.5 rounded-full hover:border-primary transition-colors"
                aria-label={`Remove ${styleLabel} filter`}
              >
                {styleLabel}
                <span className="material-symbols-outlined text-base">close</span>
              </button>
            )}
          </div>
        )}
        {filteredProducts.length === 0 ? (
          <div className="text-center py-20 bg-surface-container-lowest border border-outline-variant/40 rounded-xl">
            <span className="material-symbols-outlined text-[40px] text-outline mb-3 block">search_off</span>
            <h3 className="font-headline-sm text-headline-sm text-primary mb-2">
              {styleLabel && activeFilterCount === 1
                ? `No ${styleLabel.toLowerCase()}${/s$/i.test(styleLabel) ? '' : ' pieces'} yet`
                : categoryLabel && activeFilterCount === 1
                  ? `No ${categoryLabel.toLowerCase()} here yet`
                  : 'No pieces match your filters'}
            </h3>
            <p className="text-on-surface-variant font-body-sm text-body-sm mb-5">
              {(categoryLabel || styleLabel) && activeFilterCount === 1
                ? 'Our ateliers are crafting new pieces in this style. Browse the full collection in the meantime.'
                : 'Try adjusting or clearing your filters to see more of the collection.'}
            </p>
            {activeFilterCount > 0 && (
              <button
                onClick={handleClearAll}
                className="bg-primary text-surface px-6 py-2.5 rounded-full font-label-md uppercase hover:bg-tertiary transition-colors"
              >
                {activeFilterCount === 1 && (categoryLabel || styleLabel) ? 'View All Pieces' : 'Clear All Filters'}
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
            {pageProducts.map((product) => (
              <ProductCard
                key={product.id}
                id={product.id}
                imageSrc={product.image_url}
                imageAlt={product.title}
                badge={product.badge || undefined}
                material={product.material}
                title={product.title}
                certification={product.certification || 'Verified'}
                isNewArrival={product.is_new_arrival}
                isFeatured={product.is_featured}
                slug={product.slug}
              />
            ))}
          </div>
        )}
        <Pagination page={currentPage} totalPages={totalPages} onChange={goToPage} />
      </section>
    </div>
  );
}

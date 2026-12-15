import React, { Suspense } from 'react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import AnnouncementBar from '@/components/layout/AnnouncementBar';
import ProductCatalog from '@/components/product/ProductCatalog';
import { getCategoryList, getProductsByCategorySlug } from '@/lib/supabase/queries';
import Link from 'next/link';

export const revalidate = 0;

// Categories that use pill-style filters, with their Style chips (keys from STYLE_FILTERS,
// same ones the header mega menu links to).
const CHIP_STYLE_OPTIONS: Record<string, { key: string; label: string }[]> = {
  rings: [
    { key: 'engagement', label: 'Engagement' },
    { key: 'solitaire', label: 'Solitaire' },
    { key: 'bands', label: 'Bands' },
  ],
  earrings: [
    { key: 'studs', label: 'Studs' },
    { key: 'hoops', label: 'Hoops' },
    { key: 'drops', label: 'Drops & Dangles' },
    { key: 'chandeliers', label: 'Chandeliers' },
  ],
  // Only "Chain necklace" products carry style info in their title (the others are all titled
  // "neck-line"); pendants and mangalsutras live in their own categories.
  necklaces: [{ key: 'chain', label: 'Chain' }],
  bracelets: [
    { key: 'tennis', label: 'Tennis' },
  ],
  'pendants-2f69': [
    { key: 'lightweight', label: 'Lightweight' },
    { key: 'statement', label: 'Statement' },
    { key: 'diamond', label: 'Diamond' },
    { key: 'gold', label: 'Gold' },
  ],
  'mangalsutra-dc84': [
    { key: 'traditional', label: 'Traditional' },
    { key: 'lightweight', label: 'Lightweight' },
    { key: 'diamond', label: 'Diamond' },
    { key: 'gold', label: 'Gold' },
  ],
  bangles: [
    { key: 'diamond', label: 'Diamond' },
    { key: 'gold', label: 'Gold' },
  ],
};

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ style?: string }>;
}) {
  const { slug } = await params;
  const { style } = await searchParams;
  const [{ category, products: categoryProducts }, categories] = await Promise.all([getProductsByCategorySlug(slug), getCategoryList()]);

  // Mangalsutras live in their own category but are offered as a style under Necklaces.
  let products = categoryProducts;
  if (slug === 'necklaces' && style === 'mangalsutra') {
    const mangalsutra = categories.find((c) => /mangalsutra/i.test(c.name));
    if (mangalsutra) products = [...products, ...(await getProductsByCategorySlug(mangalsutra.slug)).products];
  }

  if (!category) {
    return (
      <>
        <AnnouncementBar />
        <Header />
        <main className="flex-grow w-full max-w-[1440px] mx-auto px-6 lg:px-16 pt-20 pb-20 text-center">
          <h1 className="text-display-md text-primary mb-4">Category Not Found</h1>
          <p className="text-on-surface-variant mb-8">We couldn&apos;t find the category you&apos;re looking for.</p>
          <Link href="/" className="bg-primary text-surface px-6 py-3 rounded-full font-label-lg hover:bg-tertiary transition-colors">
            Return Home
          </Link>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <AnnouncementBar />
      <Header />
      <main className="flex-grow w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-16 pt-4 sm:pt-6 pb-16 sm:pb-20">
        <nav aria-label="Breadcrumb" className="py-2 mb-6">
          <ol className="flex items-center space-x-2 text-label-sm font-label-sm uppercase tracking-wider text-on-surface-variant">
            <li><Link href="/" className="hover:text-primary transition-colors">Home</Link></li>
            <li><span className="text-outline">/</span></li>
            <li><a href="#" className="hover:text-primary transition-colors">Jewellery</a></li>
            <li><span className="text-outline">/</span></li>
            <li aria-current="page" className="text-primary font-bold capitalize">{category.name}</li>
          </ol>
        </nav>

        <section className="mb-6 sm:mb-10 text-center md:text-left bg-surface-container-low rounded-xl p-5 sm:p-8 lg:p-12 border border-outline-variant/40 relative overflow-hidden">
          <div className="max-w-3xl relative z-10">
            <span className="font-label-sm text-label-sm uppercase tracking-[0.2em] text-secondary font-semibold mb-2 block">
              Haute Joaillerie Atelier
            </span>
            <h1 className="text-[24px] sm:text-headline-lg md:text-display-md font-headline-lg md:font-display-md text-primary font-normal leading-tight mb-3 sm:mb-4 capitalize">
              {category.name}
            </h1>
            <p className="font-body-md text-body-md text-on-surface-variant max-w-2xl leading-relaxed">
              {category.description || 'Handcrafted in 18K and 22K yellow, rose, and luminous white gold. Adorned with conflict-free natural diamonds.'}
            </p>
          </div>
          <div className="absolute -right-12 -bottom-16 opacity-5 pointer-events-none hidden md:block">
            <span className="material-symbols-outlined text-[280px]">diamond</span>
          </div>
        </section>

        {products.length === 0 ? (
          <div className="text-center py-20 bg-surface-container-lowest border border-outline-variant/40 rounded-xl">
            <h3 className="font-headline-sm text-headline-sm text-primary mb-2">No products found</h3>
            <p className="text-on-surface-variant font-body-sm text-body-sm">There are currently no items available in this category.</p>
          </div>
        ) : (
          <Suspense fallback={null}>
            <ProductCatalog
              products={products}
              categories={categories}
              filterVariant={CHIP_STYLE_OPTIONS[slug] ? 'chips' : 'default'}
              styleOptions={CHIP_STYLE_OPTIONS[slug]}
            />
          </Suspense>
        )}
      </main>
      <Footer />
    </>
  );
}

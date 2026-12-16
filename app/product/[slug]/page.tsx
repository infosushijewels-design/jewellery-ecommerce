import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import AnnouncementBar from '@/components/layout/AnnouncementBar';
import ProductActions from '@/components/product/ProductActions';
import ProductInfoAccordion from '@/components/product/ProductInfoAccordion';
import ProductGallery from '@/components/product/ProductGallery';
import { getProductBySlug } from '@/lib/supabase/queries';
import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';

// Was fully dynamic (no caching at all) — every product page view paid full Supabase
// query latency as part of TTFB. ISR lets most views serve from cache; a 60s staleness
// window is already accepted on the homepage for the same reason.
export const revalidate = 60;

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) {
    // Old links carried the internal SKU (e.g. "bangles-sku-7130-480f") — send them to the clean URL.
    const cleanSlug = slug.replace(/-sku-[0-9a-z]+(-[0-9]+)?(?=-[0-9a-f]{4}$)/, '');
    if (cleanSlug !== slug) permanentRedirect(`/product/${cleanSlug}`);
    notFound();
  }

  let categoryName: string | null = null;
  if (product.category_id) {
    const supabase = await createClient();
    const { data: categoryRow } = await supabase
      .from('categories')
      .select('name')
      .eq('id', product.category_id)
      .maybeSingle();
    categoryName = categoryRow?.name ?? null;
  }

  const galleryImages = Array.from(new Set([product.image_url, ...(product.gallery_images || [])]));

  return (
    <>
      <AnnouncementBar />
      <Header />
      <main className="flex-grow w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-16 pt-4 sm:pt-6 pb-16 sm:pb-20">
        <nav aria-label="Breadcrumb" className="py-2 mb-8 border-b border-outline-variant/30 pb-4">
          <ol className="flex items-center space-x-2 text-label-sm font-label-sm uppercase tracking-wider text-on-surface-variant">
            <li><Link href="/" className="hover:text-primary transition-colors">Home</Link></li>
            <li><span className="text-outline">/</span></li>
            <li><Link href="/collections" className="hover:text-primary transition-colors">Jewellery</Link></li>
            <li><span className="text-outline">/</span></li>
            <li aria-current="page" className="text-primary font-bold">{product.title.replace(/\s*\(SKU:[^)]*\)\s*$/i, '').trim()}</li>
          </ol>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 sm:gap-12 lg:gap-20 items-start">
          {/* Left: Image Gallery */}
          <ProductGallery images={galleryImages} alt={product.title} badge={product.badge} />

          {/* Right: Product Details & Actions */}
          <div className="flex flex-col pt-4 lg:pt-8">
            <div className="space-y-4 mb-4 empty:hidden">
              {(product.is_new_arrival || product.is_featured) && (
                <div className="flex items-center gap-2">
                  {product.is_new_arrival && (
                    <span className="bg-green-700 text-green-50 px-3 py-1 rounded-full text-label-sm font-label-sm uppercase tracking-wide">
                      New
                    </span>
                  )}
                  {product.is_featured && (
                    <span className="bg-purple-700 text-purple-50 px-3 py-1 rounded-full text-label-sm font-label-sm uppercase tracking-wide">
                      Featured
                    </span>
                  )}
                </div>
              )}
            </div>

            <ProductActions product={{
              id: product.id,
              title: product.title,
              slug: product.slug,
              imageUrl: product.image_url,
              availableSizes: product.available_sizes,
              category: categoryName,
            }} />

            <ProductInfoAccordion
              description={product.description}
              material={product.material}
              certification={product.certification}
              category={categoryName}
            />
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}

import { Suspense } from 'react';
import Link from 'next/link';
import AnnouncementBar from '@/components/layout/AnnouncementBar';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import ProductCatalog from '@/components/product/ProductCatalog';
import { createClient } from '@/lib/supabase/server';
import { getCategoryList } from '@/lib/supabase/queries';
import { STYLE_FILTERS } from '@/lib/catalogSearch';

export const metadata = {
  title: 'All Diamond Jewellery | Sushi Jewels',
  description: 'Browse every diamond piece in the Sushi Jewels collection.',
};

export const revalidate = 0;

const STYLE_OPTIONS = ['solitaire', 'bands', 'studs', 'hoops', 'drops', 'chandeliers', 'pendants', 'mangalsutra', 'traditional'].map((key) => ({
  key,
  label: STYLE_FILTERS[key].label,
}));

export default async function AllDiamondProductsPage() {
  const supabase = await createClient();
  const [{ data: products }, categories] = await Promise.all([
    supabase.from('products').select('*').order('created_at', { ascending: false }),
    getCategoryList(),
  ]);

  return (
    <>
      <AnnouncementBar />
      <Header />
      <main className="flex-grow w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-16 pt-4 sm:pt-6 pb-16 sm:pb-20">
        <nav aria-label="Breadcrumb" className="py-2 mb-4">
          <ol className="flex items-center space-x-2 text-label-sm font-label-sm uppercase tracking-wider text-on-surface-variant">
            <li><Link href="/" className="hover:text-primary transition-colors">Home</Link></li>
            <li><span className="text-outline">/</span></li>
            <li><Link href="/shop-by-diamond" className="hover:text-primary transition-colors">Shop by Diamond</Link></li>
            <li><span className="text-outline">/</span></li>
            <li aria-current="page" className="text-primary font-bold normal-case">All Products</li>
          </ol>
        </nav>
        <h1 className="font-headline-md text-headline-md text-primary mb-6 sm:mb-8">All Diamond Jewellery</h1>
        <Suspense fallback={null}>
          <ProductCatalog products={products ?? []} categories={categories} filterVariant="chips" styleOptions={STYLE_OPTIONS} />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}

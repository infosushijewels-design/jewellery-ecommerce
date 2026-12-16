import Link from 'next/link';
import SectionHeading from './SectionHeading';
import OurProductCard from './OurProductCard';
import { getHomeProducts } from '@/lib/supabase/queries';

export default async function OurProducts() {
  const products = await getHomeProducts();

  if (products.length === 0) {
    return null;
  }

  return (
    <section className="py-12 sm:py-20 bg-surface-container-low border-y border-outline-variant/30 scroll-mt-[120px] lg:scroll-mt-[150px]" id="our-products">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-16">
        <SectionHeading title="Discover our jewellery collection" className="mb-4" />
        <div className="flex justify-center mb-8 sm:mb-10">
          <Link className="font-label-lg text-label-lg text-primary hover:text-secondary flex items-center gap-1 group" href="/collections">
            View All
            <span className="material-symbols-outlined text-[16px] group-hover:translate-x-1 transition-transform">arrow_forward</span>
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
          {products.map((product) => (
            <OurProductCard
              key={product.id}
              id={product.id}
              imageSrc={product.image_url}
              title={product.title}
              material={product.material}
              slug={product.slug}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

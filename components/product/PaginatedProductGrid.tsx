"use client";

import { Suspense } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import ProductCard from '@/components/product/ProductCard';
import Pagination from '@/components/ui/Pagination';
import type { Database } from '@/lib/supabase/database.types';

type Product = Database['public']['Tables']['products']['Row'];

const PAGE_SIZE = 12;

/** Product grid that renders one page at a time; the page number lives in ?page=. */
function Grid({ products }: { products: Product[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const totalPages = Math.max(1, Math.ceil(products.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, Number(searchParams.get('page')) || 1), totalPages);
  const goToPage = (next: number) => router.push(next > 1 ? `${pathname}?page=${next}` : pathname);

  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
        {products.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((product) => (
          <ProductCard
            key={product.id}
            id={product.id}
            imageSrc={product.image_url}
            imageAlt={product.title}
            badge={product.badge || undefined}
            material={product.material}
            title={product.title}
            isNewArrival={product.is_new_arrival}
            isFeatured={product.is_featured}
            slug={product.slug}
          />
        ))}
      </div>
      <Pagination page={page} totalPages={totalPages} onChange={goToPage} />
    </>
  );
}

export default function PaginatedProductGrid({ products }: { products: Product[] }) {
  return (
    <Suspense fallback={null}>
      <Grid products={products} />
    </Suspense>
  );
}

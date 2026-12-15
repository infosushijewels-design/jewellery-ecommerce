'use client';

import { useState } from 'react';
import Link from 'next/link';
import ProductCard from '@/components/product/ProductCard';

export interface DiamondCategory {
  id: string;
  name: string;
  slug: string;
}

export interface DiamondProduct {
  id: string;
  title: string;
  slug: string;
  image_url: string | null;
  material: string | null;
  category_id: string | null;
}

/** Shop by Diamond: real solitaire products, 3 per category (tabs); "View All" lists every product. */
export default function ShopByDiamond({
  categories = [],
  products = [],
}: {
  categories?: DiamondCategory[];
  products?: DiamondProduct[];
}) {
  // Only categories that actually have solitaire products get a tab
  const tabs = categories
    .map((c) => ({ ...c, items: products.filter((p) => p.category_id === c.id && p.image_url).slice(0, 3) }))
    .filter((c) => c.items.length > 0);
  const [activeTab, setActiveTab] = useState(0);
  const active = tabs[activeTab] ?? tabs[0];

  return (
    <section id="shop-by-diamond" className="py-12 sm:py-20 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-16">
      {/* Header */}
      <div className="flex items-end justify-between gap-3 mb-5 sm:mb-8">
        <div className="min-w-0">
          <span className="font-label-sm text-label-sm text-secondary tracking-widest uppercase block mb-0.5">
            Certified Brilliance &amp; Cuts
          </span>
          <h2 className="font-headline-lg text-[24px] sm:text-headline-lg text-primary leading-tight">
            Shop by <em className="italic text-secondary">Diamond</em>
          </h2>
        </div>
        <Link
          href="/shop-by-diamond/all"
          className="font-label-sm text-[11px] sm:text-label-sm text-primary uppercase tracking-wider hover:text-secondary transition-colors flex items-center gap-1 whitespace-nowrap pb-1 flex-shrink-0"
        >
          View All
          <span className="material-symbols-outlined text-[14px] sm:text-[16px]">arrow_forward</span>
        </Link>
      </div>

      {/* Category tabs */}
      <div className="flex flex-wrap gap-2 mb-5 sm:mb-8">
        {tabs.map((tab, idx) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(idx)}
            className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-[10px] sm:text-label-sm font-semibold uppercase tracking-wide whitespace-nowrap transition-all duration-200 border ${
              active?.id === tab.id
                ? 'bg-gradient-to-r from-[#D4AF6A] to-[#B99A62] text-white border-transparent shadow-sm'
                : 'bg-transparent text-on-surface-variant border-outline-variant/60 hover:border-secondary hover:text-primary'
            }`}
          >
            {tab.name}
          </button>
        ))}
      </div>

      {/* 3 solitaire products of the selected category */}
      {active ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-5">
          {active.items.map((p) => (
            <ProductCard
              key={p.id}
              id={p.id}
              slug={p.slug}
              title={p.title}
              material={p.material}
              imageSrc={p.image_url!}
              imageAlt={p.title}
            />
          ))}
        </div>
      ) : (
        <p className="text-on-surface-variant">No products available yet.</p>
      )}
    </section>
  );
}

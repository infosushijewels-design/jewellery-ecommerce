"use client";

import ProductCard, { formatProductName } from '@/components/product/ProductCard';

interface OurProductCardProps {
  id: string;
  imageSrc: string;
  title: string;
  material: string | null;
  slug: string;
}

/** Homepage "Our Products", For Her and For Him card — the same shared product card used everywhere. */
export default function OurProductCard({ id, imageSrc, title, material, slug }: OurProductCardProps) {
  return (
    <ProductCard
      id={id}
      imageSrc={imageSrc}
      imageAlt={formatProductName(title)}
      material={material}
      title={title}
      slug={slug}
    />
  );
}

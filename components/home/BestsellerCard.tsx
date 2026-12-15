"use client";

import ProductCard from '@/components/product/ProductCard';

interface BestsellerCardProps {
  id: string;
  imageSrc: string;
  imageAlt: string;
  title: string;
  certification?: string;
  slug: string;
}

/** Homepage "Most Loved Creations" card — the same shared product card used everywhere. */
export default function BestsellerCard({ id, imageSrc, imageAlt, title, slug }: BestsellerCardProps) {
  return <ProductCard id={id} imageSrc={imageSrc} imageAlt={imageAlt} title={title} slug={slug} />;
}

"use client";

import { useState } from 'react';
import Spinner from '@/components/ui/Spinner';
import Link from 'next/link';

import { useWishlist } from '@/lib/context/WishlistContext';
import { useToast } from '@/lib/context/ToastContext';
import { useStoreSettings } from '@/lib/hooks/useStoreSettings';
import { buildWhatsAppLink } from '@/lib/whatsapp';
import SizeGuideModal from '@/components/product/SizeGuideModal';
import TryItOnModal from '@/components/product/TryItOnModal';
import { formatProductName } from '@/components/product/ProductCard';

interface ProductActionsProps {
  product: {
    id: string;
    title: string;
    slug: string;
    imageUrl: string;
    availableSizes?: string[];
    category?: string | null;
  };
}

const METAL_COLORS: Record<string, string> = {
  "18K Yellow Gold": "#E4B94F",
  "18K Rose Gold": "#E0A38F",
  "18K White Gold": "#D5D8DC",
  "Platinum": "#A9AEB5",
};

const DEFAULT_SIZES =["8", "10", "12", "14", "16", "18", "20", "22"];

export default function ProductActions({ product }: ProductActionsProps) {
  const sizes = product.availableSizes && product.availableSizes.length > 0 ? product.availableSizes : DEFAULT_SIZES;

  const [selectedMetal, setSelectedMetal] = useState("18K Yellow Gold");
  const [selectedSize, setSelectedSize] = useState(sizes[0]);
  const [isSizeGuideOpen, setIsSizeGuideOpen] = useState(false);
  const [isTryItOnOpen, setIsTryItOnOpen] = useState(false);

  const { wishlistIds, toggleWishlist: toggleWishlistBase, pendingIds } = useWishlist();
  const isLikePending = pendingIds.has(product.id);
  const { showToast } = useToast();
  const { contact } = useStoreSettings();

  const isSaved = wishlistIds.has(product.id);

  const metals = ["18K Yellow Gold", "18K Rose Gold", "18K White Gold", "Platinum"];

  const toggleWishlist = async (productId: string) => {
    const result = await toggleWishlistBase(productId);
    if (result === 'added') {
      showToast('🌸 Saved to your Wishlist!', 'success');
    } else if (result === 'removed') {
      showToast('Removed from Wishlist.', 'info');
    }
  };

  const isRings = /^rings?$/i.test((product.category ?? '').trim());
  const showSizes = isRings || Boolean(product.availableSizes && product.availableSizes.length > 0);

  const enquiryMessage = [
    `Hi! I'd like to enquire about "${product.title}"`,
    `— Metal: ${selectedMetal}${showSizes ? `, Size: ${selectedSize}` : ""}.`,
    // Names repeat across pieces, so the page link tells the team which one is meant
    `${process.env.NEXT_PUBLIC_SITE_URL || 'https://www.sushijewels.in'}/product/${product.slug}`,
  ]
    .filter(Boolean)
    .join(' ');
  const whatsappHref = buildWhatsAppLink(contact.whatsapp, enquiryMessage);

  const handleShare = async () => {
    const url = typeof window !== 'undefined' ? window.location.href : '';
    try {
      if (navigator.share) {
        await navigator.share({ title: product.title, url });
      } else {
        await navigator.clipboard.writeText(url);
        showToast('Link copied to clipboard.', 'success');
      }
    } catch {
      /* user dismissed the share sheet */
    }
  };

  return (
    <div className="space-y-6">
      {/* Title + share / wishlist */}
      <div className="flex items-start justify-between gap-4">
        <h1 className="text-[26px] sm:text-headline-lg md:text-display-md text-primary font-normal leading-tight">
          {formatProductName(product.title)}
        </h1>
        <div className="flex items-center gap-1 flex-shrink-0 pt-1.5">
          <button
            type="button"
            onClick={handleShare}
            aria-label="Share this product"
            className="w-10 h-10 rounded-full flex items-center justify-center text-on-surface-variant hover:text-primary hover:bg-surface-container-low transition-colors"
          >
            <span className="material-symbols-outlined text-[22px]">ios_share</span>
          </button>
          <button
            type="button"
            onClick={() => toggleWishlist(product.id)}
            aria-label="Save to Wishlist"
            disabled={isLikePending}
            aria-busy={isLikePending || undefined}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${isSaved ? 'text-[#C98A7D]' : 'text-on-surface-variant hover:text-[#C98A7D] hover:bg-surface-container-low'}`}
          >
            {isLikePending ? <Spinner size={20} /> : <span className={`material-symbols-outlined text-[22px] ${isSaved ? 'font-variation-fill-1' : ''}`}>favorite</span>}
          </button>
        </div>
      </div>

      {/* Primary CTAs */}
      <div className="grid grid-cols-2 gap-3">
        <Link
          href="/book-appointment"
          className="border border-primary text-primary bg-surface px-3 py-3.5 rounded font-label-md text-label-md uppercase tracking-wider hover:bg-surface-container-low transition-colors flex items-center justify-center text-center"
        >
          Book Appointment
        </Link>
        {whatsappHref ? (
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-primary text-surface px-3 py-3.5 rounded font-label-md text-label-md uppercase tracking-wider hover:bg-tertiary transition-colors flex items-center justify-center text-center"
          >
            Request Price
          </a>
        ) : (
          <Link
            href="/contact"
            className="bg-primary text-surface px-3 py-3.5 rounded font-label-md text-label-md uppercase tracking-wider hover:bg-tertiary transition-colors flex items-center justify-center text-center"
          >
            Request Price
          </Link>
        )}
      </div>

      {/* Virtual Try-On */}
      <button
        type="button"
        onClick={() => setIsTryItOnOpen(true)}
        className="w-full border border-secondary/60 text-primary hover:bg-secondary-container/20 py-3 rounded-full font-label-md text-label-md uppercase tracking-wider transition-colors flex items-center justify-center gap-2"
      >
        <span className="material-symbols-outlined text-[18px] text-secondary">auto_awesome</span>
        Try It On (AI)
      </button>

      {/* Metal Selection */}
      <div className="space-y-2.5">
        <span className="font-label-md text-label-md text-primary block">Metal Choice</span>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Metal choice">
          {metals.map(metal => {
            const selected = selectedMetal === metal;
            return (
              <button
                key={metal}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setSelectedMetal(metal)}
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-[13px] font-label-md transition-colors ${
                  selected
                    ? 'border-primary text-primary bg-surface-container-low'
                    : 'border-outline-variant/70 text-on-surface-variant hover:border-primary/60'
                }`}
              >
                {selected && (
                  <span aria-hidden="true" className="w-2 h-2 rounded-full" style={{ background: METAL_COLORS[metal] ?? '#B89B72' }} />
                )}
                {metal}
              </button>
            );
          })}
        </div>
      </div>

      {/* Size Selection (rings, or when the product defines sizes) */}
      {showSizes && (
        <div className="space-y-2.5">
          <div className="flex justify-between items-center">
            <span className="font-label-md text-label-md text-primary">Ring Size (Indian)</span>
            <button
              type="button"
              onClick={() => setIsSizeGuideOpen(true)}
              className="text-secondary font-label-sm text-label-sm hover:underline flex items-center gap-0.5"
            >
              <span className="material-symbols-outlined text-[14px]">straighten</span>
              Find Your Ring Size
            </button>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
            {sizes.map(size => (
              <button
                key={size}
                type="button"
                onClick={() => setSelectedSize(size)}
                className={`py-2 border rounded font-label-md text-label-md transition-colors ${selectedSize === size ? 'border-primary bg-surface-container-low font-bold text-primary' : 'border-outline-variant hover:border-primary text-on-surface-variant'}`}
              >
                {size}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Trust strip */}
      <div className="grid grid-cols-3 gap-3 border-t border-outline-variant/50 pt-5 text-center">
        {[
          { icon: 'schedule', label: '15-20 Days Atelier Crafting' },
          { icon: 'verified', label: 'Certified Gold & Diamonds' },
          { icon: 'local_shipping', label: 'Insured Pan-India Shipping' },
        ].map((item) => (
          <div key={item.label} className="flex flex-col items-center gap-1.5">
            <span className="material-symbols-outlined text-[22px] text-secondary font-light">{item.icon}</span>
            <span className="font-label-sm text-label-sm text-on-surface-variant leading-snug">{item.label}</span>
          </div>
        ))}
      </div>

      <SizeGuideModal isOpen={isSizeGuideOpen} onClose={() => setIsSizeGuideOpen(false)} />
      <TryItOnModal
        isOpen={isTryItOnOpen}
        onClose={() => setIsTryItOnOpen(false)}
        productTitle={product.title}
        productImageUrl={product.imageUrl}
        category={product.category}
      />
    </div>
  );
}

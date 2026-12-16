"use client";

import React, { useEffect, useState } from 'react';

export type MetalKey = '18k-yellow' | '18k-rose' | '18k-white' | '22k-gold' | 'platinum';
export type GemstoneKey = 'solitaire' | 'gemstone' | 'plain-gold';

export const METAL_OPTIONS: { key: MetalKey; label: string }[] = [
  { key: '18k-yellow', label: '18K Yellow Gold' },
  { key: '18k-rose', label: '18K Rose Gold' },
  { key: '18k-white', label: '18K White Gold' },
  { key: '22k-gold', label: '22K Gold' },
  { key: 'platinum', label: 'Platinum' },
];

export const GEMSTONE_OPTIONS: { key: GemstoneKey; label: string }[] = [
  { key: 'solitaire', label: 'Solitaire Diamonds' },
  { key: 'gemstone', label: 'Gemstones' },
  { key: 'plain-gold', label: 'Plain Gold' },
];

interface FilterSidebarProps {
  selectedMetals: MetalKey[];
  onMetalToggle: (key: MetalKey) => void;
  metalCounts: Record<MetalKey, number>;
  selectedGemstones: GemstoneKey[];
  onGemstoneToggle: (key: GemstoneKey) => void;
  gemstoneCounts: Record<GemstoneKey, number>;
  resultCount: number;
  activeFilterCount: number;
  onClearAll: () => void;
  /** 'chips' = pill-style filter groups (used on the Rings page); default keeps checkbox lists */
  variant?: 'default' | 'chips';
  /** Style chips (chips variant only) — single-select, backed by the ?style= param */
  styleOptions?: { key: string; label: string }[];
  selectedStyle?: string | null;
  onStyleToggle?: (key: string) => void;
}

function ChipGroup({
  title,
  options,
  isSelected,
  onToggle,
  counts,
}: {
  title: string;
  options: { key: string; label: string }[];
  isSelected: (key: string) => boolean;
  onToggle: (key: string) => void;
  counts?: Record<string, number>;
}) {
  return (
    <div className="space-y-3">
      <span className="font-label-md text-label-md text-on-surface-variant block">{title}</span>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const selected = isSelected(option.key);
          const empty = counts !== undefined && (counts[option.key] ?? 0) === 0 && !selected;
          return (
            <button
              key={option.key}
              type="button"
              onClick={() => onToggle(option.key)}
              aria-pressed={selected}
              className={`px-4 py-2 rounded-full border text-body-sm font-body-sm transition-colors ${
                selected
                  ? 'bg-primary text-surface border-primary'
                  : 'bg-surface border-outline-variant/70 text-primary hover:border-primary'
              } ${empty ? 'opacity-40' : ''}`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function FilterSidebar({
  selectedMetals,
  onMetalToggle,
  metalCounts,
  selectedGemstones,
  onGemstoneToggle,
  gemstoneCounts,
  resultCount,
  activeFilterCount,
  onClearAll,
  variant = 'default',
  styleOptions,
  selectedStyle,
  onStyleToggle,
}: FilterSidebarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const chips = variant === 'chips';

  // While the mobile sheet is open: freeze the page behind it and close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setIsOpen(false);
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = original;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen]);

  const sidebarContent = (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-outline-variant/40">
        <span className="font-headline-sm text-headline-sm text-primary">Filters</span>
        {activeFilterCount > 0 ? (
          <button
            onClick={onClearAll}
            className="font-label-sm text-label-sm text-secondary hover:text-primary uppercase tracking-wide transition-colors"
          >
            Clear All ({activeFilterCount})
          </button>
        ) : (
          <span className="font-label-sm text-label-sm text-on-surface-variant uppercase">No Filters</span>
        )}
      </div>

      <div className="bg-surface-container-low rounded-lg px-3 py-2.5 text-center">
        <span className="font-label-md text-label-md text-primary font-semibold">
          Showing {resultCount} {resultCount === 1 ? 'piece' : 'pieces'}
        </span>
      </div>

      {chips && (
        <>
          <ChipGroup
            title="Metal type"
            options={METAL_OPTIONS}
            isSelected={(key) => selectedMetals.includes(key as MetalKey)}
            onToggle={(key) => onMetalToggle(key as MetalKey)}
            counts={metalCounts}
          />
          <ChipGroup
            title="Diamond & Gemstone"
            options={GEMSTONE_OPTIONS}
            isSelected={(key) => selectedGemstones.includes(key as GemstoneKey)}
            onToggle={(key) => onGemstoneToggle(key as GemstoneKey)}
            counts={gemstoneCounts}
          />
          {styleOptions && styleOptions.length > 0 && onStyleToggle && (
            <ChipGroup
              title="Style"
              options={styleOptions}
              isSelected={(key) => selectedStyle === key}
              onToggle={onStyleToggle}
            />
          )}
        </>
      )}

      {!chips && (
      <>
      <div className="pt-2 space-y-3">
        <span className="font-label-lg text-label-lg text-primary block">Metal &amp; Purity</span>
        <div className="space-y-2">
          {METAL_OPTIONS.map((option) => (
            <label key={option.key} className="flex items-center justify-between cursor-pointer group">
              <div className="flex items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={selectedMetals.includes(option.key)}
                  onChange={() => onMetalToggle(option.key)}
                  className="rounded border-outline-variant text-primary focus:ring-0 accent-primary"
                />
                <span
                  className={`font-body-sm text-body-sm transition-colors ${
                    selectedMetals.includes(option.key) ? 'text-primary font-medium' : 'text-on-surface-variant group-hover:text-primary'
                  }`}
                >
                  {option.label}
                </span>
              </div>
              <span className="font-label-sm text-label-sm text-on-surface-variant">{metalCounts[option.key] ?? 0}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="pt-4 border-t border-outline-variant/30 space-y-3">
        <span className="font-label-lg text-label-lg text-primary block">Diamond &amp; Gemstone</span>
        <div className="space-y-2">
          {GEMSTONE_OPTIONS.map((option) => (
            <label key={option.key} className="flex items-center justify-between cursor-pointer group">
              <div className="flex items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={selectedGemstones.includes(option.key)}
                  onChange={() => onGemstoneToggle(option.key)}
                  className="rounded border-outline-variant text-primary focus:ring-0 accent-primary"
                />
                <span
                  className={`font-body-sm text-body-sm transition-colors ${
                    selectedGemstones.includes(option.key) ? 'text-primary font-medium' : 'text-on-surface-variant group-hover:text-primary'
                  }`}
                >
                  {option.label}
                </span>
              </div>
              <span className="font-label-sm text-label-sm text-on-surface-variant">{gemstoneCounts[option.key] ?? 0}</span>
            </label>
          ))}
        </div>
      </div>
      </>
      )}

      <div className="pt-4 border-t border-outline-variant/40">
        <div className="bg-surface-container-low p-4 rounded-xl border border-secondary/40 text-center space-y-2">
          <span className="material-symbols-outlined text-secondary text-2xl">qr_code_2</span>
          <h4 className="font-headline-sm text-headline-sm text-primary text-base">Unsure of Your Fit?</h4>
          <p className="font-body-sm text-body-sm text-on-surface-variant leading-normal">
            Book a 1-on-1 virtual consultation with our Master Gemologists.
          </p>
          <a href="/book-appointment" className="inline-block pt-1 font-label-sm text-label-sm font-semibold uppercase text-secondary tracking-wider hover:text-primary">
            Schedule Video Call →
          </a>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile: Filter toggle button */}
      <div className="lg:hidden mb-4">
        <button
          onClick={() => setIsOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          className="flex items-center gap-2 px-4 py-2.5 border border-outline-variant/60 rounded-full bg-surface font-label-md text-label-md text-primary hover:border-secondary transition-colors w-full sm:w-auto justify-center sm:justify-start"
        >
          <span className="material-symbols-outlined text-[18px] text-secondary">tune</span>
          Filters
          {activeFilterCount > 0 && (
            <span className="ml-1 bg-secondary text-surface text-[10px] h-5 w-5 rounded-full flex items-center justify-center font-semibold">
              {activeFilterCount}
            </span>
          )}
          <span className="material-symbols-outlined text-[18px] ml-auto sm:ml-2 text-on-surface-variant">
            keyboard_arrow_up
          </span>
        </button>

        {/* Mobile bottom sheet */}
        {isOpen && (
          <div className="fixed inset-0 z-[300] flex items-end" role="dialog" aria-modal="true" aria-label="Filters">
            <style>{`
              @keyframes filter-sheet-up { from { transform: translateY(100%); } to { transform: translateY(0); } }
              @keyframes filter-fade-in { from { opacity: 0; } to { opacity: 1; } }
              @media (prefers-reduced-motion: reduce) { .filter-anim { animation: none !important; } }
            `}</style>
            <div
              className="filter-anim absolute inset-0 bg-primary/50"
              style={{ animation: 'filter-fade-in 0.2s ease-out' }}
              onClick={() => setIsOpen(false)}
            />
            <div
              className="filter-anim relative w-full max-h-[85dvh] flex flex-col bg-surface-container-lowest rounded-t-2xl shadow-2xl"
              style={{ animation: 'filter-sheet-up 0.28s ease-out' }}
            >
              <div className="relative flex items-center justify-center py-3 flex-shrink-0">
                <span aria-hidden="true" className="w-10 h-1 rounded-full bg-outline-variant" />
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Close filters"
                  className="absolute right-3 top-1.5 w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container-low"
                >
                  <span className="material-symbols-outlined text-[20px]">close</span>
                </button>
              </div>
              <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-5 pt-1">{sidebarContent}</div>
              <div className="flex-shrink-0 border-t border-outline-variant/40 px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="w-full bg-primary text-surface py-3.5 rounded-full font-label-lg text-label-lg uppercase tracking-wider"
                >
                  Show {resultCount} {resultCount === 1 ? 'piece' : 'pieces'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Desktop: Sticky sidebar */}
      <aside className="hidden lg:block lg:col-span-3 lg:sticky lg:top-28 space-y-6 bg-surface-container-lowest p-6 rounded-xl border border-outline-variant/50 max-h-[870px] overflow-y-auto no-scrollbar">
        {sidebarContent}
      </aside>
    </>
  );
}

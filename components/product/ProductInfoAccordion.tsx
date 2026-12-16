"use client";

import { useState } from 'react';

interface ProductInfoAccordionProps {
  description?: string | null;
  material?: string | null;
  certification?: string | null;
  category?: string | null;
}

const CARE_TIPS = [
  { icon: 'water_drop', text: 'Keep away from water' },
  { icon: 'air', text: 'Avoid perfumes and sprays' },
  { icon: 'cleaning_services', text: 'Clean with a dry, soft cloth' },
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-outline-variant/70">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full flex items-center justify-between py-4 text-left font-label-lg text-label-lg text-primary"
      >
        {title}
        <span className="material-symbols-outlined text-[22px]">{open ? 'remove' : 'add'}</span>
      </button>
      <div className={`grid transition-all duration-300 ease-out ${open ? 'grid-rows-[1fr] opacity-100 pb-5' : 'grid-rows-[0fr] opacity-0'}`}>
        <div className="overflow-hidden">{children}</div>
      </div>
    </div>
  );
}

/** Collapsible "Product Details, Material & Care" and "Manufacturer Details" sections. */
export default function ProductInfoAccordion({ description, material, certification, category }: ProductInfoAccordionProps) {
  return (
    <div className="mt-6 border-t border-outline-variant/70">
      <Section title="Product Details, Material & Care">
        <div className="space-y-4 font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
          {description && <p>{description}</p>}
          <div>
            <p className="font-semibold text-primary">Material &amp; Care</p>
            {category && <p>Category : {category}</p>}
            {material && <p>Material : {material}</p>}
            {certification && <p>Certification : {certification}</p>}
            <p className="mt-2">
              <span className="font-semibold text-primary">Care Label :</span> Avoid contact with water and chemicals such as
              perfume sprays. Store in an airtight box and wipe with a soft cotton cloth after use.
            </p>
          </div>
          <div className="rounded-xl bg-[#FBF1EC] p-4">
            <p className="font-label-md text-label-md text-[#B5573C] mb-3">Care Instructions</p>
            <ul className="space-y-2.5">
              {CARE_TIPS.map((tip) => (
                <li key={tip.text} className="flex items-center gap-3 text-primary">
                  <span className="material-symbols-outlined text-[18px] text-[#B5573C]">{tip.icon}</span>
                  {tip.text}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Section>

      <Section title="Manufacturer Details">
        <div className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed space-y-1">
          <p>
            <span className="font-semibold text-primary">Manufactured &amp; marketed by:</span> Sushi Jewels
          </p>
          <p>Flagship Boutique: Kota, Rajasthan, India</p>
          <p>Country of origin: India</p>
        </div>
      </Section>
    </div>
  );
}

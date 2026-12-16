import type { ReactNode } from 'react';

/** The one heading style for homepage sections: gold emblem with rules, spaced uppercase serif title, short underline. */
export default function SectionHeading({
  title,
  subtitle,
  className = 'mb-8 sm:mb-12',
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`text-center max-w-4xl mx-auto ${className}`}>
      <div className="flex items-center justify-center gap-4 mb-2.5" aria-hidden="true">
        <span className="h-px w-12 sm:w-20 bg-gradient-to-r from-transparent to-[#B89758]/70" />
        <svg className="w-5 h-5 text-[#B89758]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="6" y="6" width="12" height="12" transform="rotate(45 12 12)" />
          <circle cx="12" cy="12" r="2.5" fill="currentColor" stroke="none" />
        </svg>
        <span className="h-px w-12 sm:w-20 bg-gradient-to-l from-transparent to-[#B89758]/70" />
      </div>
      <h2 className="font-headline-lg text-primary text-xl sm:text-3xl lg:text-4xl uppercase tracking-[0.12em] sm:tracking-[0.2em] font-medium leading-snug">
        {title}
      </h2>
      <div className="w-10 h-0.5 bg-[#B89758]/40 mx-auto mt-3" />
      {subtitle && <p className="font-body-md text-body-md text-on-surface-variant mt-3">{subtitle}</p>}
    </div>
  );
}

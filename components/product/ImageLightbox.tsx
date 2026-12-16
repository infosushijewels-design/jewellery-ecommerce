"use client";

import { useCallback, useEffect, useRef, useState, PointerEvent } from 'react';
import { createPortal } from 'react-dom';

interface ImageLightboxProps {
  images: string[];
  index: number;
  alt: string;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}

const MIN_SCALE = 1;
const MAX_SCALE = 5;
const STEP = 0.5;

/**
 * Full-screen image viewer. Zoom with the +/- buttons, mouse wheel, pinch or
 * double-click/tap; drag to move around while zoomed.
 */
export default function ImageLightbox({ images, index, alt, onIndexChange, onClose }: ImageLightboxProps) {
  const [view, setView] = useState({ scale: 1, x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());

  // Keeps the image from being dragged entirely off screen
  const clamp = useCallback((scale: number, x: number, y: number) => {
    const s = Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));
    const img = imgRef.current;
    const maxX = img ? Math.max(0, (img.offsetWidth * s - window.innerWidth) / 2) : 0;
    const maxY = img ? Math.max(0, (img.offsetHeight * s - window.innerHeight) / 2) : 0;
    return { scale: s, x: Math.max(-maxX, Math.min(maxX, x)), y: Math.max(-maxY, Math.min(maxY, y)) };
  }, []);

  const zoomBy = useCallback((delta: number) => setView((v) => clamp(v.scale + delta, v.x, v.y)), [clamp]);

  const show = useCallback(
    (next: number) => {
      setView({ scale: 1, x: 0, y: 0 });
      onIndexChange((next + images.length) % images.length);
    },
    [images.length, onIndexChange]
  );

  useEffect(() => {
    const original = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = original;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight' && images.length > 1) show(index + 1);
      else if (e.key === 'ArrowLeft' && images.length > 1) show(index - 1);
      else if (e.key === '+' || e.key === '=') zoomBy(STEP);
      else if (e.key === '-') zoomBy(-STEP);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [images.length, index, onClose, show, zoomBy]);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    setIsDragging(true);
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const next = { x: e.clientX, y: e.clientY };
    const other = [...pointers.current.entries()].find(([id]) => id !== e.pointerId)?.[1];
    pointers.current.set(e.pointerId, next);

    if (other) {
      // Pinch: scale by how much the distance between the two fingers changed
      const before = Math.hypot(prev.x - other.x, prev.y - other.y);
      const after = Math.hypot(next.x - other.x, next.y - other.y);
      if (before > 0) setView((v) => clamp(v.scale * (after / before), v.x, v.y));
    } else {
      setView((v) => clamp(v.scale, v.x + next.x - prev.x, v.y + next.y - prev.y));
    }
  };

  const onPointerEnd = (e: PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size === 0) setIsDragging(false);
  };

  const buttonClass =
    'w-11 h-11 rounded-full bg-white/10 hover:bg-white/25 text-white flex items-center justify-center transition-colors disabled:opacity-30';

  // Portal to <body>: the gallery is sticky, which would otherwise trap this under the header
  return createPortal(
    <div className="fixed inset-0 z-[300] bg-black/95" role="dialog" aria-modal="true" aria-label={`${alt} image viewer`}>
      <div
        className={`absolute inset-0 overflow-hidden flex items-center justify-center select-none ${
          view.scale > 1 ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-zoom-in'
        }`}
        style={{ touchAction: 'none' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onWheel={(e) => zoomBy(e.deltaY < 0 ? STEP / 2 : -STEP / 2)}
        onDoubleClick={() => setView((v) => (v.scale > 1 ? { scale: 1, x: 0, y: 0 } : clamp(2.5, 0, 0)))}
      >
        <img
          ref={imgRef}
          src={images[index]}
          alt={alt}
          draggable={false}
          className={`max-w-full max-h-full object-contain pointer-events-none ${isDragging ? '' : 'transition-transform duration-200'}`}
          style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }}
        />
      </div>

      <button type="button" onClick={onClose} aria-label="Close" className={`${buttonClass} absolute top-4 right-4`}>
        <span className="material-symbols-outlined">close</span>
      </button>

      {images.length > 1 && (
        <>
          <button type="button" onClick={() => show(index - 1)} aria-label="Previous image" className={`${buttonClass} absolute left-3 top-1/2 -translate-y-1/2`}>
            <span className="material-symbols-outlined">chevron_left</span>
          </button>
          <button type="button" onClick={() => show(index + 1)} aria-label="Next image" className={`${buttonClass} absolute right-3 top-1/2 -translate-y-1/2`}>
            <span className="material-symbols-outlined">chevron_right</span>
          </button>
        </>
      )}

      <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex items-center gap-2 rounded-full bg-black/60 p-1.5">
        <button type="button" onClick={() => zoomBy(-STEP)} disabled={view.scale <= MIN_SCALE} aria-label="Zoom out" className={buttonClass}>
          <span className="material-symbols-outlined">remove</span>
        </button>
        <button type="button" onClick={() => setView({ scale: 1, x: 0, y: 0 })} aria-label="Reset zoom" className="min-w-14 text-white text-sm tabular-nums">
          {Math.round(view.scale * 100)}%
        </button>
        <button type="button" onClick={() => zoomBy(STEP)} disabled={view.scale >= MAX_SCALE} aria-label="Zoom in" className={buttonClass}>
          <span className="material-symbols-outlined">add</span>
        </button>
      </div>
    </div>,
    document.body
  );
}

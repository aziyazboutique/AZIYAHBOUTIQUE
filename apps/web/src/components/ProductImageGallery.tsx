'use client';

import { ZoomIn } from 'lucide-react';
import { useState } from 'react';
import { ProductImageDto } from '@aziyah/shared';

export function ProductImageGallery({
  images,
  productName,
}: {
  images: ProductImageDto[];
  productName: string;
}) {
  const [activeImage, setActiveImage] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [origin, setOrigin] = useState({ x: 50, y: 50 });

  const active = images[activeImage] ?? images[0];

  return (
    <div className="space-y-4">
      <div
        className="relative aspect-[3/4] bg-white border border-borderWarm rounded-[4px] overflow-hidden cursor-zoom-in"
        onClick={() => setZoomed((z) => !z)}
        onMouseMove={(e) => {
          if (!zoomed) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - rect.left) / rect.width) * 100;
          const y = ((e.clientY - rect.top) / rect.height) * 100;
          setOrigin({ x, y });
        }}
        onMouseLeave={() => setZoomed(false)}
      >
        {active?.url ? (
          <img
            src={active.url}
            alt={active.altText || `${productName} editorial image`}
            className="w-full h-full object-cover transition-transform duration-300"
            style={{
              transform: zoomed ? 'scale(1.65)' : 'scale(1)',
              transformOrigin: `${origin.x}% ${origin.y}%`,
            }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-xs uppercase tracking-widest text-muted">
            Boutique Moments
          </div>
        )}

        <span className="absolute bottom-3 right-3 bg-white/90 border border-borderWarm px-2.5 py-1.5 rounded-[3px] text-[11px] text-charcoal inline-flex items-center gap-1.5">
          <ZoomIn className="w-3.5 h-3.5 text-champagne" />
          {zoomed ? 'Click to reset' : 'Click to zoom'}
        </span>
      </div>

      {images.length > 1 && (
        <div className="flex gap-3 overflow-x-auto">
          {images.map((im, idx) => (
            <button
              key={im.id}
              type="button"
              onClick={() => setActiveImage(idx)}
              className={`w-20 h-24 rounded-[3px] border overflow-hidden transition-opacity ${
                activeImage === idx
                  ? 'border-charcoal opacity-100'
                  : 'border-borderWarm opacity-65 hover:opacity-100'
              }`}
            >
              <img
                src={im.url}
                alt={im.altText || `${productName} thumbnail ${idx + 1}`}
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

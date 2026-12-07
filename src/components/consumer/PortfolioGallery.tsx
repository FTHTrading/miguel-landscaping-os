'use client';

import React, { useState } from 'react';
import { Expand, MapPin, X } from 'lucide-react';

interface GalleryItem {
  src: string;
  area: string;
  title: string;
  caption: string;
}

const GALLERY_ITEMS: GalleryItem[] = [
  {
    src: '/images/hero-st-cloud.jpg',
    area: 'St. Cloud, FL',
    title: 'Curved Bed Architecture & Royal Palms',
    caption: 'Precision St. Augustine Floratam borders, seasonal color beds, and manicured palms.',
  },
  {
    src: '/images/waterfront-estate.jpg',
    area: 'East Lake Toho / Kissimmee',
    title: 'Lakefront Estate Turf & Shoreline Detailing',
    caption: 'Lakeside fertilizer-compliant turf striping and trimmed coastal palm canopies.',
  },
  {
    src: '/images/twilight-palms.jpg',
    area: 'Lake Nona, FL',
    title: 'Twilight Architectural Lighting & Curb Appeal',
    caption: 'Sharp driveway edging, low-voltage bed accent lighting, and tropical foliage.',
  },
  {
    src: '/images/lake-nona-palms.jpg',
    area: 'Winter Park & Hunters Creek',
    title: 'Cypress Mulch Beds & Multi-Palm Estates',
    caption: 'Deep trench edging, dark cypress mulch, and HOA-grade hedge sculpting.',
  },
];

export function PortfolioGallery() {
  const [lightbox, setLightbox] = useState<GalleryItem | null>(null);

  return (
    <section className="max-w-7xl mx-auto px-4 py-12">
      <div className="max-w-2xl mb-8">
        <p className="text-xs font-bold tracking-widest uppercase text-[var(--accent-gold)] mb-2">
          CENTRAL FLORIDA CRAFT PORTFOLIO
        </p>
        <h2 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)] mb-3">
          Signatures Across St. Cloud, Lake Nona & Orlando
        </h2>
        <p className="text-[var(--text-secondary)] text-base">
          Tap any property showcase to inspect turf lines, palm canopy shaping, and bed detailing.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {GALLERY_ITEMS.map((item) => (
          <button
            key={item.src}
            type="button"
            onClick={() => setLightbox(item)}
            className="group relative rounded-3xl overflow-hidden glass-card text-left cursor-pointer focus:outline-none"
          >
            <div className="relative aspect-[16/10] w-full overflow-hidden">
              <img
                src={item.src}
                alt={item.title}
                className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/15 to-transparent" />
              <div className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/20 backdrop-blur-md text-white flex items-center justify-center opacity-85 group-hover:opacity-100">
                <Expand className="w-4 h-4" />
              </div>
              <div className="absolute bottom-4 left-4 right-4 text-white">
                <div className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-amber-300 mb-1">
                  <MapPin className="w-3 h-3" />
                  <span>{item.area}</span>
                </div>
                <h3 className="font-display text-xl font-bold">{item.title}</h3>
                <p className="text-xs text-slate-200 mt-1">{item.caption}</p>
              </div>
            </div>
          </button>
        ))}
      </div>

      {lightbox && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          <div
            className="max-w-4xl w-full glass-elevated rounded-3xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative">
              <img
                src={lightbox.src}
                alt={lightbox.title}
                className="w-full max-h-[70vh] object-cover"
              />
              <button
                type="button"
                onClick={() => setLightbox(null)}
                aria-label="Close preview"
                className="absolute top-4 right-4 w-10 h-10 rounded-full bg-black/60 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              <div className="text-xs font-bold uppercase text-[var(--accent-gold)]">
                {lightbox.area}
              </div>
              <h3 className="font-display text-2xl font-bold text-[var(--text-primary)] mt-1">
                {lightbox.title}
              </h3>
              <p className="text-sm text-[var(--text-secondary)] mt-1">{lightbox.caption}</p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

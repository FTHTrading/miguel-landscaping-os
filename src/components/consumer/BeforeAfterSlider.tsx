'use client';

import React, { useState } from 'react';
import { MoveHorizontal } from 'lucide-react';
import { useApp } from '@/components/providers/AppProviders';

export function BeforeAfterSlider() {
  const { t } = useApp();
  const [splitPct, setSplitPct] = useState(54);

  return (
    <section className="max-w-7xl mx-auto px-4 py-14">
      <div className="max-w-2xl mb-8">
        <p className="text-xs font-bold tracking-widest uppercase text-[var(--accent-gold)] mb-2">
          {t.slider.eyebrow}
        </p>
        <h2 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)] mb-3">
          {t.slider.title}
        </h2>
        <p className="text-[var(--text-secondary)] text-base leading-relaxed">
          {t.slider.subtitle}
        </p>
      </div>

      <div className="glass-card rounded-3xl p-3 sm:p-4">
        <div className="relative w-full aspect-[16/10] rounded-2xl overflow-hidden select-none">
          {/* After layer (full width underneath) */}
          <img
            src="/images/after-lawn.jpg"
            alt={t.slider.afterLabel}
            className="absolute inset-0 w-full h-full object-cover"
          />
          {/* Before layer (clipped) */}
          <div
            className="absolute inset-0 overflow-hidden"
            style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
          >
            <img
              src="/images/before-lawn.jpg"
              alt={t.slider.beforeLabel}
              className="w-full h-full object-cover"
            />
          </div>

          {/* Labels */}
          <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-slate-900/80 text-white text-xs font-semibold">
            {t.slider.beforeLabel}
          </span>
          <span className="absolute top-4 right-4 px-3 py-1 rounded-full bg-[#1B5E20]/90 text-white text-xs font-semibold">
            {t.slider.afterLabel}
          </span>

          {/* Vertical Divider Line + Handle */}
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-white shadow-lg pointer-events-none"
            style={{ left: `${splitPct}%` }}
          >
            <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white text-slate-900 shadow-xl flex items-center justify-center border-2 border-[#1B5E20]">
              <MoveHorizontal className="w-5 h-5" />
            </div>
          </div>

          <input
            type="range"
            min={5}
            max={95}
            value={splitPct}
            onChange={(e) => setSplitPct(Number(e.target.value))}
            aria-label={t.slider.dragHint}
            className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
          />
        </div>
        <div className="pt-3 px-2 flex items-center justify-between text-xs text-[var(--text-muted)]">
          <span>{t.slider.dragHint}</span>
          <span className="font-semibold text-[var(--text-primary)]">{splitPct}% / {100 - splitPct}%</span>
        </div>
      </div>
    </section>
  );
}

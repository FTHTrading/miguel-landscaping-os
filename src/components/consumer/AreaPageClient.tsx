'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, MapPin, ShieldCheck } from 'lucide-react';
import { useApp } from '@/components/providers/AppProviders';
import type { NeighborhoodDefinition } from '@/lib/neighborhoods';
import { SERVICE_CATALOG } from '@/lib/neighborhoods';
import { formatUsdCompact } from '@/lib/money';
import { InstantQuoteForm } from './InstantQuoteForm';

export function AreaPageClient({ area }: { area: NeighborhoodDefinition }) {
  const { lang, t } = useApp();

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 space-y-12">
      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--accent-emerald)] mb-4"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t.nav.home}</span>
        </Link>

        <div className="glass-card rounded-3xl p-8 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)] text-xs font-bold">
              <MapPin className="w-3.5 h-3.5" />
              <span>
                {area.name}, FL · {area.county} ({area.zipCodes.join(', ')})
              </span>
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-bold text-[var(--text-primary)] leading-tight">
              {area.tagline[lang]}
            </h1>
            <p className="text-base text-[var(--text-secondary)] leading-relaxed">
              {area.description[lang]}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="p-3.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-glass)]">
                <div className="text-[11px] uppercase font-bold text-[var(--text-muted)]">
                  Primary Turf Focus
                </div>
                <div className="text-sm font-semibold text-[var(--text-primary)] mt-0.5">
                  {area.turfFocus}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-glass)]">
                <div className="text-[11px] uppercase font-bold text-[var(--text-muted)]">
                  Palm & Canopy Focus
                </div>
                <div className="text-sm font-semibold text-[var(--text-primary)] mt-0.5">
                  {area.palmFocus}
                </div>
              </div>
            </div>
            <div className="flex items-start gap-2 text-xs text-[var(--text-secondary)] pt-1">
              <ShieldCheck className="w-4 h-4 text-[var(--accent-emerald)] shrink-0 mt-0.5" />
              <span>{area.hoaNote[lang]}</span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <img
              src="/images/lake-nona-palms.jpg"
              alt={`${area.name} landscaping showcase`}
              className="w-full h-72 object-cover rounded-2xl border border-[var(--border-glass)]"
            />
          </div>
        </div>
      </div>

      {/* Local Services & Pricing */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {SERVICE_CATALOG.map((svc) => (
          <div key={svc.id} className="glass-card rounded-2xl p-5 space-y-2">
            <div className="text-xs font-bold text-[var(--accent-gold)]">
              {formatUsdCompact(svc.basePriceCents)}–{formatUsdCompact(svc.maxPriceCents)}
            </div>
            <h2 className="font-display font-bold text-lg text-[var(--text-primary)]">
              {svc.name[lang]}
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">{svc.summary[lang]}</p>
            <div className="pt-2 flex items-center gap-1.5 text-xs text-[var(--accent-emerald)] font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{area.name} Weekly Routes</span>
            </div>
          </div>
        ))}
      </div>

      {/* Neighborhood Quote & FAQs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7">
          <InstantQuoteForm defaultArea={area.slug} />
        </div>
        <div className="lg:col-span-5 space-y-4">
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            {area.name} Landscaping FAQ
          </h2>
          {area.faqs.map((faq, idx) => (
            <div key={idx} className="glass-card rounded-2xl p-5">
              <h3 className="font-display font-bold text-base text-[var(--text-primary)] mb-1.5">
                {faq.q[lang]}
              </h3>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{faq.a[lang]}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

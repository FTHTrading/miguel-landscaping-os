'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  Check,
  MapPin,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { useApp } from '@/components/providers/AppProviders';
import { NEIGHBORHOODS, SERVICE_CATALOG } from '@/lib/neighborhoods';
import { formatUsdCompact } from '@/lib/money';
import { BeforeAfterSlider } from './BeforeAfterSlider';
import { InstantQuoteForm } from './InstantQuoteForm';
import { PortfolioGallery } from './PortfolioGallery';

export function HomeShowcase() {
  const { lang, t } = useApp();

  const homeFaqs = NEIGHBORHOODS.slice(0, 3).flatMap((n) =>
    n.faqs.map((f) => ({
      area: n.name,
      q: f.q[lang],
      a: f.a[lang],
    })),
  );

  return (
    <div>
      {/* Full-Bleed St. Cloud & Orlando Heritage Hero */}
      <section className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 pt-8 pb-16 lg:pt-12 lg:pb-20">
          <div className="glass-card rounded-[2rem] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-6 p-8 sm:p-12 flex flex-col justify-center space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)] text-xs font-bold tracking-wider uppercase w-fit">
                <Award className="w-3.5 h-3.5" />
                <span>{t.hero.eyebrow}</span>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.25rem] font-bold tracking-tight leading-[1.08] text-[var(--text-primary)]">
                {t.hero.headline}
              </h1>

              <p className="text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed">
                {t.hero.subheadline}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href="#instant-quote"
                  className="px-6 py-3.5 rounded-xl font-display font-bold text-sm sm:text-base btn-emerald inline-flex items-center gap-2 shadow-md"
                >
                  <span>{t.hero.primaryCta}</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <Link
                  href="/portal"
                  className="px-6 py-3.5 rounded-xl font-display font-semibold text-sm sm:text-base glass-elevated text-[var(--text-primary)] hover:border-[var(--accent-emerald)] inline-flex items-center gap-2 transition"
                >
                  <Smartphone className="w-4 h-4 text-[var(--accent-gold)]" />
                  <span>{t.hero.secondaryCta}</span>
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-[var(--border-glass)]">
                <div>
                  <div className="font-display font-bold text-xl sm:text-2xl text-[var(--text-primary)]">
                    {t.hero.statYearsVal}
                  </div>
                  <div className="text-xs text-[var(--text-muted)]">{t.hero.statYearsLabel}</div>
                </div>
                <div>
                  <div className="font-display font-bold text-xl sm:text-2xl text-[var(--text-primary)]">
                    {t.hero.statCountiesVal}
                  </div>
                  <div className="text-xs text-[var(--text-muted)]">{t.hero.statCountiesLabel}</div>
                </div>
                <div>
                  <div className="font-display font-bold text-xl sm:text-2xl text-[var(--accent-emerald)]">
                    {t.hero.statProofVal}
                  </div>
                  <div className="text-xs text-[var(--text-muted)]">{t.hero.statProofLabel}</div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 relative min-h-[340px] lg:min-h-[540px]">
              <img
                src="/images/hero-st-cloud.jpg"
                alt="St. Cloud lakefront St. Augustine lawn and royal palms"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute bottom-4 left-4 right-4 glass-card rounded-2xl p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="w-5 h-5 text-[var(--accent-emerald)] shrink-0" />
                  <div className="text-xs">
                    <div className="font-bold text-[var(--text-primary)]">
                      {t.portal.verifiedBadge}
                    </div>
                    <div className="text-[var(--text-muted)]">
                      East Lake Toho · St. Cloud · Lake Nona
                    </div>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] text-xs font-bold shrink-0">
                  EN / ES / PT
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Before & After Lawn Slider */}
      <BeforeAfterSlider />

      {/* Central Florida Editorial Photo Portfolio */}
      <PortfolioGallery />

      {/* Transparent Services + 30-Second Quote */}
      <section className="max-w-7xl mx-auto px-4 py-12">
        <div className="max-w-2xl mb-8">
          <p className="text-xs font-bold tracking-widest uppercase text-[var(--accent-gold)] mb-2">
            {t.services.eyebrow}
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)] mb-3">
            {t.services.title}
          </h2>
          <p className="text-[var(--text-secondary)]">{t.services.subtitle}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-14">
          {SERVICE_CATALOG.map((svc) => (
            <div key={svc.id} className="glass-card rounded-2xl p-6 flex flex-col justify-between">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-gold)] mb-2">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    {t.services.fromLabel}: {formatUsdCompact(svc.basePriceCents)}–
                    {formatUsdCompact(svc.maxPriceCents)}
                  </span>
                </div>
                <h3 className="font-display text-xl font-bold text-[var(--text-primary)] mb-2">
                  {svc.name[lang]}
                </h3>
                <p className="text-sm text-[var(--text-secondary)] mb-4 leading-relaxed">
                  {svc.summary[lang]}
                </p>
              </div>
              <ul className="space-y-2 pt-4 border-t border-[var(--border-glass)]">
                {svc.deliverables[lang].map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2 text-xs text-[var(--text-secondary)]"
                  >
                    <Check className="w-3.5 h-3.5 text-[var(--accent-emerald)] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7">
            <InstantQuoteForm />
          </div>
          <div className="lg:col-span-5 glass-card rounded-3xl overflow-hidden">
            <img
              src="/images/lake-nona-palms.jpg"
              alt="Lake Nona Roebelenii palms and travertine patio"
              className="w-full h-64 object-cover"
            />
            <div className="p-6 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--accent-emerald)]">
                Tap-and-Go Neighborhood Service
              </div>
              <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
                NFC Gate Tags, Yard Signs & Photo Proof
              </h3>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                Every crew truck, zero-turn mower, and yard sign connects seamlessly with one tap—no
                app passwords to remember, and instant before/after photos delivered to your
                Client Portal.
              </p>
              <div className="pt-2 flex flex-wrap gap-2">
                <Link
                  href="/tap/yard/prop_demo_01"
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)] hover:opacity-90"
                >
                  Preview Yard Sign Tap
                </Link>
                <Link
                  href="/crew"
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] hover:opacity-90"
                >
                  Preview Crew Field View
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7 Central Florida Neighborhood Pages */}
      <section className="max-w-7xl mx-auto px-4 py-12">
        <div className="max-w-2xl mb-8">
          <p className="text-xs font-bold tracking-widest uppercase text-[var(--accent-gold)] mb-2">
            {t.areas.eyebrow}
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)] mb-3">
            {t.areas.title}
          </h2>
          <p className="text-[var(--text-secondary)]">{t.areas.subtitle}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {NEIGHBORHOODS.map((area) => (
            <Link
              key={area.slug}
              href={`/areas/${area.slug}`}
              className="glass-card rounded-2xl p-6 hover:border-[var(--accent-emerald)] transition group flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-emerald)]">
                    <MapPin className="w-3.5 h-3.5" />
                    {area.county}
                  </span>
                  <span className="text-[11px] font-mono text-[var(--text-muted)]">
                    {area.zipCodes.slice(0, 2).join(' · ')}
                  </span>
                </div>
                <h3 className="font-display text-xl font-bold text-[var(--text-primary)] mb-2 group-hover:text-[var(--accent-emerald)] transition">
                  {area.name}, FL
                </h3>
                <p className="text-sm text-[var(--text-secondary)] line-clamp-3 mb-4">
                  {area.description[lang]}
                </p>
              </div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-gold)]">
                <span>{t.areas.exploreBtn}</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* AEO FAQ Section */}
      <section className="max-w-4xl mx-auto px-4 py-12">
        <div className="text-center mb-8">
          <p className="text-xs font-bold tracking-widest uppercase text-[var(--accent-gold)] mb-2">
            {t.faq.eyebrow}
          </p>
          <h2 className="font-display text-3xl font-bold text-[var(--text-primary)]">
            {t.faq.title}
          </h2>
        </div>
        <div className="space-y-4">
          {homeFaqs.map((item, idx) => (
            <div key={idx} className="glass-card rounded-2xl p-5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent-emerald)] mb-1">
                {item.area}, FL
              </div>
              <h3 className="font-display font-bold text-base text-[var(--text-primary)] mb-1.5">
                {item.q}
              </h3>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{item.a}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

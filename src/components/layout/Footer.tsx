'use client';

import React from 'react';
import Link from 'next/link';
import { Leaf, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { useApp } from '@/components/providers/AppProviders';
import { NEIGHBORHOODS } from '@/lib/neighborhoods';

export function Footer() {
  const { t } = useApp();

  return (
    <footer className="mt-20 border-t border-[var(--border-glass)] bg-[var(--surface-glass)]">
      <div className="max-w-7xl mx-auto px-4 py-12 grid grid-cols-1 md:grid-cols-4 gap-8 text-sm">
        <div className="space-y-3 md:col-span-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg btn-emerald flex items-center justify-center">
              <Leaf className="w-4 h-4" />
            </div>
            <span className="font-display font-bold text-lg text-[var(--text-primary)]">
              {t.brand.name}
            </span>
          </div>
          <p className="text-[var(--text-secondary)] max-w-md leading-relaxed">
            {t.brand.heritageBadge} — {t.brand.subtitle}.
          </p>
          <div className="flex flex-wrap gap-4 text-xs text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[var(--accent-emerald)]" />
              {t.brand.serviceArea}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
              {t.brand.phoneDisplay}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[var(--accent-emerald)]" />
              {t.portal.verifiedBadge}
            </span>
          </div>
        </div>

        <div>
          <h3 className="font-display font-semibold text-[var(--text-primary)] mb-3">
            Central Florida Areas
          </h3>
          <ul className="space-y-1.5 text-[var(--text-secondary)]">
            {NEIGHBORHOODS.map((n) => (
              <li key={n.slug}>
                <Link
                  href={`/areas/${n.slug}`}
                  className="hover:text-[var(--accent-emerald)] transition"
                >
                  {n.name}, FL
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="font-display font-semibold text-[var(--text-primary)] mb-3">
            Portals & Discovery
          </h3>
          <ul className="space-y-1.5 text-[var(--text-secondary)]">
            <li>
              <Link href="/portal" className="hover:text-[var(--accent-emerald)]">
                {t.nav.portal}
              </Link>
            </li>
            <li>
              <Link href="/crew" className="hover:text-[var(--accent-emerald)]">
                {t.nav.crew}
              </Link>
            </li>
            <li>
              <Link href="/downloads" className="hover:text-[var(--accent-emerald)]">
                Fillable PDF Kit (/downloads)
              </Link>
            </li>
            <li>
              <Link href="/admin" className="hover:text-[var(--accent-emerald)]">
                {t.nav.admin}
              </Link>
            </li>
            <li>
              <Link href="/llms.txt" className="hover:text-[var(--accent-emerald)]">
                AI Assistant Index (llms.txt)
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}

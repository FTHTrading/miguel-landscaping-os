'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Sparkles, ArrowRight } from 'lucide-react';
import { useApp } from '@/components/providers/AppProviders';

interface PromoData {
  title_en: string;
  title_es: string;
  title_pt: string;
  cta_en: string;
  cta_es: string;
  cta_pt: string;
  is_active: number;
}

export function PromoBanner() {
  const { lang } = useApp();
  const [promo, setPromo] = useState<PromoData | null>(null);

  useEffect(() => {
    fetch('/api/promo')
      .then((r) => r.json())
      .then((d) => {
        if (d.promo) setPromo(d.promo);
      })
      .catch(() => {});
  }, []);

  if (!promo || !promo.is_active) return null;

  const title =
    lang === 'es' ? promo.title_es : lang === 'pt' ? promo.title_pt : promo.title_en;
  const cta = lang === 'es' ? promo.cta_es : lang === 'pt' ? promo.cta_pt : promo.cta_en;

  return (
    <div
      className="w-full py-2 px-4 text-xs sm:text-sm font-medium text-white flex flex-wrap items-center justify-center gap-3"
      style={{ background: 'linear-gradient(90deg, #1B5E20 0%, #246D29 55%, #E8731C 100%)' }}
    >
      <span className="inline-flex items-center gap-1.5">
        <Sparkles className="w-3.5 h-3.5 shrink-0" />
        <span>{title}</span>
      </span>
      <Link
        href="/#instant-quote"
        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/20 hover:bg-white/30 text-white font-semibold transition"
      >
        <span>{cta}</span>
        <ArrowRight className="w-3 h-3" />
      </Link>
    </div>
  );
}

import { NextResponse } from 'next/server';
import { NEIGHBORHOODS, SERVICE_CATALOG } from '@/lib/neighborhoods';
import { formatUsdCompact } from '@/lib/money';
import { getActivePromo } from '@/lib/repository';

export const runtime = 'nodejs';

export async function GET() {
  const promo = await getActivePromo();
  return NextResponse.json({
    business: {
      name: "Miguel's Landscaping Company",
      foundedYear: 2006,
      region: 'St. Cloud & Greater Orlando, Florida',
      counties: ['Osceola County', 'Orange County'],
      languages: ['en', 'es', 'pt'],
      phone: '+1-407-555-0194',
    },
    activePromo: promo
      ? {
          active: Boolean(promo.is_active),
          discountBps: promo.discount_bps,
          titles: { en: promo.title_en, es: promo.title_es, pt: promo.title_pt },
        }
      : null,
    services: SERVICE_CATALOG.map((s) => ({
      id: s.id,
      name: s.name,
      summary: s.summary,
      basePriceCents: s.basePriceCents,
      maxPriceCents: s.maxPriceCents,
      priceRangeDisplay: `${formatUsdCompact(s.basePriceCents)}-${formatUsdCompact(s.maxPriceCents)}`,
      durationMinutes: s.durationMinutes,
    })),
    neighborhoods: NEIGHBORHOODS.map((n) => ({
      slug: n.slug,
      name: n.name,
      county: n.county,
      zipCodes: n.zipCodes,
      turfFocus: n.turfFocus,
      palmFocus: n.palmFocus,
    })),
  });
}

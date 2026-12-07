import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getActivePromo, updatePromo } from '@/lib/repository';

export const runtime = 'nodejs';

const PromoUpdateSchema = z.object({
  title_en: z.string().min(3).max(160),
  title_es: z.string().min(3).max(160),
  title_pt: z.string().min(3).max(160),
  cta_en: z.string().min(2).max(40),
  cta_es: z.string().min(2).max(40),
  cta_pt: z.string().min(2).max(40),
  discount_bps: z.number().int().min(0).max(5000),
  is_active: z.number().int().min(0).max(1),
});

export async function GET() {
  const promo = await getActivePromo();
  return NextResponse.json({ promo });
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = PromoUpdateSchema.parse(body);
    const updated = await updatePromo(parsed);
    return NextResponse.json({ ok: true, promo: updated });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Invalid promo update' },
      { status: 400 },
    );
  }
}

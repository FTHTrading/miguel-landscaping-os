import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getBrandSettings, updateBrandSettings } from '@/lib/repository';

export const runtime = 'nodejs';

const BrandUpdateSchema = z.object({
  company_name: z.string().min(2).max(100),
  heritage_badge: z.string().min(2).max(120),
  primary_city: z.string().min(2).max(100),
  service_area: z.string().min(2).max(120),
  phone_display: z.string().min(5).max(40),
  default_language: z.enum(['en', 'es', 'pt']).default('en'),
  accent_preset: z.enum(['emerald', 'coastal', 'copper']).default('emerald'),
});

export async function GET() {
  const brand = await getBrandSettings();
  return NextResponse.json({ brand });
}

export async function PUT(req: NextRequest) {
  try {
    const parsed = BrandUpdateSchema.parse(await req.json());
    const brand = await updateBrandSettings(parsed);
    return NextResponse.json({ ok: true, brand });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Unable to save brand settings' },
      { status: 400 },
    );
  }
}

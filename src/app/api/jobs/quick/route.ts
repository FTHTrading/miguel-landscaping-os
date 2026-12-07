import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createQuickClientAndJob } from '@/lib/repository';

export const runtime = 'nodejs';

const QuickJobSchema = z.object({
  clientName: z.string().min(2).max(100),
  phone: z.string().min(7).max(30),
  email: z.string().optional().default(''),
  preferredLanguage: z.enum(['en', 'es', 'pt']).default('en'),
  address: z.string().min(4).max(180),
  neighborhoodSlug: z.string().min(2).max(60).default('st-cloud'),
  serviceType: z.string().min(2).max(60).default('weekly_lawn_care'),
  title: z.string().min(2).max(140),
  scheduledDate: z.string().min(8).max(20),
  scheduledWindow: z.string().default('09:00 - 11:30'),
  priceCents: z.number().int().min(1000).max(5000000),
  crewId: z.string().nullable().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const parsed = QuickJobSchema.parse(await req.json());
    const result = await createQuickClientAndJob({
      ...parsed,
      priceCents: BigInt(parsed.priceCents),
    });
    return NextResponse.json({ ok: true, ...result }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Quick job creation failed' },
      { status: 400 },
    );
  }
}

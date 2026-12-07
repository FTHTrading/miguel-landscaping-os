import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createLeadAndStageSms } from '@/lib/repository';
import { formatUsdCompact, toBigIntCents } from '@/lib/money';

export const runtime = 'nodejs';

const AgentQuoteSchema = z.object({
  name: z.string().min(2).max(100),
  phone: z.string().min(7).max(30),
  email: z.string().optional().default(''),
  address: z.string().min(4).max(180),
  neighborhoodSlug: z.string().default('st-cloud'),
  serviceType: z
    .enum(['weekly_lawn_care', 'palm_hurricane_trim', 'sod_mulch_refresh', 'full_estate_landscape'])
    .default('weekly_lawn_care'),
  lotSizeTier: z.enum(['compact', 'standard', 'estate', 'acreage']).default('standard'),
  preferredLanguage: z.enum(['en', 'es', 'pt']).default('en'),
});

export async function POST(req: NextRequest) {
  try {
    const parsed = AgentQuoteSchema.parse(await req.json());
    const result = await createLeadAndStageSms({
      ...parsed,
      source: 'ai_assistant_booking',
    });
    return NextResponse.json(
      {
        ok: true,
        leadId: result.id,
        estimatedMinCents: result.estimatedMinCents,
        estimatedMaxCents: result.estimatedMaxCents,
        estimatedDisplay: `${formatUsdCompact(toBigIntCents(result.estimatedMinCents))}–${formatUsdCompact(toBigIntCents(result.estimatedMaxCents))}`,
        dispatchConfirmationCode: result.approvalCode,
      },
      { status: 201 },
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Agent quote failed' },
      { status: 400 },
    );
  }
}

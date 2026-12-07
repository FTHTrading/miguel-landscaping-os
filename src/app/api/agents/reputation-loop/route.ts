import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { stageReputationAndNeighborOffers } from '@/lib/agents';

export const runtime = 'nodejs';

const Schema = z.object({
  jobId: z.string().min(2),
});

export async function POST(req: NextRequest) {
  try {
    const parsed = Schema.parse(await req.json());
    const codes = await stageReputationAndNeighborOffers(parsed.jobId);
    return NextResponse.json({ ok: true, stagedCodes: codes });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Reputation agent failed' },
      { status: 400 },
    );
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { decideOutboundApproval } from '@/lib/agents';

export const runtime = 'nodejs';

const DecideSchema = z.object({
  decision: z.enum(['approve', 'reject']),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const parsed = DecideSchema.parse(await req.json());
    const result = await decideOutboundApproval(id, parsed.decision);
    return NextResponse.json(result, { status: result.ok ? 200 : 404 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Decision failed' },
      { status: 400 },
    );
  }
}

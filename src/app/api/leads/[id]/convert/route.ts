import { NextRequest, NextResponse } from 'next/server';
import { convertLeadToJobAndClient } from '@/lib/repository';

export const runtime = 'nodejs';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    let crewId: string | null = null;
    let scheduledDate: string | undefined;
    try {
      const body = (await req.json()) as { crewId?: string; scheduledDate?: string };
      crewId = body.crewId || null;
      scheduledDate = body.scheduledDate;
    } catch {
      // Optional body
    }
    const result = await convertLeadToJobAndClient(id, crewId, scheduledDate);
    return NextResponse.json({ ok: true, ...result }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Unable to convert lead' },
      { status: 400 },
    );
  }
}

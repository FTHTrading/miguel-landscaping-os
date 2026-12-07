import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { createInvoiceForJob } from '@/lib/repository';
import { appendProvenanceRecord } from '@/lib/provenance';
import { stageReputationAndNeighborOffers } from '@/lib/agents';

export const runtime = 'nodejs';

const PatchJobSchema = z.object({
  status: z.enum(['scheduled', 'en_route', 'in_progress', 'completed', 'weather_rescheduled']),
  notes: z.string().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const parsed = PatchJobSchema.parse(await req.json());
    const db = await getDb();

    const rows = await db.query<{ id: string }>('SELECT id FROM jobs WHERE id = ?', [id]);
    if (rows.length === 0) {
      return NextResponse.json({ ok: false, error: 'Job not found' }, { status: 404 });
    }

    const completedAt = parsed.status === 'completed' ? new Date().toISOString() : null;
    await db.execute(
      `UPDATE jobs
       SET status = ?, completed_at = COALESCE(?, completed_at), notes = COALESCE(?, notes)
       WHERE id = ?`,
      [parsed.status, completedAt, parsed.notes ?? null, id],
    );

    await appendProvenanceRecord('job_status_updated', 'job', id, {
      status: parsed.status,
    });

    let invoiceId: string | null = null;
    let stagedApprovals: string[] = [];

    if (parsed.status === 'completed') {
      invoiceId = await createInvoiceForJob(id);
      stagedApprovals = await stageReputationAndNeighborOffers(id);
    }

    return NextResponse.json({
      ok: true,
      status: parsed.status,
      invoiceId,
      stagedApprovals,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Unable to update job' },
      { status: 400 },
    );
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createJob, listJobs } from '@/lib/repository';

export const runtime = 'nodejs';

const CreateJobSchema = z.object({
  propertyId: z.string().min(2),
  clientId: z.string().min(2),
  crewId: z.string().nullable().optional(),
  serviceType: z.string().min(2),
  title: z.string().min(2).max(140),
  scheduledDate: z.string().min(8).max(20),
  scheduledWindow: z.string().default('09:00 - 11:30'),
  priceCents: z.number().int().min(1000).max(5000000),
  notes: z.string().optional().default(''),
});

export async function GET() {
  const jobs = await listJobs();
  return NextResponse.json({ jobs });
}

export async function POST(req: NextRequest) {
  try {
    const parsed = CreateJobSchema.parse(await req.json());
    const result = await createJob({
      ...parsed,
      priceCents: BigInt(parsed.priceCents),
    });
    return NextResponse.json({ ok: true, ...result }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Unable to create job' },
      { status: 400 },
    );
  }
}

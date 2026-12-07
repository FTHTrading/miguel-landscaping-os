import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { stageSocialPostsForJob } from '@/lib/agents';

export const runtime = 'nodejs';

const Schema = z.object({
  jobId: z.string().min(2),
  photoUrl: z.string().default('/images/after-lawn.jpg'),
});

export async function POST(req: NextRequest) {
  try {
    const parsed = Schema.parse(await req.json());
    const codes = await stageSocialPostsForJob(parsed.jobId, parsed.photoUrl);
    return NextResponse.json({ ok: true, stagedCodes: codes });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Social agent failed' },
      { status: 400 },
    );
  }
}

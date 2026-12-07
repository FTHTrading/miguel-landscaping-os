import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { clearSampleScenario, loadSampleScenario } from '@/lib/repository';

export const runtime = 'nodejs';

const SandboxSchema = z.object({
  action: z.enum(['load', 'clear']),
});

export async function POST(req: NextRequest) {
  try {
    const parsed = SandboxSchema.parse(await req.json());
    if (parsed.action === 'load') {
      await loadSampleScenario();
      return NextResponse.json({ ok: true, message: 'Sample St. Cloud & Lake Nona scenario loaded.' });
    }
    await clearSampleScenario();
    return NextResponse.json({ ok: true, message: 'Sample scenario cleared cleanly.' });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Sandbox action failed' },
      { status: 400 },
    );
  }
}

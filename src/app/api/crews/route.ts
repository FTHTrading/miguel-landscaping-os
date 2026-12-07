import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createCrew, listCrews } from '@/lib/repository';

export const runtime = 'nodejs';

const CreateCrewSchema = z.object({
  name: z.string().min(2).max(80),
  leadName: z.string().min(2).max(80),
  phone: z.string().min(7).max(30),
  preferredLanguage: z.enum(['en', 'es', 'pt']).default('es'),
  truckLabel: z.string().min(2).max(80),
});

export async function GET() {
  const crews = await listCrews();
  return NextResponse.json({ crews });
}

export async function POST(req: NextRequest) {
  try {
    const parsed = CreateCrewSchema.parse(await req.json());
    const result = await createCrew(parsed);
    return NextResponse.json({ ok: true, ...result }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Unable to create crew' },
      { status: 400 },
    );
  }
}

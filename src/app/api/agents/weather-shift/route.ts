import { NextRequest, NextResponse } from 'next/server';
import { runWeatherRouteShifter } from '@/lib/agents';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  let force = false;
  try {
    const body = (await req.json()) as { force?: boolean };
    force = Boolean(body?.force);
  } catch {
    force = false;
  }
  const result = await runWeatherRouteShifter(force);
  return NextResponse.json({ ok: true, ...result });
}

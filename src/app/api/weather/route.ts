import { NextRequest, NextResponse } from 'next/server';
import { getLiveCentralFloridaWeather } from '@/lib/weather';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const force = req.nextUrl.searchParams.get('refresh') === '1';
  const weather = await getLiveCentralFloridaWeather(force);
  return NextResponse.json(weather);
}

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { testVaultConnection } from '@/lib/vault';

export const runtime = 'nodejs';

const TestSchema = z.object({
  providerKey: z.enum(['telnyx', 'stripe', 'google', 'social_meta', 'weather_ai']),
});

export async function POST(req: NextRequest) {
  try {
    const parsed = TestSchema.parse(await req.json());
    const result = await testVaultConnection(parsed.providerKey);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { ok: false, status: 'error', message: err instanceof Error ? err.message : 'Test failed' },
      { status: 400 },
    );
  }
}

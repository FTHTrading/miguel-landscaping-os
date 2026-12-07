import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { listVaultConnections, updateVaultConnection } from '@/lib/vault';

export const runtime = 'nodejs';

const SaveVaultSchema = z.object({
  providerKey: z.enum(['telnyx', 'stripe', 'google', 'social_meta', 'weather_ai']),
  payload: z.record(z.string()),
});

export async function GET() {
  const connections = await listVaultConnections();
  return NextResponse.json({ connections });
}

export async function PUT(req: NextRequest) {
  try {
    const parsed = SaveVaultSchema.parse(await req.json());
    const connections = await updateVaultConnection(parsed.providerKey, parsed.payload);
    return NextResponse.json({ ok: true, connections });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Unable to save vault connection' },
      { status: 400 },
    );
  }
}

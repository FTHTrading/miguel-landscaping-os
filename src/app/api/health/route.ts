import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { verifyProvenanceChain } from '@/lib/provenance';

export const runtime = 'nodejs';

export async function GET() {
  try {
    const db = await getDb();
    const chain = await verifyProvenanceChain();
    return NextResponse.json({
      ok: true,
      databaseKind: db.kind,
      serviceRecordChain: {
        valid: chain.valid,
        totalRecords: chain.totalRecords,
        latestSequence: chain.latestSequence,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Health check failed' },
      { status: 500 },
    );
  }
}

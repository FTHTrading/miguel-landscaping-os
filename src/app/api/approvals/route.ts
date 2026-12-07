import { NextResponse } from 'next/server';
import { listApprovals } from '@/lib/repository';

export const runtime = 'nodejs';

export async function GET() {
  const approvals = await listApprovals();
  return NextResponse.json({ approvals });
}

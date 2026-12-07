import { NextResponse } from 'next/server';
import { listInvoices } from '@/lib/repository';

export const runtime = 'nodejs';

export async function GET() {
  const invoices = await listInvoices();
  return NextResponse.json({ invoices });
}

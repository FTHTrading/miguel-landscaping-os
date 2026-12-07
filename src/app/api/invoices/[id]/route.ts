import { NextRequest, NextResponse } from 'next/server';
import { getBrandSettings, getInvoiceById } from '@/lib/repository';

export const runtime = 'nodejs';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const [invoice, brand] = await Promise.all([getInvoiceById(id), getBrandSettings()]);
  if (!invoice) {
    return NextResponse.json({ ok: false, error: 'Invoice not found' }, { status: 404 });
  }
  return NextResponse.json({ ok: true, invoice, brand });
}

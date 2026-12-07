import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb, newId } from '@/lib/db';
import { calculateInvoiceTotals, toBigIntCents } from '@/lib/money';
import { appendProvenanceRecord } from '@/lib/provenance';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const db = await getDb();
  const query = (req.nextUrl.searchParams.get('q') || '').trim().toLowerCase();

  const clients = await db.query<{
    id: string;
    name: string;
    email: string;
    phone: string;
    preferred_language: string;
    referral_code: string;
  }>('SELECT id, name, email, phone, preferred_language, referral_code FROM clients ORDER BY created_at ASC');

  if (clients.length === 0) {
    return NextResponse.json({ client: null, properties: [], jobs: [], invoices: [] });
  }

  const matched =
    clients.find(
      (c) =>
        c.id.toLowerCase() === query ||
        c.email.toLowerCase() === query ||
        c.phone.toLowerCase().includes(query) ||
        c.referral_code.toLowerCase() === query ||
        c.name.toLowerCase().includes(query),
    ) || (!query ? clients[0] : null);

  if (!matched) {
    return NextResponse.json({ client: null, properties: [], jobs: [], invoices: [] });
  }

  const [props, jobs, invs] = await Promise.all([
    db.query('SELECT * FROM properties WHERE client_id = ?', [matched.id]),
    db.query(
      `SELECT j.*, cr.name AS crew_name, p.address, p.city, p.neighborhood_slug
       FROM jobs j
       JOIN properties p ON p.id = j.property_id
       LEFT JOIN crews cr ON cr.id = j.crew_id
       WHERE j.client_id = ?
       ORDER BY j.scheduled_date DESC, j.created_at DESC`,
      [matched.id],
    ),
    db.query(
      `SELECT i.*, j.title AS job_title
       FROM invoices i
       JOIN jobs j ON j.id = i.job_id
       WHERE i.client_id = ?
       ORDER BY i.created_at DESC`,
      [matched.id],
    ),
  ]);

  return NextResponse.json({
    client: matched,
    properties: props,
    jobs: jobs.map((j) => ({
      ...j,
      price_cents: String((j as Record<string, unknown>).price_cents),
    })),
    invoices: invs.map((i) => ({
      ...i,
      subtotal_cents: String((i as Record<string, unknown>).subtotal_cents),
      discount_cents: String((i as Record<string, unknown>).discount_cents),
      tax_cents: String((i as Record<string, unknown>).tax_cents),
      tip_cents: String((i as Record<string, unknown>).tip_cents),
      total_cents: String((i as Record<string, unknown>).total_cents),
    })),
  });
}

const PortalActionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('update_tip'),
    invoiceId: z.string().min(2),
    tipCents: z.number().int().min(0).max(50000),
  }),
  z.object({
    action: z.literal('request_addon'),
    clientId: z.string().min(2),
    propertyId: z.string().min(2),
    serviceType: z.string().min(2),
    title: z.string().min(2).max(120),
    priceCents: z.number().int().min(1000).max(500000),
  }),
]);

export async function POST(req: NextRequest) {
  try {
    const db = await getDb();
    const parsed = PortalActionSchema.parse(await req.json());

    if (parsed.action === 'update_tip') {
      const rows = await db.query<{
        id: string;
        subtotal_cents: string | number;
        discount_cents: string | number;
        tax_cents: string | number;
      }>('SELECT id, subtotal_cents, discount_cents, tax_cents FROM invoices WHERE id = ?', [
        parsed.invoiceId,
      ]);
      if (rows.length === 0) {
        return NextResponse.json({ ok: false, error: 'Invoice not found' }, { status: 404 });
      }
      const inv = rows[0];
      const totals = calculateInvoiceTotals(
        toBigIntCents(inv.subtotal_cents),
        toBigIntCents(inv.discount_cents),
        0n,
        BigInt(parsed.tipCents),
      );
      await db.execute(
        'UPDATE invoices SET tip_cents = ?, total_cents = ? WHERE id = ?',
        [totals.tipCents.toString(), totals.totalCents.toString(), inv.id],
      );
      return NextResponse.json({ ok: true, totalCents: totals.totalCents.toString() });
    }

    const jobId = newId('job');
    const now = new Date().toISOString();
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    await db.execute(
      `INSERT INTO jobs (id, property_id, client_id, service_type, title, scheduled_date, scheduled_window, status, price_cents, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, '09:00 - 12:00', 'scheduled', ?, 'Requested via Client Portal 1-tap add-on', ?)`,
      [
        jobId,
        parsed.propertyId,
        parsed.clientId,
        parsed.serviceType,
        parsed.title,
        tomorrow,
        BigInt(parsed.priceCents).toString(),
        now,
      ],
    );

    await appendProvenanceRecord('portal_addon_requested', 'job', jobId, {
      title: parsed.title,
      priceCents: parsed.priceCents,
    });

    return NextResponse.json({ ok: true, jobId }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Portal request failed' },
      { status: 400 },
    );
  }
}

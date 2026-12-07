import { NextRequest, NextResponse } from 'next/server';
import { getDb, readVaultSecret } from '@/lib/db';
import { formatUsd, toBigIntCents } from '@/lib/money';

export const runtime = 'nodejs';

/**
 * Direct non-custodial Stripe Checkout rail.
 * Never simulates payment or holds pooled balances.
 */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const db = await getDb();
    const rows = await db.query<{
      id: string;
      invoice_number: string;
      total_cents: string | number;
      status: string;
      client_email: string;
      job_title: string;
    }>(
      `SELECT i.id, i.invoice_number, i.total_cents, i.status, c.email AS client_email, j.title AS job_title
       FROM invoices i
       JOIN clients c ON c.id = i.client_id
       JOIN jobs j ON j.id = i.job_id
       WHERE i.id = ?`,
      [id],
    );

    if (rows.length === 0) {
      return NextResponse.json({ ok: false, error: 'Invoice not found' }, { status: 404 });
    }
    const invoice = rows[0];
    if (invoice.status === 'paid') {
      return NextResponse.json({ ok: false, error: 'Invoice is already paid' }, { status: 409 });
    }

    const stripe = await readVaultSecret('stripe');
    const secretKey = stripe.secretKey?.trim();
    if (!secretKey) {
      return NextResponse.json(
        {
          ok: false,
          requiresSetup: true,
          error:
            'Stripe payment keys are not configured yet. Open Admin Desk -> Connections & Keys -> Stripe Direct Payments to connect live or test Stripe keys.',
        },
        { status: 422 },
      );
    }

    const origin = req.nextUrl.origin;
    const totalCents = toBigIntCents(invoice.total_cents);

    const form = new URLSearchParams();
    form.set('mode', 'payment');
    form.set('success_url', `${origin}/portal?paid=${encodeURIComponent(invoice.invoice_number)}`);
    form.set('cancel_url', `${origin}/portal?canceled=${encodeURIComponent(invoice.invoice_number)}`);
    if (invoice.client_email) {
      form.set('customer_email', invoice.client_email);
    }
    form.set('line_items[0][quantity]', '1');
    form.set('line_items[0][price_data][currency]', 'usd');
    form.set('line_items[0][price_data][unit_amount]', totalCents.toString());
    form.set(
      'line_items[0][price_data][product_data][name]',
      `Miguel's Landscaping — ${invoice.job_title} (${invoice.invoice_number})`,
    );
    form.set('metadata[invoice_id]', invoice.id);
    form.set('metadata[invoice_number]', invoice.invoice_number);

    const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secretKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: form.toString(),
      signal: AbortSignal.timeout(10000),
    });

    const data = (await stripeRes.json()) as {
      id?: string;
      url?: string;
      error?: { message?: string };
    };

    if (!stripeRes.ok || !data.url) {
      return NextResponse.json(
        {
          ok: false,
          error: data.error?.message || `Stripe Checkout returned HTTP ${stripeRes.status}`,
        },
        { status: 502 },
      );
    }

    await db.execute('UPDATE invoices SET stripe_session_id = ? WHERE id = ?', [
      data.id || '',
      invoice.id,
    ]);

    return NextResponse.json({
      ok: true,
      checkoutUrl: data.url,
      amountDisplay: formatUsd(totalCents),
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Checkout failed' },
      { status: 500 },
    );
  }
}

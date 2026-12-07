'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Printer, ShieldCheck } from 'lucide-react';
import { formatUsd, toBigIntCents } from '@/lib/money';

interface InvoiceDetail {
  id: string;
  invoice_number: string;
  subtotal_cents: string;
  discount_cents: string;
  tax_cents: string;
  tip_cents: string;
  total_cents: string;
  status: string;
  created_at: string;
  client_name: string;
  client_email: string;
  client_phone: string;
  address: string;
  city: string;
  zip: string;
  turf_type: string;
  job_title: string;
  scheduled_date: string;
  before_photo_url: string;
  after_photo_url: string;
}

interface BrandDetail {
  company_name: string;
  heritage_badge: string;
  primary_city: string;
  phone_display: string;
}

export default function PrintableInvoicePage() {
  const params = useParams<{ id: string }>();
  const [invoice, setInvoice] = useState<InvoiceDetail | null>(null);
  const [brand, setBrand] = useState<BrandDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!params?.id) return;
    fetch(`/api/invoices/${encodeURIComponent(params.id)}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.invoice) setInvoice(d.invoice);
        if (d.brand) setBrand(d.brand);
      })
      .finally(() => setLoading(false));
  }, [params?.id]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 text-sm text-[var(--text-muted)]">
        Loading printable statement...
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 space-y-4">
        <p className="text-sm text-[var(--text-secondary)]">Statement not found.</p>
        <Link href="/portal" className="text-xs font-bold text-[var(--accent-emerald)] underline">
          Return to Client Portal
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      <div className="flex items-center justify-between print:hidden">
        <Link
          href="/portal"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--accent-emerald)]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Client Portal</span>
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold btn-emerald cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          <span>Print / Save PDF</span>
        </button>
      </div>

      <div className="glass-elevated rounded-3xl p-8 space-y-6 print:border print:shadow-none print:bg-white print:text-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-[var(--border-glass)]">
          <div>
            <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
              {brand?.company_name || "Miguel's Landscaping"}
            </h1>
            <p className="text-xs text-[var(--text-muted)]">
              {brand?.heritage_badge || 'Central Florida Craft Since 2006'} ·{' '}
              {brand?.primary_city || 'St. Cloud & Greater Orlando, FL'}
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              {brand?.phone_display || '(407) 555-0194'}
            </p>
          </div>
          <div className="text-right">
            <div className="text-xs font-bold uppercase text-[var(--text-muted)]">
              Service Statement
            </div>
            <div className="font-mono font-bold text-lg text-[var(--text-primary)]">
              {invoice.invoice_number}
            </div>
            <div className="inline-flex items-center gap-1 text-xs font-bold text-[var(--accent-emerald)] mt-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Verified Service Record</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <div className="font-bold uppercase text-[var(--text-muted)] mb-1">Property & Client</div>
            <div className="font-semibold text-sm text-[var(--text-primary)]">{invoice.client_name}</div>
            <div className="text-[var(--text-secondary)]">
              {invoice.address}, {invoice.city} FL {invoice.zip}
            </div>
            <div className="text-[var(--text-muted)]">{invoice.turf_type}</div>
          </div>
          <div className="sm:text-right">
            <div className="font-bold uppercase text-[var(--text-muted)] mb-1">Service Details</div>
            <div className="font-semibold text-sm text-[var(--text-primary)]">{invoice.job_title}</div>
            <div className="text-[var(--text-secondary)]">Scheduled Date: {invoice.scheduled_date}</div>
            <div className="uppercase font-bold text-[var(--accent-emerald)] mt-0.5">
              Status: {invoice.status}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-glass)] overflow-hidden text-sm">
          <div className="flex justify-between px-4 py-3 border-b border-[var(--border-glass)]">
            <span className="text-[var(--text-secondary)]">Service Subtotal</span>
            <span className="font-semibold">{formatUsd(toBigIntCents(invoice.subtotal_cents))}</span>
          </div>
          <div className="flex justify-between px-4 py-3 border-b border-[var(--border-glass)]">
            <span className="text-[var(--text-secondary)]">Promo / Neighbor Discount</span>
            <span className="font-semibold">-{formatUsd(toBigIntCents(invoice.discount_cents))}</span>
          </div>
          <div className="flex justify-between px-4 py-3 border-b border-[var(--border-glass)]">
            <span className="text-[var(--text-secondary)]">Crew Appreciation Tip</span>
            <span className="font-semibold">{formatUsd(toBigIntCents(invoice.tip_cents))}</span>
          </div>
          <div className="flex justify-between px-4 py-4 bg-[var(--accent-emerald-soft)] font-display font-bold text-base">
            <span>Total Due</span>
            <span className="text-[var(--accent-emerald)]">
              {formatUsd(toBigIntCents(invoice.total_cents))}
            </span>
          </div>
        </div>

        {(invoice.before_photo_url || invoice.after_photo_url) && (
          <div className="grid grid-cols-2 gap-4 pt-2">
            {invoice.before_photo_url && (
              <div>
                <div className="text-[11px] font-bold text-[var(--text-muted)] mb-1">
                  Before Arrival
                </div>
                <img
                  src={invoice.before_photo_url}
                  alt="Before service"
                  className="w-full h-36 object-cover rounded-xl border border-[var(--border-glass)]"
                />
              </div>
            )}
            {invoice.after_photo_url && (
              <div>
                <div className="text-[11px] font-bold text-[var(--text-muted)] mb-1">
                  After Completion
                </div>
                <img
                  src={invoice.after_photo_url}
                  alt="After service"
                  className="w-full h-36 object-cover rounded-xl border border-[var(--border-glass)]"
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

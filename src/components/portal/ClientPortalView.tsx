'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Clock,
  CreditCard,
  Gift,
  PlusCircle,
  Printer,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useApp } from '@/components/providers/AppProviders';
import { formatUsd, toBigIntCents } from '@/lib/money';

interface PortalPayload {
  client: {
    id: string;
    name: string;
    email: string;
    phone: string;
    preferred_language: string;
    referral_code: string;
  } | null;
  properties: Array<{
    id: string;
    address: string;
    city: string;
    zip: string;
    turf_type: string;
  }>;
  jobs: Array<{
    id: string;
    title: string;
    scheduled_date: string;
    scheduled_window: string;
    status: string;
    price_cents: string;
    before_photo_url: string;
    after_photo_url: string;
    crew_name: string | null;
    address: string;
    city: string;
  }>;
  invoices: Array<{
    id: string;
    invoice_number: string;
    job_title: string;
    subtotal_cents: string;
    tip_cents: string;
    total_cents: string;
    status: string;
  }>;
}

const ADD_ONS = [
  { serviceType: 'palm_hurricane_trim', title: 'Roebelenii Palm Trim & Seed Pod Cleanup', priceCents: 9500 },
  { serviceType: 'sod_mulch_refresh', title: 'Fresh Cypress Mulch Front-Bed Top-Up', priceCents: 14500 },
  { serviceType: 'weekly_lawn_care', title: 'Organic Turf Micronutrient Feed', priceCents: 6500 },
];

export function ClientPortalView() {
  const { t } = useApp();
  const [query, setQuery] = useState('');
  const [data, setData] = useState<PortalPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  const loadPortal = async (q = '') => {
    setLoading(true);
    try {
      const res = await fetch(`/api/portal?q=${encodeURIComponent(q)}`);
      const json = (await res.json()) as PortalPayload;
      setData(json);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPortal('');
  }, []);

  const updateTip = async (invoiceId: string, tipCents: number) => {
    setMessage('');
    const res = await fetch('/api/portal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'update_tip', invoiceId, tipCents }),
    });
    if (res.ok) {
      setMessage('Crew appreciation tip updated.');
      await loadPortal(query);
    }
  };

  const launchCheckout = async (invoiceId: string) => {
    setMessage('');
    const res = await fetch(`/api/invoices/${invoiceId}/checkout`, { method: 'POST' });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      setMessage(json.error || 'Checkout unavailable.');
      return;
    }
    window.location.href = json.checkoutUrl;
  };

  const requestAddOn = async (addon: (typeof ADD_ONS)[number]) => {
    if (!data?.client || data.properties.length === 0) return;
    setMessage('');
    const res = await fetch('/api/portal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'request_addon',
        clientId: data.client.id,
        propertyId: data.properties[0].id,
        serviceType: addon.serviceType,
        title: addon.title,
        priceCents: addon.priceCents,
      }),
    });
    if (res.ok) {
      setMessage(`Scheduled add-on: ${addon.title}`);
      await loadPortal(query);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)]">
            {t.portal.title}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1 max-w-2xl">
            {t.portal.subtitle}
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadPortal(query);
          }}
          className="flex gap-2 w-full md:w-auto"
        >
          <div className="relative flex-1 md:w-80">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.portal.lookupPlaceholder}
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-sm text-[var(--text-primary)]"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl text-sm font-semibold btn-emerald cursor-pointer shrink-0"
          >
            {t.portal.lookupBtn}
          </button>
        </form>
      </div>

      {message && (
        <div className="glass-card rounded-2xl p-4 border-[var(--accent-gold)] text-sm font-semibold text-[var(--text-primary)]">
          {message}
        </div>
      )}

      {loading ? (
        <div className="glass-card rounded-3xl p-8 text-sm text-[var(--text-muted)]">
          Loading homeowner portal...
        </div>
      ) : !data?.client ? (
        <div className="glass-card rounded-3xl p-8 text-center space-y-3">
          <p className="text-sm text-[var(--text-secondary)]">{t.portal.loadDemoHint}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Service Timeline & Verified Yard Photos */}
          <div className="lg:col-span-7 space-y-6">
            <div className="glass-card rounded-3xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-[var(--accent-emerald)]">
                    {data.client.name}
                  </div>
                  <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                    {t.portal.serviceStatusTitle}
                  </h2>
                </div>
                {data.properties[0] && (
                  <span className="text-xs px-3 py-1 rounded-full bg-[var(--surface-muted)] text-[var(--text-secondary)] font-medium">
                    {data.properties[0].address}, {data.properties[0].city} ({data.properties[0].turf_type})
                  </span>
                )}
              </div>

              {data.jobs.length === 0 ? (
                <p className="text-sm text-[var(--text-muted)]">No visits scheduled yet.</p>
              ) : (
                <div className="space-y-4">
                  {data.jobs.map((job) => (
                    <div
                      key={job.id}
                      className="rounded-2xl p-4 bg-[var(--surface-elevated)] border border-[var(--border-glass)] space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="font-display font-bold text-base text-[var(--text-primary)]">
                            {job.title}
                          </div>
                          <div className="text-xs text-[var(--text-muted)]">
                            {job.scheduled_date} · {job.scheduled_window}{' '}
                            {job.crew_name ? `· ${job.crew_name}` : ''}
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)]">
                          {job.status === 'completed' ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <Clock className="w-3.5 h-3.5" />
                          )}
                          <span className="uppercase">{job.status.replace('_', ' ')}</span>
                        </span>
                      </div>

                      {(job.before_photo_url || job.after_photo_url) && (
                        <div className="space-y-2 pt-2 border-t border-[var(--border-glass)]">
                          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[var(--accent-emerald)]">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>{t.portal.verifiedBadge}</span>
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            {job.before_photo_url && (
                              <div>
                                <div className="text-[11px] font-semibold text-[var(--text-muted)] mb-1">
                                  {t.portal.beforePhoto}
                                </div>
                                <img
                                  src={job.before_photo_url}
                                  alt="Before service"
                                  className="w-full h-32 object-cover rounded-xl border border-[var(--border-glass)]"
                                />
                              </div>
                            )}
                            {job.after_photo_url && (
                              <div>
                                <div className="text-[11px] font-semibold text-[var(--text-muted)] mb-1">
                                  {t.portal.afterPhoto}
                                </div>
                                <img
                                  src={job.after_photo_url}
                                  alt="After service"
                                  className="w-full h-32 object-cover rounded-xl border border-[var(--border-glass)]"
                                />
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right: Invoices, Crew Tipping, Add-Ons & Neighbor Referral */}
          <div className="lg:col-span-5 space-y-6">
            <div className="glass-card rounded-3xl p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-[var(--text-primary)] flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-[var(--accent-emerald)]" />
                <span>{t.portal.invoicesTitle}</span>
              </h2>

              {data.invoices.length === 0 ? (
                <p className="text-sm text-[var(--text-muted)]">No open statements.</p>
              ) : (
                <div className="space-y-4">
                  {data.invoices.map((inv) => (
                    <div
                      key={inv.id}
                      className="rounded-2xl p-4 bg-[var(--surface-elevated)] border border-[var(--border-glass)] space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-xs font-mono text-[var(--text-muted)]">
                            {inv.invoice_number}
                          </div>
                          <div className="font-semibold text-sm text-[var(--text-primary)]">
                            {inv.job_title}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-display text-xl font-bold text-[var(--text-primary)]">
                            {formatUsd(toBigIntCents(inv.total_cents))}
                          </div>
                          <div className="text-[11px] text-[var(--text-muted)]">
                            Tip: {formatUsd(toBigIntCents(inv.tip_cents))}
                          </div>
                        </div>
                      </div>

                      {inv.status === 'open' ? (
                        <>
                          <div>
                            <div className="text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                              {t.portal.tipLabel}
                            </div>
                            <div className="grid grid-cols-4 gap-2">
                              {[0, 500, 1000, 2000].map((tip) => (
                                <button
                                  key={tip}
                                  type="button"
                                  onClick={() => updateTip(inv.id, tip)}
                                  className={`py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                                    Number(inv.tip_cents) === tip
                                      ? 'btn-emerald border-transparent'
                                      : 'border-[var(--border-strong)] bg-[var(--surface-muted)] text-[var(--text-primary)]'
                                  }`}
                                >
                                  {tip === 0 ? '$0' : formatUsd(BigInt(tip))}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => launchCheckout(inv.id)}
                              className="flex-1 py-2.5 rounded-xl font-display font-bold text-sm btn-copper cursor-pointer"
                            >
                              {t.portal.payNowBtn} · {formatUsd(toBigIntCents(inv.total_cents))}
                            </button>
                            <Link
                              href={`/invoices/${inv.id}`}
                              className="px-3 py-2.5 rounded-xl text-xs font-bold glass-card text-[var(--text-primary)] inline-flex items-center gap-1"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>PDF</span>
                            </Link>
                          </div>
                        </>
                      ) : (
                        <div className="flex items-center justify-between">
                          <div className="text-xs font-bold text-[var(--accent-emerald)] uppercase">
                            {t.portal.paidBadge}
                          </div>
                          <Link
                            href={`/invoices/${inv.id}`}
                            className="inline-flex items-center gap-1 text-xs font-bold text-[var(--text-secondary)] underline"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>Statement PDF</span>
                          </Link>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="glass-card rounded-3xl p-6 space-y-3">
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[var(--accent-gold)]" />
                <span>{t.portal.addOnTitle}</span>
              </h2>
              <div className="space-y-2.5">
                {ADD_ONS.map((addon) => (
                  <div
                    key={addon.title}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-glass)]"
                  >
                    <div>
                      <div className="text-xs font-semibold text-[var(--text-primary)]">
                        {addon.title}
                      </div>
                      <div className="text-xs font-bold text-[var(--accent-emerald)]">
                        {formatUsd(BigInt(addon.priceCents))}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => requestAddOn(addon)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold btn-emerald cursor-pointer shrink-0"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      <span>{t.portal.requestAddOnBtn}</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="glass-card rounded-3xl p-6 space-y-3">
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
                <Gift className="w-4 h-4 text-[var(--accent-gold)]" />
                <span>{t.portal.referralTitle}</span>
              </h2>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {t.portal.referralBody}
              </p>
              <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--accent-emerald-soft)] border border-[var(--accent-emerald)]/30">
                <span className="font-mono font-bold text-sm text-[var(--accent-emerald)]">
                  {data.client.referral_code}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(data.client?.referral_code || '');
                    setCopiedCode(true);
                    setTimeout(() => setCopiedCode(false), 2000);
                  }}
                  className="text-xs font-bold text-[var(--text-primary)] underline cursor-pointer"
                >
                  {copiedCode ? 'Copied' : 'Copy Code'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

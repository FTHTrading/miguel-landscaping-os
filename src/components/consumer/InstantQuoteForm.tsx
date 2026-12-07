'use client';

import React, { useState } from 'react';
import { Camera, CheckCircle2, Sparkles } from 'lucide-react';
import { useApp } from '@/components/providers/AppProviders';
import { NEIGHBORHOODS, SERVICE_CATALOG } from '@/lib/neighborhoods';
import { formatUsdCompact, toBigIntCents } from '@/lib/money';

export function InstantQuoteForm({ defaultArea = 'st-cloud' }: { defaultArea?: string }) {
  const { lang, t } = useApp();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [neighborhoodSlug, setNeighborhoodSlug] = useState(defaultArea);
  const [serviceType, setServiceType] = useState('weekly_lawn_care');
  const [lotSizeTier, setLotSizeTier] = useState<'compact' | 'standard' | 'estate' | 'acreage'>(
    'standard',
  );
  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [photoName, setPhotoName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{
    id: string;
    estimatedMinCents: string;
    estimatedMaxCents: string;
    approvalCode: string;
  } | null>(null);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          phone,
          email,
          address,
          neighborhoodSlug,
          serviceType,
          lotSizeTier,
          preferredLanguage: lang,
          photoDataUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || 'Could not calculate quote.');
      } else {
        setResult(data);
      }
    } catch {
      setError('Network error submitting quote.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div id="instant-quote" className="glass-card rounded-3xl p-6 sm:p-8">
      <div className="mb-6">
        <p className="text-xs font-bold tracking-widest uppercase text-[var(--accent-gold)] mb-1">
          {t.quote.eyebrow}
        </p>
        <h3 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] mb-2">
          {t.quote.title}
        </h3>
        <p className="text-sm text-[var(--text-secondary)]">{t.quote.subtitle}</p>
      </div>

      {result ? (
        <div className="rounded-2xl p-6 bg-[var(--accent-emerald-soft)] border border-[var(--accent-emerald)]/30 space-y-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-[var(--accent-emerald)] shrink-0 mt-0.5" />
            <div>
              <h4 className="font-display font-bold text-lg text-[var(--text-primary)]">
                {t.quote.successTitle}
              </h4>
              <p className="text-sm text-[var(--text-secondary)] mt-1">{t.quote.successBody}</p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-glass)] flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs uppercase font-semibold text-[var(--text-muted)]">
                {t.quote.estimatedRange}
              </div>
              <div className="font-display text-2xl font-bold text-[var(--accent-emerald)]">
                {formatUsdCompact(toBigIntCents(result.estimatedMinCents))} –{' '}
                {formatUsdCompact(toBigIntCents(result.estimatedMaxCents))}
              </div>
            </div>
            <div className="text-xs text-[var(--text-muted)]">
              Dispatch Ref: <span className="font-mono font-bold">{result.approvalCode}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setResult(null);
              setName('');
              setPhone('');
              setAddress('');
              setPhotoDataUrl('');
              setPhotoName('');
            }}
            className="text-xs font-semibold text-[var(--accent-emerald)] underline cursor-pointer"
          >
            Submit another property
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                {t.quote.nameLabel}
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Sofia Morales"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                {t.quote.phoneLabel}
              </label>
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(407) 555-0199"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-sm text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                {t.quote.addressLabel}
              </label>
              <input
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="1420 Lakeshore Blvd"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                {t.quote.emailLabel}
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-sm text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                {t.quote.neighborhoodLabel}
              </label>
              <select
                value={neighborhoodSlug}
                onChange={(e) => setNeighborhoodSlug(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-sm text-[var(--text-primary)]"
              >
                {NEIGHBORHOODS.map((n) => (
                  <option key={n.slug} value={n.slug}>
                    {n.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                {t.quote.serviceLabel}
              </label>
              <select
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-sm text-[var(--text-primary)]"
              >
                {SERVICE_CATALOG.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name[lang]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                {t.quote.lotSizeLabel}
              </label>
              <select
                value={lotSizeTier}
                onChange={(e) =>
                  setLotSizeTier(e.target.value as 'compact' | 'standard' | 'estate' | 'acreage')
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-sm text-[var(--text-primary)]"
              >
                <option value="compact">{t.quote.lotCompact}</option>
                <option value="standard">{t.quote.lotStandard}</option>
                <option value="estate">{t.quote.lotEstate}</option>
                <option value="acreage">{t.quote.lotAcreage}</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              {t.quote.photoLabel}
            </label>
            <label className="flex items-center gap-3 px-4 py-3 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-elevated)] cursor-pointer hover:border-[var(--accent-emerald)] transition">
              <Camera className="w-5 h-5 text-[var(--accent-emerald)] shrink-0" />
              <span className="text-xs text-[var(--text-secondary)]">
                {photoName ? photoName : t.quote.photoHint}
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                className="hidden"
              />
            </label>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-600 font-semibold">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 px-6 rounded-xl font-display font-bold text-base btn-emerald flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-60"
          >
            <Sparkles className="w-4 h-4" />
            <span>{submitting ? t.quote.submittingBtn : t.quote.submitBtn}</span>
          </button>
        </form>
      )}
    </div>
  );
}

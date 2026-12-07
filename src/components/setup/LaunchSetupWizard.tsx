'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Circle, Rocket, ShieldCheck, ArrowRight } from 'lucide-react';
import { useApp } from '@/components/providers/AppProviders';

interface BrandForm {
  company_name: string;
  heritage_badge: string;
  primary_city: string;
  service_area: string;
  phone_display: string;
  default_language: 'en' | 'es' | 'pt';
  accent_preset: 'emerald' | 'coastal' | 'copper';
}

export function LaunchSetupWizard() {
  const { refreshBrand } = useApp();
  const [form, setForm] = useState<BrandForm>({
    company_name: "Miguel's Landscaping",
    heritage_badge: 'Central Florida Craft Since 2006',
    primary_city: 'St. Cloud & Greater Orlando, FL',
    service_area: 'Osceola & Orange Counties, FL',
    phone_display: '(407) 555-0194',
    default_language: 'en',
    accent_preset: 'emerald',
  });
  const [healthOk, setHealthOk] = useState(false);
  const [vaultReadyCount, setVaultReadyCount] = useState(0);
  const [tagCount, setTagCount] = useState(0);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    Promise.all([
      fetch('/api/brand').then((r) => r.json()),
      fetch('/api/health').then((r) => r.json()),
      fetch('/api/vault').then((r) => r.json()),
      fetch('/api/nfc/tags').then((r) => r.json()),
    ])
      .then(([b, h, v, n]) => {
        if (b.brand) {
          setForm({
            company_name: b.brand.company_name,
            heritage_badge: b.brand.heritage_badge,
            primary_city: b.brand.primary_city,
            service_area: b.brand.service_area,
            phone_display: b.brand.phone_display,
            default_language: b.brand.default_language,
            accent_preset: b.brand.accent_preset,
          });
        }
        setHealthOk(Boolean(h.ok));
        setVaultReadyCount(
          ((v.connections || []) as Array<{ isConfigured: boolean }>).filter((c) => c.isConfigured)
            .length,
        );
        setTagCount((n.tags || []).length);
      })
      .catch(() => {});
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    try {
      const res = await fetch('/api/brand', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        await refreshBrand();
        setSavedMsg('White-label brand configuration saved and live across header & statements.');
      }
    } finally {
      setSaving(false);
    }
  };

  const checklist = [
    {
      title: '1. Database & Verified Service Record Engine',
      done: healthOk,
      detail: healthOk ? 'Database initialized and audit chain verified.' : 'Checking database...',
      href: '/api/health',
    },
    {
      title: '2. Brand Identity & Trilingual Header',
      done: Boolean(form.company_name),
      detail: `${form.company_name} (${form.primary_city})`,
      href: '/',
    },
    {
      title: '3. Connections & Keys API Vault',
      done: vaultReadyCount > 0,
      detail: `${vaultReadyCount} of 5 providers configured (Telnyx, Stripe, Google, Meta, Weather/AI).`,
      href: '/admin',
    },
    {
      title: '4. Physical NFC & Printable QR Touchpoints',
      done: tagCount > 0,
      detail: `${tagCount} NFC/QR deep-link tags active.`,
      href: '/admin',
    },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 py-10 space-y-8">
      <div className="glass-card rounded-3xl p-8 space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)] text-xs font-bold">
          <Rocket className="w-3.5 h-3.5" />
          <span>5-Minute White-Label Launch Wizard</span>
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)]">
          Launch Your Landscaping Operating System
        </h1>
        <p className="text-sm text-[var(--text-secondary)] max-w-2xl">
          Customize your company identity below, wire API credentials in the Admin Vault, print
          your yard-sign QR & NFC kit, and go live immediately—zero code edits required.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleSave} className="lg:col-span-7 glass-card rounded-3xl p-6 space-y-4">
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
            Brand Identity & Market Settings
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Company Name
              </label>
              <input
                required
                value={form.company_name}
                onChange={(e) => setForm((f) => ({ ...f, company_name: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Display Phone Number
              </label>
              <input
                required
                value={form.phone_display}
                onChange={(e) => setForm((f) => ({ ...f, phone_display: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-sm text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              Heritage / Craft Subtitle
            </label>
            <input
              required
              value={form.heritage_badge}
              onChange={(e) => setForm((f) => ({ ...f, heritage_badge: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-sm text-[var(--text-primary)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Primary Market / City
              </label>
              <input
                required
                value={form.primary_city}
                onChange={(e) => setForm((f) => ({ ...f, primary_city: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                County / Service Region
              </label>
              <input
                required
                value={form.service_area}
                onChange={(e) => setForm((f) => ({ ...f, service_area: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-sm text-[var(--text-primary)]"
              />
            </div>
          </div>

          {savedMsg && (
            <div className="p-3 rounded-xl bg-[var(--accent-emerald-soft)] text-xs font-semibold text-[var(--accent-emerald)]">
              {savedMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 rounded-xl font-display font-bold text-sm btn-emerald cursor-pointer"
          >
            {saving ? 'Saving Brand Settings...' : 'Save & Apply Across Operating System'}
          </button>
        </form>

        <div className="lg:col-span-5 glass-card rounded-3xl p-6 space-y-4">
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)] flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[var(--accent-emerald)]" />
            <span>Production Readiness Checklist</span>
          </h2>

          <div className="space-y-3">
            {checklist.map((item) => (
              <div
                key={item.title}
                className="p-3.5 rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border-glass)] flex items-start gap-3"
              >
                {item.done ? (
                  <CheckCircle2 className="w-5 h-5 text-[var(--accent-emerald)] shrink-0 mt-0.5" />
                ) : (
                  <Circle className="w-5 h-5 text-[var(--text-muted)] shrink-0 mt-0.5" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-[var(--text-primary)]">{item.title}</div>
                  <div className="text-[11px] text-[var(--text-muted)] mt-0.5">{item.detail}</div>
                </div>
              </div>
            ))}
          </div>

          <Link
            href="/admin"
            className="w-full py-3 rounded-xl font-display font-bold text-sm btn-copper inline-flex items-center justify-center gap-2"
          >
            <span>Open Command Center & API Vault</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}

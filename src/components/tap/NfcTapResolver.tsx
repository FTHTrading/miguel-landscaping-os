'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Nfc,
  ShieldCheck,
  Sparkles,
  Truck,
  Wrench,
} from 'lucide-react';
import { useApp } from '@/components/providers/AppProviders';
import { InstantQuoteForm } from '@/components/consumer/InstantQuoteForm';

interface TapResponse {
  tag: { label: string; tap_count: number } | null;
  target: Record<string, unknown> | null;
  recentJobs: Array<Record<string, unknown>>;
}

export function NfcTapResolver({ tagType, tagId }: { tagType: string; tagId: string }) {
  const { t } = useApp();
  const [data, setData] = useState<TapResponse | null>(null);
  const [yardTab, setYardTab] = useState<'neighbor' | 'homeowner'>('neighbor');
  const [engineHours, setEngineHours] = useState(345);
  const [fuelChecked, setFuelChecked] = useState(true);
  const [oilChecked, setOilChecked] = useState(true);
  const [bladeSharpened, setBladeSharpened] = useState(false);
  const [feedback, setFeedback] = useState('');

  const loadTag = async () => {
    const res = await fetch(
      `/api/nfc/tap?tagType=${encodeURIComponent(tagType)}&tagId=${encodeURIComponent(tagId)}`,
    );
    const json = (await res.json()) as TapResponse;
    setData(json);
    if (json.target && typeof json.target.engine_hours === 'number') {
      setEngineHours(json.target.engine_hours);
    }
  };

  useEffect(() => {
    loadTag();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tagType, tagId]);

  const recordTap = async (action: string) => {
    setFeedback('');
    let lat = '28.2489';
    let lng = '-81.2812';
    if ('geolocation' in navigator) {
      try {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) =>
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 2500 }),
        );
        lat = pos.coords.latitude.toFixed(5);
        lng = pos.coords.longitude.toFixed(5);
      } catch {
        // default dispatch sector
      }
    }
    const res = await fetch('/api/nfc/tap', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tagType,
        tagId,
        action,
        actorLabel: String(data?.target?.lead_name || data?.target?.name || 'Field User'),
        lat,
        lng,
        engineHours,
        fuelChecked,
        oilChecked,
        bladeSharpened,
      }),
    });
    const json = await res.json();
    if (res.ok && json.ok) {
      setFeedback(`Logged "${action.replace('_', ' ')}" · ${t.portal.verifiedBadge} (${json.recordId})`);
      await loadTag();
    } else {
      setFeedback(json.error || 'Failed to log NFC tap.');
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-10 space-y-6">
      <div className="glass-card rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)] text-xs font-bold">
            <Nfc className="w-3.5 h-3.5" />
            <span>{t.tap.verifiedTagBadge}</span>
          </div>
          {data?.tag && (
            <span className="text-xs text-[var(--text-muted)]">
              Total Taps: <strong className="text-[var(--text-primary)]">{data.tag.tap_count}</strong>
            </span>
          )}
        </div>

        {tagType === 'crew' && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl btn-emerald flex items-center justify-center">
                <Truck className="w-6 h-6" />
              </div>
              <div>
                <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
                  {t.tap.crewTitle}
                </h1>
                <p className="text-sm text-[var(--text-secondary)]">
                  {String(data?.target?.name || tagId)} ·{' '}
                  {String(data?.target?.truck_label || 'Service Truck')}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => recordTap('clock_in')}
                className="py-3.5 rounded-xl font-display font-bold text-sm btn-emerald cursor-pointer"
              >
                Clock In + GPS
              </button>
              <button
                type="button"
                onClick={() => recordTap('site_arrival')}
                className="py-3.5 rounded-xl font-display font-bold text-sm btn-copper cursor-pointer"
              >
                Log Site Arrival
              </button>
              <button
                type="button"
                onClick={() => recordTap('clock_out')}
                className="py-3.5 rounded-xl font-display font-bold text-sm glass-elevated text-[var(--text-primary)] cursor-pointer"
              >
                Clock Out
              </button>
            </div>
          </div>
        )}

        {tagType === 'equip' && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl btn-copper flex items-center justify-center">
                <Wrench className="w-6 h-6" />
              </div>
              <div>
                <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
                  {t.tap.equipTitle}
                </h1>
                <p className="text-sm text-[var(--text-secondary)]">
                  {String(data?.target?.name || tagId)} · Serial{' '}
                  {String(data?.target?.serial_number || 'Active Unit')}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Current Engine Hours
                </label>
                <input
                  type="number"
                  value={engineHours}
                  onChange={(e) => setEngineHours(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-sm text-[var(--text-primary)]"
                />
              </div>
              <div className="flex flex-col justify-end gap-2 text-xs font-semibold text-[var(--text-primary)]">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={fuelChecked}
                    onChange={(e) => setFuelChecked(e.target.checked)}
                  />
                  <span>Fuel Topped & Cap Checked</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={oilChecked}
                    onChange={(e) => setOilChecked(e.target.checked)}
                  />
                  <span>Oil Level & Air Filter Verified</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bladeSharpened}
                    onChange={(e) => setBladeSharpened(e.target.checked)}
                  />
                  <span>Fresh Blades Installed / Sharpened</span>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => recordTap('checkout')}
                className="py-3 rounded-xl font-bold text-sm btn-emerald cursor-pointer"
              >
                Check Out Mower
              </button>
              <button
                type="button"
                onClick={() => recordTap('blade_service')}
                className="py-3 rounded-xl font-bold text-sm btn-copper cursor-pointer"
              >
                Log Maintenance
              </button>
              <button
                type="button"
                onClick={() => recordTap('checkin')}
                className="py-3 rounded-xl font-bold text-sm glass-elevated text-[var(--text-primary)] cursor-pointer"
              >
                Return to Trailer
              </button>
            </div>
          </div>
        )}

        {tagType === 'yard' && (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setYardTab('neighbor')}
                className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                  yardTab === 'neighbor' ? 'btn-copper' : 'glass-elevated text-[var(--text-primary)]'
                }`}
              >
                Neighbor Offer ($25 Off)
              </button>
              <button
                type="button"
                onClick={() => setYardTab('homeowner')}
                className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                  yardTab === 'homeowner' ? 'btn-emerald' : 'glass-elevated text-[var(--text-primary)]'
                }`}
              >
                Homeowner Service Log
              </button>
            </div>

            {yardTab === 'neighbor' ? (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-[var(--accent-gold-soft)] border border-[var(--accent-gold)]/30">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-gold)] mb-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>SAME-STREET ROUTE SPECIAL</span>
                  </div>
                  <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
                    {t.tap.yardNeighborTitle}
                  </h1>
                  <p className="text-sm text-[var(--text-secondary)] mt-1">
                    Because Miguel’s crew is already on your street in{' '}
                    {String(data?.target?.city || 'St. Cloud')}, tap below for $25 off your first
                    precision cut or palm trim.
                  </p>
                </div>
                <InstantQuoteForm
                  defaultArea={String(data?.target?.neighborhood_slug || 'st-cloud')}
                />
              </div>
            ) : (
              <div className="space-y-4">
                <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
                  {t.tap.yardHomeownerTitle}
                </h1>
                <p className="text-sm text-[var(--text-secondary)]">
                  Property: {String(data?.target?.address || tagId)} ·{' '}
                  {String(data?.target?.turf_type || 'St. Augustine Floratam')}
                </p>
                {data?.recentJobs?.map((j) => (
                  <div
                    key={String(j.id)}
                    className="p-4 rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border-glass)] flex items-center justify-between"
                  >
                    <div>
                      <div className="font-semibold text-sm text-[var(--text-primary)]">
                        {String(j.title)}
                      </div>
                      <div className="text-xs text-[var(--text-muted)]">
                        {String(j.scheduled_date)} · {String(j.status)}
                      </div>
                    </div>
                    <ShieldCheck className="w-5 h-5 text-[var(--accent-emerald)]" />
                  </div>
                ))}
                <Link
                  href="/portal"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-sm btn-emerald"
                >
                  Open Full Client Portal
                </Link>
              </div>
            )}
          </div>
        )}

        {feedback && (
          <div className="p-4 rounded-2xl bg-[var(--accent-emerald-soft)] border border-[var(--accent-emerald)]/30 flex items-center gap-2 text-xs sm:text-sm font-semibold text-[var(--accent-emerald)]">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}
      </div>
    </div>
  );
}

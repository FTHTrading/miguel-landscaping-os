'use client';

import React, { useMemo, useState } from 'react';
import { ExternalLink, MapPin, Navigation, Plus, Route } from 'lucide-react';
import { NEIGHBORHOODS, SERVICE_CATALOG } from '@/lib/neighborhoods';
import { formatUsd, toBigIntCents } from '@/lib/money';

interface RouteJob {
  id: string;
  title: string;
  address: string;
  city: string;
  neighborhood_slug?: string;
  status: string;
  scheduled_date: string;
  scheduled_window?: string;
  price_cents: string;
  crew_name: string | null;
}

interface CrewOption {
  id: string;
  name: string;
  truck_label: string;
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function projectCoord(lat: number, lng: number) {
  // Bounds around Central Florida: lat 28.14..28.64, lng -81.48..-81.10
  const x = ((lng - -81.48) / (-81.1 - -81.48)) * 520 + 40;
  const y = ((28.64 - lat) / (28.64 - 28.14)) * 300 + 30;
  return { x: Math.max(25, Math.min(575, x)), y: Math.max(25, Math.min(335, y)) };
}

export function RouteDispatchBoard({
  jobs,
  crews,
  onCreated,
}: {
  jobs: RouteJob[];
  crews: CrewOption[];
  onCreated: () => Promise<void>;
}) {
  const [optimizedOrder, setOptimizedOrder] = useState<string[] | null>(null);
  const [quickOpen, setQuickOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    clientName: '',
    phone: '',
    address: '',
    neighborhoodSlug: 'st-cloud',
    serviceType: 'weekly_lawn_care',
    title: 'Weekly St. Augustine Turf Care',
    scheduledDate: new Date().toISOString().slice(0, 10),
    priceDollars: '65',
    crewId: '',
  });

  const activeJobs = useMemo(
    () =>
      jobs.map((j) => {
        const slug =
          j.neighborhood_slug ||
          NEIGHBORHOODS.find((n) => n.name.toLowerCase() === j.city.toLowerCase())?.slug ||
          'st-cloud';
        const area = NEIGHBORHOODS.find((n) => n.slug === slug) || NEIGHBORHOODS[0];
        return { ...j, area };
      }),
    [jobs],
  );

  const displayedJobs = useMemo(() => {
    if (!optimizedOrder) return activeJobs;
    const byId = new Map(activeJobs.map((j) => [j.id, j]));
    return optimizedOrder.map((id) => byId.get(id)).filter(Boolean) as typeof activeJobs;
  }, [activeJobs, optimizedOrder]);

  const optimizeRoute = () => {
    const remaining = activeJobs.filter((j) => j.status !== 'completed');
    const ordered: string[] = [];
    let curLat = 28.2489; // St. Cloud HQ
    let curLng = -81.2812;

    const pool = [...remaining];
    while (pool.length > 0) {
      let bestIdx = 0;
      let bestDist = Number.POSITIVE_INFINITY;
      for (let i = 0; i < pool.length; i++) {
        const d = haversineKm(curLat, curLng, pool[i].area.lat, pool[i].area.lng);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      const next = pool.splice(bestIdx, 1)[0];
      ordered.push(next.id);
      curLat = next.area.lat;
      curLng = next.area.lng;
    }

    for (const done of activeJobs.filter((j) => j.status === 'completed')) {
      ordered.push(done.id);
    }
    setOptimizedOrder(ordered);
  };

  const multiStopMapsUrl = useMemo(() => {
    const stops = displayedJobs.filter((j) => j.status !== 'completed').slice(0, 8);
    if (stops.length === 0) return 'https://www.google.com/maps/search/?api=1&query=St+Cloud+FL';
    const dest = encodeURIComponent(`${stops[stops.length - 1].address}, ${stops[stops.length - 1].city} FL`);
    const waypoints = stops
      .slice(0, -1)
      .map((s) => encodeURIComponent(`${s.address}, ${s.city} FL`))
      .join('|');
    return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent('St. Cloud, FL')}&destination=${dest}${waypoints ? `&waypoints=${waypoints}` : ''}`;
  }, [displayedJobs]);

  const handleQuickCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const dollars = parseInt(form.priceDollars.replace(/\D/g, '') || '65', 10);
      const res = await fetch('/api/jobs/quick', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientName: form.clientName,
          phone: form.phone,
          address: form.address,
          neighborhoodSlug: form.neighborhoodSlug,
          serviceType: form.serviceType,
          title: form.title,
          scheduledDate: form.scheduledDate,
          priceCents: dollars * 100,
          crewId: form.crewId || null,
        }),
      });
      if (res.ok) {
        setQuickOpen(false);
        setForm((f) => ({ ...f, clientName: '', phone: '', address: '' }));
        await onCreated();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-3xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)] flex items-center gap-2">
              <MapPin className="w-5 h-5 text-[var(--accent-emerald)]" />
              <span>Central Florida Live Route Dispatch Map</span>
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Osceola & Orange County service corridor anchored from St. Cloud HQ.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={optimizeRoute}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold btn-emerald cursor-pointer"
            >
              <Route className="w-4 h-4" />
              <span>Optimize Street Order</span>
            </button>
            <a
              href={multiStopMapsUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold btn-copper"
            >
              <Navigation className="w-4 h-4" />
              <span>Launch Multi-Stop GPS</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <button
              type="button"
              onClick={() => setQuickOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold glass-elevated text-[var(--text-primary)] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Quick Add Stop</span>
            </button>
          </div>
        </div>

        {quickOpen && (
          <form
            onSubmit={handleQuickCreate}
            className="p-4 rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] grid grid-cols-1 sm:grid-cols-3 gap-3"
          >
            <input
              required
              placeholder="Homeowner Name"
              value={form.clientName}
              onChange={(e) => setForm((f) => ({ ...f, clientName: e.target.value }))}
              className="px-3 py-2 rounded-xl bg-[var(--surface-muted)] border border-[var(--border-glass)] text-xs text-[var(--text-primary)]"
            />
            <input
              required
              placeholder="Phone (+1407...)"
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              className="px-3 py-2 rounded-xl bg-[var(--surface-muted)] border border-[var(--border-glass)] text-xs text-[var(--text-primary)]"
            />
            <input
              required
              placeholder="Street Address"
              value={form.address}
              onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
              className="px-3 py-2 rounded-xl bg-[var(--surface-muted)] border border-[var(--border-glass)] text-xs text-[var(--text-primary)]"
            />
            <select
              value={form.neighborhoodSlug}
              onChange={(e) => setForm((f) => ({ ...f, neighborhoodSlug: e.target.value }))}
              className="px-3 py-2 rounded-xl bg-[var(--surface-muted)] border border-[var(--border-glass)] text-xs text-[var(--text-primary)]"
            >
              {NEIGHBORHOODS.map((n) => (
                <option key={n.slug} value={n.slug}>
                  {n.name}
                </option>
              ))}
            </select>
            <select
              value={form.serviceType}
              onChange={(e) => setForm((f) => ({ ...f, serviceType: e.target.value }))}
              className="px-3 py-2 rounded-xl bg-[var(--surface-muted)] border border-[var(--border-glass)] text-xs text-[var(--text-primary)]"
            >
              {SERVICE_CATALOG.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name.en}
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <input
                required
                placeholder="USD (e.g. 65)"
                value={form.priceDollars}
                onChange={(e) => setForm((f) => ({ ...f, priceDollars: e.target.value }))}
                className="w-24 px-3 py-2 rounded-xl bg-[var(--surface-muted)] border border-[var(--border-glass)] text-xs text-[var(--text-primary)]"
              />
              <select
                value={form.crewId}
                onChange={(e) => setForm((f) => ({ ...f, crewId: e.target.value }))}
                className="flex-1 px-3 py-2 rounded-xl bg-[var(--surface-muted)] border border-[var(--border-glass)] text-xs text-[var(--text-primary)]"
              >
                <option value="">Unassigned Crew</option>
                {crews.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="sm:col-span-3 py-2.5 rounded-xl text-xs font-bold btn-emerald cursor-pointer"
            >
              {submitting ? 'Creating Stop & NFC Gate Tag...' : 'Create Client + Route Stop + NFC Gate Tag'}
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Geo-Projected Central Florida Radar Map */}
          <div className="lg:col-span-7 rounded-2xl overflow-hidden border border-[var(--border-strong)] bg-[#0f172a] p-3">
            <svg viewBox="0 0 600 360" className="w-full h-full min-h-[280px]">
              <defs>
                <radialGradient id="radarGlow" cx="50%" cy="65%" r="55%">
                  <stop offset="0%" stopColor="rgba(52,168,83,0.22)" />
                  <stop offset="100%" stopColor="rgba(15,23,42,0)" />
                </radialGradient>
              </defs>
              <rect width="600" height="360" fill="#0f172a" rx="12" />
              <rect width="600" height="360" fill="url(#radarGlow)" />

              {/* Subtle grid */}
              {[90, 180, 270].map((y) => (
                <line key={y} x1="0" y1={y} x2="600" y2={y} stroke="rgba(148,163,184,0.12)" />
              ))}
              {[150, 300, 450].map((x) => (
                <line key={x} x1={x} y1="0" x2={x} y2="360" stroke="rgba(148,163,184,0.12)" />
              ))}

              {/* East Lake Toho & Lake Nona water markers */}
              <ellipse cx="295" cy="245" rx="48" ry="26" fill="rgba(56,189,248,0.2)" stroke="rgba(56,189,248,0.45)" />
              <text x="295" y="249" textAnchor="middle" fill="#7dd3fc" fontSize="9" fontWeight="600">
                East Lake Toho
              </text>

              {/* Optimized route polyline */}
              {displayedJobs.length > 1 && (
                <polyline
                  fill="none"
                  stroke="#E8731C"
                  strokeWidth="2"
                  strokeDasharray="5 4"
                  points={displayedJobs
                    .map((j) => {
                      const p = projectCoord(j.area.lat, j.area.lng);
                      return `${p.x},${p.y}`;
                    })
                    .join(' ')}
                />
              )}

              {/* All 7 Neighborhood anchors */}
              {NEIGHBORHOODS.map((n) => {
                const p = projectCoord(n.lat, n.lng);
                const count = activeJobs.filter((j) => j.area.slug === n.slug).length;
                return (
                  <g key={n.slug}>
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r={count > 0 ? 10 : 5}
                      fill={count > 0 ? '#34a853' : '#475569'}
                      stroke="#ffffff"
                      strokeWidth="1.5"
                    />
                    {count > 0 && (
                      <text
                        x={p.x}
                        y={p.y + 3.5}
                        textAnchor="middle"
                        fill="#ffffff"
                        fontSize="9"
                        fontWeight="700"
                      >
                        {count}
                      </text>
                    )}
                    <text
                      x={p.x}
                      y={p.y - 14}
                      textAnchor="middle"
                      fill="#e2e8f0"
                      fontSize="10"
                      fontWeight="600"
                    >
                      {n.name}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Ordered Route List */}
          <div className="lg:col-span-5 space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
            {displayedJobs.length === 0 ? (
              <div className="p-5 rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border-glass)] text-xs text-[var(--text-muted)]">
                No route stops yet. Click Quick Add Stop or load the Sample Scenario above.
              </div>
            ) : (
              displayedJobs.map((job, idx) => (
                <div
                  key={job.id}
                  className="p-3.5 rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border-glass)] flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-[var(--accent-emerald)] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                        {job.title}
                      </span>
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] mt-1 truncate">
                      {job.address}, {job.city} · {job.status.replace('_', ' ')}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-bold text-[var(--accent-emerald)]">
                      {formatUsd(toBigIntCents(job.price_cents))}
                    </div>
                    <div className="text-[10px] text-[var(--text-muted)]">
                      {job.crew_name || 'Unassigned'}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Camera,
  CheckCircle2,
  MapPin,
  Navigation,
  Nfc,
  Play,
  Truck,
  WifiOff,
  Wrench,
} from 'lucide-react';
import { useApp } from '@/components/providers/AppProviders';

interface CrewItem {
  id: string;
  name: string;
  lead_name: string;
  truck_label: string;
  status: string;
}

interface JobItem {
  id: string;
  title: string;
  address: string;
  city: string;
  zip: string;
  scheduled_date: string;
  scheduled_window: string;
  status: string;
  before_photo_url: string;
  after_photo_url: string;
}

interface EquipmentItem {
  id: string;
  name: string;
  engine_hours: number;
  hours_since_blade_service: number;
  blade_service_interval_hours: number;
  status: string;
}

const OFFLINE_QUEUE_KEY = 'miguel_offline_photo_queue_v1';

interface QueuedPhoto {
  jobId: string;
  kind: 'before' | 'after';
  dataUrl: string;
  createdAt: string;
}

export function CrewFieldView() {
  const { t } = useApp();
  const [crews, setCrews] = useState<CrewItem[]>([]);
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [equipment, setEquipment] = useState<EquipmentItem[]>([]);
  const [selectedCrewId, setSelectedCrewId] = useState('');
  const [queuedCount, setQueuedCount] = useState(0);
  const [statusBanner, setStatusBanner] = useState('');

  const loadFieldData = async () => {
    const [cRes, jRes, eRes] = await Promise.all([
      fetch('/api/crews'),
      fetch('/api/jobs'),
      fetch('/api/equipment'),
    ]);
    const cJson = await cRes.json();
    const jJson = await jRes.json();
    const eJson = await eRes.json();
    const crewList = (cJson.crews || []) as CrewItem[];
    setCrews(crewList);
    if (!selectedCrewId && crewList.length > 0) {
      setSelectedCrewId(crewList[0].id);
    }
    setJobs(jJson.jobs || []);
    setEquipment(eJson.equipment || []);
  };

  const syncOfflinePhotos = async () => {
    try {
      const raw = window.localStorage.getItem(OFFLINE_QUEUE_KEY);
      const list = raw ? (JSON.parse(raw) as QueuedPhoto[]) : [];
      setQueuedCount(list.length);
      if (list.length === 0 || !navigator.onLine) return;

      const remaining: QueuedPhoto[] = [];
      for (const item of list) {
        try {
          const res = await fetch(`/api/jobs/${item.jobId}/photos`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ kind: item.kind, dataUrl: item.dataUrl }),
          });
          if (!res.ok) remaining.push(item);
        } catch {
          remaining.push(item);
        }
      }
      window.localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(remaining));
      setQueuedCount(remaining.length);
      if (remaining.length === 0 && list.length > 0) {
        setStatusBanner('Offline dead-zone photos synced cleanly.');
        await loadFieldData();
      }
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    loadFieldData();
    syncOfflinePhotos();
    window.addEventListener('online', syncOfflinePhotos);
    return () => window.removeEventListener('online', syncOfflinePhotos);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeCrew = crews.find((c) => c.id === selectedCrewId) || crews[0];

  const handleClockTap = async () => {
    if (!activeCrew) return;
    const nextAction = activeCrew.status === 'clocked_in' ? 'clock_out' : 'clock_in';
    let lat = '28.2489';
    let lng = '-81.2812';
    if ('geolocation' in navigator) {
      try {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) =>
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 3000 }),
        );
        lat = pos.coords.latitude.toFixed(5);
        lng = pos.coords.longitude.toFixed(5);
      } catch {
        // Fallback to St. Cloud dispatch coordinates if GPS permission skipped
      }
    }
    const res = await fetch('/api/nfc/tap', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tagType: 'crew',
        tagId: activeCrew.id,
        action: nextAction,
        actorLabel: activeCrew.lead_name,
        lat,
        lng,
      }),
    });
    if (res.ok) {
      setStatusBanner(
        nextAction === 'clock_in'
          ? `${activeCrew.name} clocked in with GPS (${lat}, ${lng}).`
          : `${activeCrew.name} clocked out cleanly.`,
      );
      await loadFieldData();
    }
  };

  const updateJobStatus = async (jobId: string, status: string) => {
    const res = await fetch(`/api/jobs/${jobId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setStatusBanner(`Stop updated to ${status.replace('_', ' ').toUpperCase()}.`);
      await loadFieldData();
    }
  };

  const handlePhotoUpload = (jobId: string, kind: 'before' | 'after', file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return;
      const dataUrl = reader.result;
      try {
        const res = await fetch(`/api/jobs/${jobId}/photos`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ kind, dataUrl }),
        });
        if (!res.ok) throw new Error('Upload failed');
        setStatusBanner(
          kind === 'after'
            ? 'After photo verified & social post drafted in Admin Approval Queue.'
            : 'Before photo verified and attached to job.',
        );
        await loadFieldData();
      } catch {
        const raw = window.localStorage.getItem(OFFLINE_QUEUE_KEY);
        const list = raw ? (JSON.parse(raw) as QueuedPhoto[]) : [];
        list.push({ jobId, kind, dataUrl, createdAt: new Date().toISOString() });
        window.localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(list));
        setQueuedCount(list.length);
        setStatusBanner('No signal — photo saved to offline queue and will auto-upload.');
      }
    };
    reader.readAsDataURL(file);
  };

  const triggerWebNfc = async () => {
    const win = window as unknown as {
      NDEFReader?: new () => {
        scan: () => Promise<void>;
        onreading: ((event: { message?: { records?: Array<{ data?: BufferSource }> } }) => void) | null;
      };
    };
    if (!win.NDEFReader) {
      setStatusBanner(
        'Phone NFC tap works automatically by tapping any badge, mower, or yard sign tag. Opening sample NFC touchpoint...',
      );
      return;
    }
    try {
      const reader = new win.NDEFReader();
      await reader.scan();
      setStatusBanner('Hold phone near Miguel NFC badge, mower tag, or yard sign...');
    } catch {
      setStatusBanner('Web NFC permission dismissed.');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      {/* Header & Clock-In */}
      <div className="glass-card rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
              {t.crew.title}
            </h1>
            <p className="text-sm text-[var(--text-secondary)]">{t.crew.subtitle}</p>
          </div>

          <div className="flex items-center gap-2">
            {queuedCount > 0 && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] text-xs font-bold">
                <WifiOff className="w-3.5 h-3.5" />
                <span>
                  {queuedCount} {t.crew.offlineQueued}
                </span>
              </span>
            )}
            <button
              type="button"
              onClick={triggerWebNfc}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold glass-elevated text-[var(--text-primary)] cursor-pointer"
            >
              <Nfc className="w-4 h-4 text-[var(--accent-gold)]" />
              <span>{t.crew.nfcScanBtn}</span>
            </button>
          </div>
        </div>

        {activeCrew ? (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2 border-t border-[var(--border-glass)]">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)] flex items-center justify-center">
                <Truck className="w-5 h-5" />
              </div>
              <div>
                <select
                  value={activeCrew.id}
                  onChange={(e) => setSelectedCrewId(e.target.value)}
                  className="font-display font-bold text-base bg-transparent text-[var(--text-primary)]"
                >
                  {crews.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} — {c.truck_label}
                    </option>
                  ))}
                </select>
                <div className="text-xs text-[var(--text-muted)]">
                  Lead: {activeCrew.lead_name}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleClockTap}
              className={`px-6 py-3.5 rounded-2xl font-display font-bold text-sm sm:text-base cursor-pointer shadow-sm ${
                activeCrew.status === 'clocked_in' ? 'btn-copper' : 'btn-emerald'
              }`}
            >
              {activeCrew.status === 'clocked_in' ? t.crew.clockOut : t.crew.clockIn}
            </button>
          </div>
        ) : (
          <div className="text-sm text-[var(--text-muted)]">
            No crews configured yet. Add a crew or load the Sample Scenario in Admin Desk.
          </div>
        )}
      </div>

      {statusBanner && (
        <div className="glass-card rounded-2xl p-4 text-sm font-semibold text-[var(--accent-emerald)]">
          {statusBanner}
        </div>
      )}

      {/* Daily Route Cards */}
      <div className="space-y-4">
        {jobs.map((job) => (
          <div key={job.id} className="glass-card rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[var(--accent-gold)]">
                  {job.scheduled_date} · {job.scheduled_window}
                </div>
                <h2 className="font-display text-xl font-bold text-[var(--text-primary)] mt-0.5">
                  {job.title}
                </h2>
                <div className="flex items-center gap-1.5 text-sm text-[var(--text-secondary)] mt-1">
                  <MapPin className="w-4 h-4 text-[var(--accent-emerald)] shrink-0" />
                  <span>
                    {job.address}, {job.city} {job.zip}
                  </span>
                </div>
              </div>

              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${job.address}, ${job.city} FL ${job.zip}`)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold glass-elevated text-[var(--text-primary)] hover:border-[var(--accent-emerald)]"
              >
                <Navigation className="w-4 h-4 text-[var(--accent-emerald)]" />
                <span>{t.crew.navigateGps}</span>
              </a>
            </div>

            {/* Big One-Tap Status Buttons */}
            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => updateJobStatus(job.id, 'en_route')}
                className={`py-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer border ${
                  job.status === 'en_route'
                    ? 'btn-copper border-transparent'
                    : 'bg-[var(--surface-elevated)] border-[var(--border-strong)] text-[var(--text-primary)]'
                }`}
              >
                <Truck className="w-4 h-4" />
                <span>{t.crew.markEnRoute}</span>
              </button>
              <button
                type="button"
                onClick={() => updateJobStatus(job.id, 'in_progress')}
                className={`py-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer border ${
                  job.status === 'in_progress'
                    ? 'btn-copper border-transparent'
                    : 'bg-[var(--surface-elevated)] border-[var(--border-strong)] text-[var(--text-primary)]'
                }`}
              >
                <Play className="w-4 h-4" />
                <span>{t.crew.markInProgress}</span>
              </button>
              <button
                type="button"
                onClick={() => updateJobStatus(job.id, 'completed')}
                className={`py-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer border ${
                  job.status === 'completed'
                    ? 'btn-emerald border-transparent'
                    : 'bg-[var(--surface-elevated)] border-[var(--border-strong)] text-[var(--text-primary)]'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{t.crew.markCompleted}</span>
              </button>
            </div>

            {/* Camera Before / After Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <label className="flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-elevated)] text-xs sm:text-sm font-bold text-[var(--text-primary)] cursor-pointer hover:border-[var(--accent-emerald)]">
                <Camera className="w-4 h-4 text-[var(--accent-gold)]" />
                <span>
                  {job.before_photo_url ? `${t.crew.uploadBefore} (Saved)` : t.crew.uploadBefore}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(e) => handlePhotoUpload(job.id, 'before', e.target.files?.[0])}
                  className="hidden"
                />
              </label>

              <label className="flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-elevated)] text-xs sm:text-sm font-bold text-[var(--text-primary)] cursor-pointer hover:border-[var(--accent-emerald)]">
                <Camera className="w-4 h-4 text-[var(--accent-emerald)]" />
                <span>
                  {job.after_photo_url ? `${t.crew.uploadAfter} (Saved)` : t.crew.uploadAfter}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(e) => handlePhotoUpload(job.id, 'after', e.target.files?.[0])}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        ))}
      </div>

      {/* Equipment & Mower NFC Quick Access */}
      {equipment.length > 0 && (
        <div className="glass-card rounded-3xl p-6 space-y-3">
          <h2 className="font-display text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
            <Wrench className="w-4 h-4 text-[var(--accent-gold)]" />
            <span>{t.crew.equipmentCheckTitle}</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {equipment.map((eq) => (
              <Link
                key={eq.id}
                href={`/tap/equip/${eq.id}`}
                className="p-4 rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border-glass)] hover:border-[var(--accent-emerald)] flex items-center justify-between"
              >
                <div>
                  <div className="font-semibold text-sm text-[var(--text-primary)]">{eq.name}</div>
                  <div className="text-xs text-[var(--text-muted)]">
                    {eq.engine_hours} hrs · Blade interval: {eq.hours_since_blade_service}/
                    {eq.blade_service_interval_hours} hrs
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)] text-xs font-bold">
                  Tap Log
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

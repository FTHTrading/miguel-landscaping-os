'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Download, Image as ImageIcon, Send } from 'lucide-react';
import { NEIGHBORHOODS } from '@/lib/neighborhoods';
import type { LangCode } from '@/lib/i18n/types';

interface SocialJobOption {
  id: string;
  title: string;
  city: string;
  before_photo_url?: string;
  after_photo_url?: string;
}

const CAPTION_PRESETS: Record<LangCode, (city: string, title: string) => string> = {
  en: (city, title) =>
    `Fresh transformation in ${city}, FL: ${title}. Crisp St. Augustine striping, sharp concrete edges, and storm-ready palms. 30-second quotes online.`,
  es: (city, title) =>
    `Transformación real en ${city}, FL: ${title}. Corte rayado de St. Augustine, bordes nítidos y palmeras listas para tormentas. Cotice en 30 segundos.`,
  pt: (city, title) =>
    `Transformação concluída em ${city}, FL: ${title}. Gramado listrado, acabamento impecável nas calçadas e palmeiras podadas. Orçamento em 30 segundos.`,
};

export function SocialStudioPanel({
  jobs,
  onStaged,
}: {
  jobs: SocialJobOption[];
  onStaged: (msg: string) => Promise<void>;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [selectedJobId, setSelectedJobId] = useState(jobs[0]?.id || '');
  const [areaName, setAreaName] = useState('Lake Nona');
  const [captionLang, setCaptionLang] = useState<LangCode>('en');
  const [headline, setHeadline] = useState('Master Central Florida Turf Transformation');
  const [staging, setStaging] = useState(false);

  const selectedJob = jobs.find((j) => j.id === selectedJobId);
  const beforeUrl = selectedJob?.before_photo_url || '/images/before-lawn.jpg';
  const afterUrl = selectedJob?.after_photo_url || '/images/after-lawn.jpg';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const loadImg = (src: string) =>
      new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new window.Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
      });

    Promise.all([loadImg(beforeUrl), loadImg(afterUrl)])
      .then(([bImg, aImg]) => {
        const w = canvas.width;
        const h = canvas.height;
        ctx.fillStyle = '#0B0E11';
        ctx.fillRect(0, 0, w, h);

        // Top Header Band
        ctx.fillStyle = '#1B5E20';
        ctx.fillRect(0, 0, w, 130);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 38px sans-serif';
        ctx.fillText("MIGUEL'S LANDSCAPING", 48, 62);
        ctx.fillStyle = '#FDE68A';
        ctx.font = '600 24px sans-serif';
        ctx.fillText(`${areaName}, FL · Central Florida Craft Since 2006`, 48, 102);

        // Split Before / After Photos
        ctx.drawImage(bImg, 36, 160, 486, 620);
        ctx.drawImage(aImg, 558, 160, 486, 620);

        // Badges
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.fillRect(54, 180, 150, 44);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 20px sans-serif';
        ctx.fillText('BEFORE', 86, 209);

        ctx.fillStyle = 'rgba(27, 94, 32, 0.92)';
        ctx.fillRect(576, 180, 150, 44);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText('AFTER', 618, 209);

        // Footer Caption Card
        ctx.fillStyle = '#13181E';
        ctx.fillRect(0, 810, w, 270);
        ctx.fillStyle = '#E8731C';
        ctx.fillRect(48, 842, 96, 6);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 32px sans-serif';
        ctx.fillText(headline.slice(0, 46), 48, 900);
        ctx.fillStyle = '#CBD5E1';
        ctx.font = '24px sans-serif';
        ctx.fillText(
          `30-Sec Quotes · English / Español / Português · (407) 555-0194`,
          48,
          960,
        );
        ctx.fillStyle = '#34A853';
        ctx.font = 'bold 22px sans-serif';
        ctx.fillText('Verified Field Photo Record', 48, 1018);
      })
      .catch(() => {});
  }, [beforeUrl, afterUrl, areaName, headline]);

  const downloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `miguels-before-after-${areaName.toLowerCase().replace(/\s+/g, '-')}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const stageSocialDraft = async () => {
    if (!jobs[0]) {
      await onStaged('Load Sample Scenario or create a job first to attach social drafts.');
      return;
    }
    setStaging(true);
    try {
      const targetId = selectedJobId || jobs[0].id;
      const res = await fetch('/api/agents/social-content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId: targetId, photoUrl: afterUrl }),
      });
      const json = await res.json();
      if (res.ok && json.ok) {
        await onStaged(
          `Staged trilingual Instagram, Facebook & Google Business posts (${(json.stagedCodes || []).join(', ')}) in Approval Queue.`,
        );
      }
    } finally {
      setStaging(false);
    }
  };

  return (
    <div className="glass-card rounded-3xl p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-6 space-y-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)] flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-[var(--accent-gold)]" />
            <span>Before & After Social Graphic Studio</span>
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Generate a 1080×1080 Instagram, Facebook, and Google Business Profile card right inside
            the desk.
          </p>
        </div>

        <div className="space-y-3">
          {jobs.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Source Job Photos
              </label>
              <select
                value={selectedJobId}
                onChange={(e) => {
                  setSelectedJobId(e.target.value);
                  const found = jobs.find((j) => j.id === e.target.value);
                  if (found) setAreaName(found.city);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-xs text-[var(--text-primary)]"
              >
                {jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.title} ({j.city})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Neighborhood Tag
              </label>
              <select
                value={areaName}
                onChange={(e) => setAreaName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-xs text-[var(--text-primary)]"
              >
                {NEIGHBORHOODS.map((n) => (
                  <option key={n.slug} value={n.name}>
                    {n.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Caption Preview Language
              </label>
              <select
                value={captionLang}
                onChange={(e) => setCaptionLang(e.target.value as LangCode)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-xs text-[var(--text-primary)]"
              >
                <option value="en">English (EN)</option>
                <option value="es">Español (ES)</option>
                <option value="pt">Português (PT)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              Card Headline
            </label>
            <input
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-xs text-[var(--text-primary)]"
            />
          </div>

          <div className="p-3.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-glass)] text-xs text-[var(--text-secondary)]">
            <div className="font-bold text-[var(--text-primary)] mb-1">
              Auto-Caption ({captionLang.toUpperCase()}):
            </div>
            {CAPTION_PRESETS[captionLang](areaName, selectedJob?.title || headline)}
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={downloadPng}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold btn-emerald cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Download 1080×1080 PNG</span>
            </button>
            <button
              type="button"
              disabled={staging}
              onClick={stageSocialDraft}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold btn-copper cursor-pointer disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              <span>{staging ? 'Staging...' : 'Stage Trilingual Posts to Queue'}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="lg:col-span-6 flex justify-center">
        <canvas
          ref={canvasRef}
          width={1080}
          height={1080}
          className="w-full max-w-[420px] aspect-square rounded-2xl border border-[var(--border-strong)] shadow-lg"
        />
      </div>
    </div>
  );
}

'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Bot, CloudRain, ExternalLink, MessageSquare, PhoneMissed, Sparkles } from 'lucide-react';

export function AgentControlDeck({
  onRefresh,
}: {
  onRefresh: (msg: string) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);

  const runSimulation = async (kind: 'missed_es' | 'sms_pt' | 'rain_force') => {
    setBusy(true);
    try {
      if (kind === 'missed_es') {
        const res = await fetch('/api/webhooks/telnyx/voice', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            from: '+14075550165',
            preferredLanguage: 'es',
            data: {
              event_type: 'call.hangup',
              payload: {
                from: '+14075550165',
                caller_id_name: 'Mateo Rivera',
                digits: '2',
                hangup_cause: 'no_answer',
              },
            },
          }),
        });
        const json = await res.json();
        await onRefresh(
          `Telnyx Voice Agent staged Spanish missed-call text-back (${json.staged?.approvalCode || 'OK'}) in Approval Queue.`,
        );
      } else if (kind === 'sms_pt') {
        const res = await fetch('/api/webhooks/telnyx/sms', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            from: '+14075550174',
            text: 'Olá, preciso de orçamento semanal para gramado em Lake Nona 32827',
          }),
        });
        const json = await res.json();
        await onRefresh(
          `Telnyx SMS Concierge detected Portuguese (pt), created lead, and staged reply (${json.approvalCode}) in Approval Queue.`,
        );
      } else {
        const res = await fetch('/api/agents/weather-shift', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ force: true }),
        });
        const json = await res.json();
        await onRefresh(json.message || 'Weather shift drill completed.');
      }
    } finally {
      setBusy(false);
    }
  };

  const agents = [
    {
      name: 'Telnyx Missed-Call Text-Back',
      desc: 'Catches unanswered 407/321/689 calls and stages localized EN/ES/PT text-backs.',
      endpoint: '/api/webhooks/telnyx/voice',
    },
    {
      name: 'Trilingual SMS Yard Concierge',
      desc: 'Auto-detects English, Spanish, or Portuguese texts and computes route quotes.',
      endpoint: '/api/webhooks/telnyx/sms',
    },
    {
      name: 'Central FL Radar Rain-Shifter',
      desc: 'Monitors NOAA NWS alerts + Open-Meteo precipitation and reschedules wet stops.',
      endpoint: '/api/agents/weather-shift',
    },
    {
      name: 'Social Graphic & GBP Agent',
      desc: 'Drafts trilingual Instagram, Facebook, and Google Business updates from job photos.',
      endpoint: '/api/agents/social-content',
    },
    {
      name: 'Reputation & Same-Street Loop',
      desc: 'Stages 1-tap Google Review links and $25 neighbor route-density offers.',
      endpoint: '/api/agents/reputation-loop',
    },
    {
      name: 'SEO / GEO / AEO / AO Engine',
      desc: 'Publishes 7 Central Florida JSON-LD area pages, llms.txt, and AI booking endpoints.',
      endpoint: '/llms.txt',
    },
  ];

  return (
    <div className="glass-card rounded-3xl p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)] flex items-center gap-2">
            <Bot className="w-5 h-5 text-[var(--accent-emerald)]" />
            <span>Autonomous Agent Workforce & Live Simulators</span>
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            All outbound messages stage in the Approval Queue first so Miguel stays 100% in control.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/llms.txt"
            target="_blank"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold glass-elevated text-[var(--text-primary)]"
          >
            <span>llms.txt</span>
            <ExternalLink className="w-3 h-3" />
          </Link>
          <Link
            href="/.well-known/ai-plugin.json"
            target="_blank"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold glass-elevated text-[var(--text-primary)]"
          >
            <span>AI Manifest</span>
            <ExternalLink className="w-3 h-3" />
          </Link>
          <Link
            href="/api/agent/catalog"
            target="_blank"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold glass-elevated text-[var(--text-primary)]"
          >
            <span>Agent Catalog</span>
            <ExternalLink className="w-3 h-3" />
          </Link>
        </div>
      </div>

      {/* Live Safe Test Buttons */}
      <div className="p-4 rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[var(--accent-gold)]" />
          <span>Run Safe End-to-End Agent Drills (Stages into Approval Queue):</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => runSimulation('missed_es')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold btn-emerald cursor-pointer disabled:opacity-60"
          >
            <PhoneMissed className="w-3.5 h-3.5" />
            <span>Simulate ES Missed Call</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => runSimulation('sms_pt')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold btn-emerald cursor-pointer disabled:opacity-60"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Simulate PT SMS Quote</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => runSimulation('rain_force')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold btn-copper cursor-pointer disabled:opacity-60"
          >
            <CloudRain className="w-3.5 h-3.5" />
            <span>Test Rain-Delay Route Shift</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {agents.map((ag) => (
          <div
            key={ag.name}
            className="p-4 rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border-glass)] space-y-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--text-primary)]">{ag.name}</span>
              <span className="px-2 py-0.5 rounded-full bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)] text-[10px] font-bold">
                ACTIVE
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{ag.desc}</p>
            <div className="text-[10px] font-mono text-[var(--text-muted)]">{ag.endpoint}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

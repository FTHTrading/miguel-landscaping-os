'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Bot,
  CheckCircle2,
  CloudRain,
  Database,
  FileText,
  Image as ImageIcon,
  KeyRound,
  LayoutDashboard,
  MapPin,
  Nfc,
  Plus,
  QrCode,
  Rocket,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useApp } from '@/components/providers/AppProviders';
import { formatUsd, toBigIntCents } from '@/lib/money';
import { ConnectionsVaultDrawer } from './ConnectionsVaultDrawer';
import { RouteDispatchBoard } from './RouteDispatchBoard';
import { SocialStudioPanel } from './SocialStudioPanel';
import { NfcPrintKitPanel } from './NfcPrintKitPanel';
import { AgentControlDeck } from './AgentControlDeck';

interface OverviewPayload {
  stats: {
    scheduledCount: number;
    completedCount: number;
    openLeadsCount: number;
    pendingApprovalsCount: number;
    invoicedTotalCents: string;
    crewsCount: number;
    equipmentCount: number;
    hasSampleData: boolean;
  };
  jobs: Array<{
    id: string;
    title: string;
    address: string;
    city: string;
    neighborhood_slug?: string;
    status: string;
    scheduled_date: string;
    scheduled_window?: string;
    price_cents: string;
    before_photo_url?: string;
    after_photo_url?: string;
    crew_name: string | null;
  }>;
  crews: Array<{ id: string; name: string; lead_name: string; truck_label: string; status: string }>;
  leads: Array<{
    id: string;
    name: string;
    phone: string;
    address: string;
    neighborhood_slug: string;
    preferred_language: string;
    estimated_min_cents: string;
    estimated_max_cents: string;
    source: string;
    status?: string;
  }>;
  approvals: Array<{
    id: string;
    approval_code: string;
    channel: string;
    recipient: string;
    language: string;
    subject_or_title: string;
    body_text: string;
    status: string;
    provider_status: string;
  }>;
  nfcTags: Array<{
    id: string;
    tag_type: string;
    label: string;
    deep_link: string;
    tap_count: number;
  }>;
  promo: {
    title_en: string;
    title_es: string;
    title_pt: string;
    cta_en: string;
    cta_es: string;
    cta_pt: string;
    discount_bps: number;
    is_active: number;
  };
  serviceRecordChain: {
    valid: boolean;
    totalRecords: number;
    latestSequence: number;
  };
  weather: {
    rainDelayRecommended: boolean;
    rainDelayReason: string;
    conditionLabel: string;
  };
}

export function AdminCommandCenter() {
  const { t } = useApp();
  const [data, setData] = useState<OverviewPayload | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'routes' | 'nfc' | 'social' | 'agents'>(
    'overview',
  );
  const [vaultOpen, setVaultOpen] = useState(false);
  const [commandInput, setCommandInput] = useState('');
  const [toast, setToast] = useState('');
  const [promoForm, setPromoForm] = useState({
    title_en: '',
    title_es: '',
    title_pt: '',
    cta_en: '',
    cta_es: '',
    cta_pt: '',
    discount_bps: 1500,
    is_active: 1,
  });
  const [newCrew, setNewCrew] = useState({
    name: '',
    leadName: '',
    phone: '',
    truckLabel: '',
  });

  const loadOverview = async () => {
    const res = await fetch('/api/admin/overview');
    const json = (await res.json()) as OverviewPayload;
    setData(json);
    if (json.promo) {
      setPromoForm({
        title_en: json.promo.title_en,
        title_es: json.promo.title_es,
        title_pt: json.promo.title_pt,
        cta_en: json.promo.cta_en,
        cta_es: json.promo.cta_es,
        cta_pt: json.promo.cta_pt,
        discount_bps: json.promo.discount_bps,
        is_active: json.promo.is_active,
      });
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const runSandbox = async (action: 'load' | 'clear') => {
    const res = await fetch('/api/sandbox', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });
    const json = await res.json();
    setToast(json.message || 'Updated.');
    await loadOverview();
  };

  const runWeatherShift = async (force = false) => {
    const res = await fetch('/api/agents/weather-shift', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ force }),
    });
    const json = await res.json();
    setToast(json.message || 'Weather check complete.');
    await loadOverview();
  };

  const decideApproval = async (idOrCode: string, decision: 'approve' | 'reject') => {
    const res = await fetch(`/api/approvals/${encodeURIComponent(idOrCode)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision }),
    });
    const json = await res.json();
    setToast(json.providerStatus || (json.ok ? 'Decision applied.' : 'Not found.'));
    await loadOverview();
  };

  const handleCommandSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const match = /^APPROVE\s+(APR-[A-Z0-9]+)$/i.exec(commandInput.trim());
    if (!match) {
      setToast('Format: APPROVE APR-XXXX');
      return;
    }
    await decideApproval(match[1].toUpperCase(), 'approve');
    setCommandInput('');
  };

  const handleSavePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/promo', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(promoForm),
    });
    if (res.ok) {
      setToast('Live trilingual promo banner updated.');
      await loadOverview();
    }
  };

  const handleCreateCrew = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/crews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newCrew),
    });
    if (res.ok) {
      setNewCrew({ name: '', leadName: '', phone: '', truckLabel: '' });
      setToast('Crew created and NFC badge provisioned.');
      await loadOverview();
    }
  };

  const convertLead = async (leadId: string) => {
    const res = await fetch(`/api/leads/${encodeURIComponent(leadId)}/convert`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ crewId: data?.crews[0]?.id || null }),
    });
    const json = await res.json();
    if (res.ok && json.ok) {
      setToast(`Converted lead to scheduled job (${json.jobId}) and provisioned Gate NFC Tag.`);
      await loadOverview();
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      {/* Top Action Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)]">
            {t.admin.title}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">{t.admin.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setVaultOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm btn-emerald cursor-pointer shadow-sm"
          >
            <KeyRound className="w-4 h-4" />
            <span>{t.admin.connectionsBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => runWeatherShift(false)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm btn-copper cursor-pointer shadow-sm"
          >
            <CloudRain className="w-4 h-4" />
            <span>{t.admin.runWeatherShiftBtn}</span>
          </button>

          {!data?.stats.hasSampleData ? (
            <button
              type="button"
              onClick={() => runSandbox('load')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm glass-elevated text-[var(--text-primary)] cursor-pointer"
            >
              <Database className="w-4 h-4 text-[var(--accent-emerald)]" />
              <span>{t.admin.loadSandboxBtn}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => runSandbox('clear')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm glass-elevated text-[var(--text-primary)] cursor-pointer"
            >
              <Trash2 className="w-4 h-4 text-[var(--accent-gold)]" />
              <span>{t.admin.clearSandboxBtn}</span>
            </button>
          )}
        </div>
      </div>

      {toast && (
        <div className="glass-card rounded-2xl p-4 border-[var(--accent-emerald)] text-sm font-semibold text-[var(--text-primary)] flex items-center justify-between">
          <span>{toast}</span>
          <button
            type="button"
            onClick={() => setToast('')}
            className="text-xs underline text-[var(--text-muted)] cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* KPI Strip */}
      {data && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="glass-card rounded-2xl p-5">
            <div className="text-xs font-semibold text-[var(--text-muted)]">{t.admin.kpiScheduled}</div>
            <div className="font-display text-3xl font-bold text-[var(--text-primary)] mt-1">
              {data.stats.scheduledCount}
            </div>
          </div>
          <div className="glass-card rounded-2xl p-5">
            <div className="text-xs font-semibold text-[var(--text-muted)]">{t.admin.kpiCompleted}</div>
            <div className="font-display text-3xl font-bold text-[var(--accent-emerald)] mt-1">
              {data.stats.completedCount}
            </div>
          </div>
          <div className="glass-card rounded-2xl p-5">
            <div className="text-xs font-semibold text-[var(--text-muted)]">{t.admin.kpiLeads}</div>
            <div className="font-display text-3xl font-bold text-[var(--text-primary)] mt-1">
              {data.stats.openLeadsCount}
            </div>
          </div>
          <div className="glass-card rounded-2xl p-5">
            <div className="text-xs font-semibold text-[var(--text-muted)]">{t.admin.kpiApprovals}</div>
            <div className="font-display text-3xl font-bold text-[var(--accent-gold)] mt-1">
              {data.stats.pendingApprovalsCount}
            </div>
          </div>
          <div className="glass-card rounded-2xl p-5 col-span-2 lg:col-span-1">
            <div className="text-xs font-semibold text-[var(--text-muted)]">{t.admin.kpiRevenue}</div>
            <div className="font-display text-3xl font-bold text-[var(--text-primary)] mt-1">
              {formatUsd(toBigIntCents(data.stats.invoicedTotalCents))}
            </div>
          </div>
        </div>
      )}

      {/* Power Suite Tab Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'overview' as const, label: 'Overview & Queue', icon: LayoutDashboard },
            { id: 'routes' as const, label: 'Route Dispatch Map', icon: MapPin },
            { id: 'nfc' as const, label: 'NFC & QR Print Kit', icon: QrCode },
            { id: 'social' as const, label: 'Social Graphic Studio', icon: ImageIcon },
            { id: 'agents' as const, label: 'Autonomous Agents', icon: Bot },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  activeTab === tab.id
                    ? 'btn-emerald shadow-sm'
                    : 'glass-elevated text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/downloads"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold glass-elevated text-[var(--accent-emerald)] hover:border-[var(--accent-emerald)]"
          >
            <FileText className="w-4 h-4" />
            <span>Fillable PDFs</span>
          </Link>
          <Link
            href="/setup"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold glass-elevated text-[var(--accent-gold)] hover:border-[var(--accent-gold)]"
          >
            <Rocket className="w-4 h-4" />
            <span>White-Label Setup Wizard</span>
          </Link>
        </div>
      </div>

      {activeTab === 'routes' && data && (
        <RouteDispatchBoard jobs={data.jobs} crews={data.crews} onCreated={loadOverview} />
      )}

      {activeTab === 'nfc' && data && <NfcPrintKitPanel tags={data.nfcTags} />}

      {activeTab === 'social' && data && (
        <SocialStudioPanel
          jobs={data.jobs}
          onStaged={async (msg) => {
            setToast(msg);
            await loadOverview();
          }}
        />
      )}

      {activeTab === 'agents' && (
        <AgentControlDeck
          onRefresh={async (msg) => {
            setToast(msg);
            await loadOverview();
          }}
        />
      )}

      {/* Main Split: Outbound Approval Queue + Promo/Weather Controls */}
      {activeTab === 'overview' && (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-6">
          {/* Approval Queue */}
          <div className="glass-card rounded-3xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl font-bold text-[var(--text-primary)] flex items-center gap-2">
                <Send className="w-5 h-5 text-[var(--accent-gold)]" />
                <span>{t.admin.approvalsTitle}</span>
              </h2>
              {data && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-emerald)]">
                  <ShieldCheck className="w-4 h-4" />
                  <span>
                    {t.portal.verifiedBadge} ({data.serviceRecordChain.totalRecords})
                  </span>
                </span>
              )}
            </div>

            <form onSubmit={handleCommandSubmit} className="flex gap-2">
              <input
                value={commandInput}
                onChange={(e) => setCommandInput(e.target.value)}
                placeholder={t.admin.approveCommandPlaceholder}
                className="flex-1 px-3.5 py-2 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-xs sm:text-sm font-mono text-[var(--text-primary)]"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs sm:text-sm font-bold btn-emerald cursor-pointer"
              >
                {t.admin.approveCommandBtn}
              </button>
            </form>

            <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
              {!data || data.approvals.length === 0 ? (
                <p className="text-sm text-[var(--text-muted)]">
                  No outbound SMS, voice, or social drafts queued yet.
                </p>
              ) : (
                data.approvals.map((apr) => (
                  <div
                    key={apr.id}
                    className="p-4 rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border-glass)] space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] font-mono text-xs font-bold">
                          {apr.approval_code}
                        </span>
                        <span className="text-xs font-bold uppercase text-[var(--text-muted)]">
                          {apr.channel} · {apr.language.toUpperCase()}
                        </span>
                      </div>
                      <span className="text-[11px] font-bold uppercase text-[var(--text-secondary)]">
                        {apr.status.replace('_', ' ')}
                      </span>
                    </div>

                    <div className="text-sm font-bold text-[var(--text-primary)]">
                      {apr.subject_or_title} → {apr.recipient}
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      {apr.body_text}
                    </p>
                    {apr.provider_status && (
                      <div className="text-[11px] text-[var(--accent-emerald)] font-semibold">
                        {apr.provider_status}
                      </div>
                    )}

                    {apr.status === 'pending_approval' && (
                      <div className="flex gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => decideApproval(apr.approval_code, 'approve')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold btn-emerald cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{t.admin.approveBtn}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => decideApproval(apr.approval_code, 'reject')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold glass-elevated text-[var(--text-secondary)] cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>{t.admin.rejectBtn}</span>
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Leads & Scheduled Routes */}
          <div className="glass-card rounded-3xl p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
              Incoming Leads & Active Route Stops
            </h2>
            <div className="space-y-2.5">
              {data?.leads.slice(0, 5).map((lead) => (
                <div
                  key={lead.id}
                  className="p-3.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-glass)] flex flex-wrap items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-semibold text-sm text-[var(--text-primary)]">
                      {lead.name} ({lead.preferred_language.toUpperCase()}) · {lead.phone}
                    </div>
                    <div className="text-xs text-[var(--text-muted)]">
                      {lead.address} · {lead.neighborhood_slug} · {lead.source}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="text-xs font-bold text-[var(--accent-emerald)]">
                      {formatUsd(toBigIntCents(lead.estimated_min_cents))}–
                      {formatUsd(toBigIntCents(lead.estimated_max_cents))}
                    </div>
                    <a
                      href={`/api/pdfs/proposal?leadId=${encodeURIComponent(lead.id)}`}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-bold glass-card text-[var(--text-primary)]"
                    >
                      PDF Proposal
                    </a>
                    {lead.status !== 'converted' ? (
                      <button
                        type="button"
                        onClick={() => convertLead(lead.id)}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold btn-emerald cursor-pointer"
                      >
                        Convert to Job
                      </button>
                    ) : (
                      <span className="px-2 py-0.5 rounded-md bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)] text-[10px] font-bold uppercase">
                        Converted
                      </span>
                    )}
                  </div>
                </div>
              ))}
              {(!data || data.leads.length === 0) && (
                <p className="text-xs text-[var(--text-muted)]">
                  Submit a quote on the home page or test Telnyx SMS webhook to see leads here.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Promo Editor, Crews & NFC Provisioning */}
        <div className="lg:col-span-5 space-y-6">
          <form onSubmit={handleSavePromo} className="glass-card rounded-3xl p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[var(--accent-gold)]" />
              <span>{t.admin.promoEditorTitle}</span>
            </h2>
            <div>
              <label className="block text-[11px] font-bold text-[var(--text-muted)] mb-1">
                English Banner Copy
              </label>
              <input
                value={promoForm.title_en}
                onChange={(e) => setPromoForm((p) => ({ ...p, title_en: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-xs text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[var(--text-muted)] mb-1">
                Spanish Banner Copy
              </label>
              <input
                value={promoForm.title_es}
                onChange={(e) => setPromoForm((p) => ({ ...p, title_es: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-xs text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[var(--text-muted)] mb-1">
                Portuguese Banner Copy
              </label>
              <input
                value={promoForm.title_pt}
                onChange={(e) => setPromoForm((p) => ({ ...p, title_pt: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-xs text-[var(--text-primary)]"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl text-xs font-bold btn-emerald cursor-pointer"
            >
              {t.admin.savePromoBtn}
            </button>
          </form>

          {/* Provision Crew + NFC Tag */}
          <form onSubmit={handleCreateCrew} className="glass-card rounded-3xl p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
              <Plus className="w-4 h-4 text-[var(--accent-emerald)]" />
              <span>Add Crew & Auto-Issue NFC Badge</span>
            </h2>
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                placeholder="Crew Name"
                value={newCrew.name}
                onChange={(e) => setNewCrew((c) => ({ ...c, name: e.target.value }))}
                className="px-3 py-2 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-xs text-[var(--text-primary)]"
              />
              <input
                required
                placeholder="Lead Name"
                value={newCrew.leadName}
                onChange={(e) => setNewCrew((c) => ({ ...c, leadName: e.target.value }))}
                className="px-3 py-2 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-xs text-[var(--text-primary)]"
              />
              <input
                required
                placeholder="Phone (+1407...)"
                value={newCrew.phone}
                onChange={(e) => setNewCrew((c) => ({ ...c, phone: e.target.value }))}
                className="px-3 py-2 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-xs text-[var(--text-primary)]"
              />
              <input
                required
                placeholder="Truck (F-250 #02)"
                value={newCrew.truckLabel}
                onChange={(e) => setNewCrew((c) => ({ ...c, truckLabel: e.target.value }))}
                className="px-3 py-2 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-xs text-[var(--text-primary)]"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl text-xs font-bold btn-copper cursor-pointer"
            >
              Provision Crew + NFC Tag
            </button>
          </form>

          {/* NFC Provisioning Registry */}
          <div className="glass-card rounded-3xl p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
              <Nfc className="w-4 h-4 text-[var(--accent-gold)]" />
              <span>{t.admin.nfcTagsTitle}</span>
            </h2>
            <div className="space-y-2">
              {data?.nfcTags.map((tag) => (
                <div
                  key={tag.id}
                  className="p-3 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-glass)] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                      {tag.label}
                    </div>
                    <div className="text-[11px] font-mono text-[var(--text-muted)] truncate">
                      {tag.deep_link} · {tag.tap_count} taps
                    </div>
                  </div>
                  <Link
                    href={tag.deep_link}
                    className="px-2.5 py-1 rounded-lg bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)] text-xs font-bold shrink-0"
                  >
                    Open Tap
                  </Link>
                </div>
              ))}
              {(!data || data.nfcTags.length === 0) && (
                <p className="text-xs text-[var(--text-muted)]">
                  No NFC tags provisioned yet. Add a crew or load the Sample Scenario above.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
      )}

      <ConnectionsVaultDrawer open={vaultOpen} onClose={() => setVaultOpen(false)} />
    </div>
  );
}

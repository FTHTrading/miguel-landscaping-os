'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, KeyRound, Loader2, Shield, X, AlertCircle } from 'lucide-react';
import { useApp } from '@/components/providers/AppProviders';

interface VaultConnection {
  providerKey: 'telnyx' | 'stripe' | 'google' | 'social_meta' | 'weather_ai';
  displayName: string;
  category: string;
  isConfigured: boolean;
  maskedPreview: Record<string, string>;
  lastTestedAt: string | null;
  lastTestStatus: string;
  lastTestMessage: string;
}

const PROVIDER_FIELDS: Record<
  VaultConnection['providerKey'],
  Array<{ key: string; label: string; placeholder: string; secret?: boolean }>
> = {
  telnyx: [
    { key: 'apiKey', label: 'Telnyx API v2 Key', placeholder: 'KEY019...', secret: true },
    { key: 'fromNumber', label: 'Local 407/321/689 Phone Number', placeholder: '+14075550194' },
    { key: 'messagingProfileId', label: 'Messaging Profile ID', placeholder: '40018a...' },
    { key: 'sipConnectionId', label: 'Voice / SIP Connection ID', placeholder: '198422...' },
  ],
  stripe: [
    { key: 'publishableKey', label: 'Stripe Publishable Key', placeholder: 'pk_live_...' },
    { key: 'secretKey', label: 'Stripe Secret Key', placeholder: 'sk_live_...', secret: true },
    { key: 'webhookSecret', label: 'Webhook Signing Secret', placeholder: 'whsec_...', secret: true },
  ],
  google: [
    { key: 'mapsApiKey', label: 'Google Maps & Places API Key', placeholder: 'AIza...', secret: true },
    { key: 'gbpLocationId', label: 'Google Business Profile Location ID', placeholder: 'locations/...' },
    { key: 'gaMeasurementId', label: 'Google Analytics 4 ID', placeholder: 'G-XXXXXXXXXX' },
  ],
  social_meta: [
    { key: 'metaAccessToken', label: 'Meta Graph Access Token', placeholder: 'EAAG...', secret: true },
    { key: 'instagramBusinessId', label: 'Instagram Business Account ID', placeholder: '178414...' },
    { key: 'facebookPageId', label: 'Facebook Page ID', placeholder: '104928...' },
  ],
  weather_ai: [
    { key: 'openWeatherApiKey', label: 'OpenWeather API Key (Optional over NOAA)', placeholder: 'owm_...', secret: true },
    { key: 'geminiApiKey', label: 'Gemini AI Studio Key', placeholder: 'AIza...', secret: true },
    { key: 'openAiApiKey', label: 'OpenAI Key (Optional Caption Assist)', placeholder: 'sk-...', secret: true },
  ],
};

export function ConnectionsVaultDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useApp();
  const [connections, setConnections] = useState<VaultConnection[]>([]);
  const [activeKey, setActiveKey] = useState<VaultConnection['providerKey']>('telnyx');
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState('');

  const loadConnections = async () => {
    const res = await fetch('/api/vault');
    const json = await res.json();
    setConnections(json.connections || []);
  };

  useEffect(() => {
    if (open) {
      loadConnections();
      setFormValues({});
      setBanner('');
    }
  }, [open]);

  if (!open) return null;

  const activeConn = connections.find((c) => c.providerKey === activeKey);
  const fields = PROVIDER_FIELDS[activeKey];

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setBanner('');
    try {
      const res = await fetch('/api/vault', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ providerKey: activeKey, payload: formValues }),
      });
      const json = await res.json();
      if (res.ok && json.ok) {
        setConnections(json.connections);
        setFormValues({});
        setBanner('Credentials encrypted and saved to the Vault.');
      } else {
        setBanner(json.error || 'Failed to save.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleTest = async () => {
    setBusy(true);
    setBanner('');
    try {
      const res = await fetch('/api/vault/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ providerKey: activeKey }),
      });
      const json = await res.json();
      setBanner(json.message || 'Check complete.');
      await loadConnections();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
      <div className="w-full max-w-2xl h-full overflow-y-auto glass-elevated border-l border-[var(--border-strong)] p-6 sm:p-8 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--accent-gold)]">
              <KeyRound className="w-3.5 h-3.5" />
              <span>Plug-and-Play API Vault</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-[var(--text-primary)] mt-1">
              {t.admin.vaultTitle}
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1">{t.admin.vaultSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl border border-[var(--border-strong)] text-[var(--text-primary)] cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Provider Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {connections.map((conn) => (
            <button
              key={conn.providerKey}
              type="button"
              onClick={() => {
                setActiveKey(conn.providerKey);
                setFormValues({});
                setBanner('');
              }}
              className={`p-3 rounded-xl text-left border transition cursor-pointer ${
                activeKey === conn.providerKey
                  ? 'border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)]'
                  : 'border-[var(--border-glass)] bg-[var(--surface-glass)]'
              }`}
            >
              <div className="text-[11px] font-bold uppercase text-[var(--text-muted)]">
                {conn.category}
              </div>
              <div className="text-xs font-bold text-[var(--text-primary)] truncate mt-0.5">
                {conn.displayName}
              </div>
              <div className="mt-1.5 text-[11px] font-semibold">
                {conn.isConfigured ? (
                  <span className="text-[var(--accent-emerald)]">Configured</span>
                ) : (
                  <span className="text-[var(--text-muted)]">Not Set</span>
                )}
              </div>
            </button>
          ))}
        </div>

        {activeConn && (
          <div className="glass-card rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-glass)]">
              <div>
                <h3 className="font-display font-bold text-lg text-[var(--text-primary)]">
                  {activeConn.displayName}
                </h3>
                <div className="text-xs text-[var(--text-muted)]">
                  Status: <strong className="uppercase">{activeConn.lastTestStatus}</strong> —{' '}
                  {activeConn.lastTestMessage}
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--accent-emerald)]">
                <Shield className="w-3.5 h-3.5" />
                <span>AES-256-GCM Encrypted</span>
              </span>
            </div>

            {Object.keys(activeConn.maskedPreview).length > 0 && (
              <div className="p-3 rounded-xl bg-[var(--surface-muted)] text-xs space-y-1">
                <div className="font-bold text-[var(--text-secondary)]">Saved Credentials:</div>
                {Object.entries(activeConn.maskedPreview).map(([k, v]) => (
                  <div key={k} className="flex justify-between font-mono text-[11px]">
                    <span className="text-[var(--text-muted)]">{k}</span>
                    <span className="text-[var(--text-primary)]">{v}</span>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-3">
              {fields.map((f) => (
                <div key={f.key}>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                    {f.label}
                  </label>
                  <input
                    type={f.secret ? 'password' : 'text'}
                    value={formValues[f.key] || ''}
                    onChange={(e) =>
                      setFormValues((prev) => ({ ...prev, [f.key]: e.target.value }))
                    }
                    placeholder={activeConn.maskedPreview[f.key] || f.placeholder}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-sm text-[var(--text-primary)] font-mono"
                  />
                </div>
              ))}

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm btn-emerald cursor-pointer inline-flex items-center gap-2 disabled:opacity-60"
                >
                  {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{t.admin.saveKeysBtn}</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleTest}
                  className="px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm btn-copper cursor-pointer inline-flex items-center gap-2 disabled:opacity-60"
                >
                  <span>{t.admin.testConnectionBtn}</span>
                </button>
              </div>
            </form>

            {banner && (
              <div className="p-3 rounded-xl bg-[var(--surface-muted)] border border-[var(--border-strong)] flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                {banner.toLowerCase().includes('error') || banner.toLowerCase().includes('failed') || banner.toLowerCase().includes('missing') ? (
                  <AlertCircle className="w-4 h-4 text-[var(--accent-gold)] shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-[var(--accent-emerald)] shrink-0" />
                )}
                <span>{banner}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

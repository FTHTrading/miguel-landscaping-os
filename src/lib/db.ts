import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { Pool } from 'pg';
import { maskSecret, encryptSecretJson, decryptSecretJson } from './crypto';

export interface DbAdapter {
  kind: 'postgres' | 'sqlite';
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  execute(sql: string, params?: unknown[]): Promise<void>;
}

let adapterInstance: DbAdapter | null = null;
let initPromise: Promise<void> | null = null;

function convertPlaceholders(sql: string): string {
  let idx = 0;
  return sql.replace(/\?/g, () => `$${++idx}`);
}

async function createAdapter(): Promise<DbAdapter> {
  const dbUrl = process.env.DATABASE_URL?.trim();
  if (dbUrl && (dbUrl.startsWith('postgres://') || dbUrl.startsWith('postgresql://'))) {
    const pool = new Pool({ connectionString: dbUrl });
    return {
      kind: 'postgres',
      async query<T>(sql: string, params: unknown[] = []): Promise<T[]> {
        const res = await pool.query(convertPlaceholders(sql), params);
        return res.rows as T[];
      },
      async execute(sql: string, params: unknown[] = []): Promise<void> {
        await pool.query(convertPlaceholders(sql), params);
      },
    };
  }

  // Dynamic require avoids bundler static resolution of node:sqlite
  const nodeRequire = eval('require') as NodeRequire;
  const { DatabaseSync } = nodeRequire('node:sqlite') as typeof import('node:sqlite');
  const dataDir = path.join(process.cwd(), 'data');
  fs.mkdirSync(dataDir, { recursive: true });
  const sqlitePath = path.join(dataDir, 'miguel-os.sqlite');
  const db = new DatabaseSync(sqlitePath);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

  return {
    kind: 'sqlite',
    async query<T>(sql: string, params: unknown[] = []): Promise<T[]> {
      const stmt = db.prepare(sql);
      const rows = stmt.all(...(params as (string | number | null | bigint)[]));
      return rows.map((row) => ({ ...row })) as T[];
    },
    async execute(sql: string, params: unknown[] = []): Promise<void> {
      const stmt = db.prepare(sql);
      stmt.run(...(params as (string | number | null | bigint)[]));
    },
  };
}

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS clients (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    preferred_language TEXT NOT NULL DEFAULT 'en',
    referral_code TEXT NOT NULL UNIQUE,
    is_sample INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS properties (
    id TEXT PRIMARY KEY,
    client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    address TEXT NOT NULL,
    city TEXT NOT NULL,
    zip TEXT NOT NULL,
    neighborhood_slug TEXT NOT NULL,
    lot_sqft INTEGER NOT NULL DEFAULT 8500,
    turf_type TEXT NOT NULL DEFAULT 'St. Augustine Floratam',
    gate_code TEXT DEFAULT '',
    notes TEXT DEFAULT '',
    is_sample INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS crews (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    lead_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    preferred_language TEXT NOT NULL DEFAULT 'es',
    truck_label TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'clocked_out',
    last_clock_in_at TEXT,
    last_lat TEXT,
    last_lng TEXT,
    is_sample INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS equipment (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    serial_number TEXT NOT NULL,
    engine_hours INTEGER NOT NULL DEFAULT 0,
    blade_service_interval_hours INTEGER NOT NULL DEFAULT 25,
    hours_since_blade_service INTEGER NOT NULL DEFAULT 0,
    fuel_checked INTEGER NOT NULL DEFAULT 1,
    oil_checked INTEGER NOT NULL DEFAULT 1,
    assigned_crew_id TEXT REFERENCES crews(id) ON DELETE SET NULL,
    status TEXT NOT NULL DEFAULT 'ready',
    last_serviced_at TEXT,
    is_sample INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS equipment_logs (
    id TEXT PRIMARY KEY,
    equipment_id TEXT NOT NULL REFERENCES equipment(id) ON DELETE CASCADE,
    crew_id TEXT REFERENCES crews(id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    engine_hours_at_log INTEGER NOT NULL DEFAULT 0,
    fuel_checked INTEGER NOT NULL DEFAULT 1,
    oil_checked INTEGER NOT NULL DEFAULT 1,
    blade_sharpened INTEGER NOT NULL DEFAULT 0,
    notes TEXT DEFAULT '',
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS routes (
    id TEXT PRIMARY KEY,
    crew_id TEXT NOT NULL REFERENCES crews(id) ON DELETE CASCADE,
    route_date TEXT NOT NULL,
    neighborhood_slug TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'planned',
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS jobs (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    crew_id TEXT REFERENCES crews(id) ON DELETE SET NULL,
    route_id TEXT REFERENCES routes(id) ON DELETE SET NULL,
    service_type TEXT NOT NULL,
    title TEXT NOT NULL,
    scheduled_date TEXT NOT NULL,
    scheduled_window TEXT NOT NULL DEFAULT '08:00 - 11:00',
    status TEXT NOT NULL DEFAULT 'scheduled',
    price_cents BIGINT NOT NULL,
    before_photo_url TEXT DEFAULT '',
    after_photo_url TEXT DEFAULT '',
    notes TEXT DEFAULT '',
    completed_at TEXT,
    is_sample INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS nfc_tags (
    id TEXT PRIMARY KEY,
    tag_type TEXT NOT NULL,
    target_id TEXT NOT NULL,
    label TEXT NOT NULL,
    deep_link TEXT NOT NULL,
    tap_count INTEGER NOT NULL DEFAULT 0,
    last_tapped_at TEXT,
    is_sample INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS nfc_events (
    id TEXT PRIMARY KEY,
    tag_id TEXT NOT NULL REFERENCES nfc_tags(id) ON DELETE CASCADE,
    tag_type TEXT NOT NULL,
    action TEXT NOT NULL,
    actor_label TEXT NOT NULL,
    lat TEXT DEFAULT '',
    lng TEXT DEFAULT '',
    metadata_json TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS leads (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT DEFAULT '',
    address TEXT NOT NULL,
    neighborhood_slug TEXT NOT NULL,
    service_type TEXT NOT NULL,
    lot_size_tier TEXT NOT NULL DEFAULT 'standard',
    preferred_language TEXT NOT NULL DEFAULT 'en',
    estimated_min_cents BIGINT NOT NULL,
    estimated_max_cents BIGINT NOT NULL,
    photo_url TEXT DEFAULT '',
    source TEXT NOT NULL DEFAULT 'web_quote',
    status TEXT NOT NULL DEFAULT 'new',
    notes TEXT DEFAULT '',
    is_sample INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS invoices (
    id TEXT PRIMARY KEY,
    job_id TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
    client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    invoice_number TEXT NOT NULL UNIQUE,
    subtotal_cents BIGINT NOT NULL,
    discount_cents BIGINT NOT NULL DEFAULT 0,
    tax_cents BIGINT NOT NULL DEFAULT 0,
    tip_cents BIGINT NOT NULL DEFAULT 0,
    total_cents BIGINT NOT NULL,
    status TEXT NOT NULL DEFAULT 'open',
    stripe_session_id TEXT DEFAULT '',
    paid_at TEXT,
    is_sample INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS outbound_approvals (
    id TEXT PRIMARY KEY,
    approval_code TEXT NOT NULL UNIQUE,
    channel TEXT NOT NULL,
    recipient TEXT NOT NULL,
    language TEXT NOT NULL DEFAULT 'en',
    subject_or_title TEXT NOT NULL,
    body_text TEXT NOT NULL,
    media_url TEXT DEFAULT '',
    related_entity_type TEXT DEFAULT '',
    related_entity_id TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'pending_approval',
    provider_status TEXT DEFAULT '',
    decided_at TEXT,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS promo_banners (
    id TEXT PRIMARY KEY,
    title_en TEXT NOT NULL,
    title_es TEXT NOT NULL,
    title_pt TEXT NOT NULL,
    cta_en TEXT NOT NULL,
    cta_es TEXT NOT NULL,
    cta_pt TEXT NOT NULL,
    discount_bps INTEGER NOT NULL DEFAULT 1500,
    is_active INTEGER NOT NULL DEFAULT 1,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS vault_connections (
    provider_key TEXT PRIMARY KEY,
    display_name TEXT NOT NULL,
    category TEXT NOT NULL,
    encrypted_payload TEXT DEFAULT '',
    masked_preview_json TEXT NOT NULL DEFAULT '{}',
    is_configured INTEGER NOT NULL DEFAULT 0,
    last_tested_at TEXT,
    last_test_status TEXT DEFAULT 'untested',
    last_test_message TEXT DEFAULT '',
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS provenance_records (
    sequence_num INTEGER PRIMARY KEY,
    id TEXT NOT NULL UNIQUE,
    event_type TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    payload_digest TEXT NOT NULL,
    prev_digest TEXT NOT NULL,
    record_digest TEXT NOT NULL,
    signature_hex TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS brand_settings (
    id TEXT PRIMARY KEY,
    company_name TEXT NOT NULL,
    heritage_badge TEXT NOT NULL,
    primary_city TEXT NOT NULL,
    service_area TEXT NOT NULL,
    phone_display TEXT NOT NULL,
    default_language TEXT NOT NULL DEFAULT 'en',
    accent_preset TEXT NOT NULL DEFAULT 'emerald',
    updated_at TEXT NOT NULL
  )`,
];

const DEFAULT_VAULT_SLOTS = [
  { key: 'telnyx', name: 'Telnyx Voice & SMS Hub', category: 'Telephony' },
  { key: 'stripe', name: 'Stripe Direct Payments', category: 'Payments' },
  { key: 'google', name: 'Google Business Profile & Maps', category: 'Google Ecosystem' },
  { key: 'social_meta', name: 'Instagram & Facebook Graph', category: 'Social Media' },
  { key: 'weather_ai', name: 'OpenWeather & AI Studio Keys', category: 'Weather & AI' },
];

export async function getDb(): Promise<DbAdapter> {
  if (!adapterInstance) {
    adapterInstance = await createAdapter();
  }
  if (!initPromise) {
    initPromise = (async () => {
      for (const stmt of SCHEMA_STATEMENTS) {
        await adapterInstance!.execute(stmt);
      }
      const now = new Date().toISOString();

      const promos = await adapterInstance!.query<{ id: string }>(
        'SELECT id FROM promo_banners WHERE id = ?',
        ['seasonal-active'],
      );
      if (promos.length === 0) {
        await adapterInstance!.execute(
          `INSERT INTO promo_banners (id, title_en, title_es, title_pt, cta_en, cta_es, cta_pt, discount_bps, is_active, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            'seasonal-active',
            'Hurricane Season Palm & Limb Prep — 15% Off Across St. Cloud & Greater Orlando',
            'Especial Temporada de Huracanes: 15% de Descuento en Poda de Palmeras y Ramas',
            'Especial Temporada de Furacões: 15% de Desconto em Poda de Palmeiras e Galhos',
            'Claim 15% Quote',
            'Solicitar 15% Off',
            'Garantir 15% Off',
            1500,
            1,
            now,
          ],
        );
      }

      for (const slot of DEFAULT_VAULT_SLOTS) {
        const existing = await adapterInstance!.query<{ provider_key: string }>(
          'SELECT provider_key FROM vault_connections WHERE provider_key = ?',
          [slot.key],
        );
        if (existing.length === 0) {
          await adapterInstance!.execute(
            `INSERT INTO vault_connections (provider_key, display_name, category, encrypted_payload, masked_preview_json, is_configured, last_test_status, last_test_message, updated_at)
             VALUES (?, ?, ?, '', '{}', 0, 'untested', 'Not configured yet', ?)`,
            [slot.key, slot.name, slot.category, now],
          );
        }
      }

      const brandRows = await adapterInstance!.query<{ id: string }>(
        'SELECT id FROM brand_settings WHERE id = ?',
        ['primary'],
      );
      if (brandRows.length === 0) {
        await adapterInstance!.execute(
          `INSERT INTO brand_settings (id, company_name, heritage_badge, primary_city, service_area, phone_display, default_language, accent_preset, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            'primary',
            "Miguel's Landscaping",
            'Central Florida Craft Since 2006',
            'St. Cloud & Greater Orlando, FL',
            'Osceola & Orange Counties, FL',
            '(407) 555-0194',
            'en',
            'emerald',
            now,
          ],
        );
      }
    })();
  }
  await initPromise;
  return adapterInstance;
}

export function newId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}

export function newApprovalCode(): string {
  return `APR-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
}

export async function saveVaultSecret(
  providerKey: string,
  payload: Record<string, string>,
): Promise<void> {
  const db = await getDb();
  const masked: Record<string, string> = {};
  let hasAnyValue = false;
  for (const [k, v] of Object.entries(payload)) {
    const trimmed = v.trim();
    if (trimmed) {
      hasAnyValue = true;
      const isPublic =
        k.toLowerCase().includes('number') ||
        k.toLowerCase().includes('id') ||
        k.toLowerCase().includes('profile') ||
        k.toLowerCase().includes('publishable');
      masked[k] = isPublic ? trimmed : maskSecret(trimmed);
    }
  }
  const encrypted = hasAnyValue ? encryptSecretJson(payload) : '';
  await db.execute(
    `UPDATE vault_connections
     SET encrypted_payload = ?, masked_preview_json = ?, is_configured = ?, last_test_status = ?, last_test_message = ?, updated_at = ?
     WHERE provider_key = ?`,
    [
      encrypted,
      JSON.stringify(masked),
      hasAnyValue ? 1 : 0,
      hasAnyValue ? 'saved' : 'untested',
      hasAnyValue ? 'Credentials encrypted and saved. Click Test Connection to verify.' : 'Cleared',
      new Date().toISOString(),
      providerKey,
    ],
  );
}

export async function readVaultSecret(providerKey: string): Promise<Record<string, string>> {
  const db = await getDb();
  const rows = await db.query<{ encrypted_payload: string; is_configured: number }>(
    'SELECT encrypted_payload, is_configured FROM vault_connections WHERE provider_key = ?',
    [providerKey],
  );
  if (rows.length === 0 || !rows[0].is_configured || !rows[0].encrypted_payload) {
    return {};
  }
  return decryptSecretJson(rows[0].encrypted_payload);
}

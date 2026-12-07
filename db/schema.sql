-- Miguel's Landscaping Operating System — PostgreSQL Schema
-- All financial values are stored strictly as BIGINT integer cents (100 = $1.00).

CREATE TABLE IF NOT EXISTS clients (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  preferred_language TEXT NOT NULL DEFAULT 'en',
  referral_code TEXT NOT NULL UNIQUE,
  is_sample INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS properties (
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
);

CREATE TABLE IF NOT EXISTS crews (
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
);

CREATE TABLE IF NOT EXISTS equipment (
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
);

CREATE TABLE IF NOT EXISTS equipment_logs (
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
);

CREATE TABLE IF NOT EXISTS routes (
  id TEXT PRIMARY KEY,
  crew_id TEXT NOT NULL REFERENCES crews(id) ON DELETE CASCADE,
  route_date TEXT NOT NULL,
  neighborhood_slug TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'planned',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS jobs (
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
);

CREATE TABLE IF NOT EXISTS nfc_tags (
  id TEXT PRIMARY KEY,
  tag_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  label TEXT NOT NULL,
  deep_link TEXT NOT NULL,
  tap_count INTEGER NOT NULL DEFAULT 0,
  last_tapped_at TEXT,
  is_sample INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS nfc_events (
  id TEXT PRIMARY KEY,
  tag_id TEXT NOT NULL REFERENCES nfc_tags(id) ON DELETE CASCADE,
  tag_type TEXT NOT NULL,
  action TEXT NOT NULL,
  actor_label TEXT NOT NULL,
  lat TEXT DEFAULT '',
  lng TEXT DEFAULT '',
  metadata_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS leads (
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
);

CREATE TABLE IF NOT EXISTS invoices (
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
);

CREATE TABLE IF NOT EXISTS outbound_approvals (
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
);

CREATE TABLE IF NOT EXISTS promo_banners (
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
);

CREATE TABLE IF NOT EXISTS vault_connections (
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
);

CREATE TABLE IF NOT EXISTS provenance_records (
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
);

CREATE TABLE IF NOT EXISTS brand_settings (
  id TEXT PRIMARY KEY,
  company_name TEXT NOT NULL,
  heritage_badge TEXT NOT NULL,
  primary_city TEXT NOT NULL,
  service_area TEXT NOT NULL,
  phone_display TEXT NOT NULL,
  default_language TEXT NOT NULL DEFAULT 'en',
  accent_preset TEXT NOT NULL DEFAULT 'emerald',
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_jobs_scheduled_date ON jobs(scheduled_date);
CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);
CREATE INDEX IF NOT EXISTS idx_approvals_status ON outbound_approvals(status);
CREATE INDEX IF NOT EXISTS idx_nfc_events_tag_id ON nfc_events(tag_id);
CREATE INDEX IF NOT EXISTS idx_leads_created_at ON leads(created_at);

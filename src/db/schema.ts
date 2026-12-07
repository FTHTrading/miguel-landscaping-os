import { pgTable, text, integer, bigint, index } from 'drizzle-orm/pg-core';

export const clients = pgTable('clients', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  phone: text('phone').notNull(),
  preferredLanguage: text('preferred_language').notNull().default('en'),
  referralCode: text('referral_code').notNull().unique(),
  isSample: integer('is_sample').notNull().default(0),
  createdAt: text('created_at').notNull(),
});

export const properties = pgTable('properties', {
  id: text('id').primaryKey(),
  clientId: text('client_id')
    .notNull()
    .references(() => clients.id, { onDelete: 'cascade' }),
  address: text('address').notNull(),
  city: text('city').notNull(),
  zip: text('zip').notNull(),
  neighborhoodSlug: text('neighborhood_slug').notNull(),
  lotSqft: integer('lot_sqft').notNull().default(8500),
  turfType: text('turf_type').notNull().default('St. Augustine Floratam'),
  gateCode: text('gate_code').default(''),
  notes: text('notes').default(''),
  isSample: integer('is_sample').notNull().default(0),
  createdAt: text('created_at').notNull(),
});

export const crews = pgTable('crews', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  leadName: text('lead_name').notNull(),
  phone: text('phone').notNull(),
  preferredLanguage: text('preferred_language').notNull().default('es'),
  truckLabel: text('truck_label').notNull(),
  status: text('status').notNull().default('clocked_out'),
  lastClockInAt: text('last_clock_in_at'),
  lastLat: text('last_lat'),
  lastLng: text('last_lng'),
  isSample: integer('is_sample').notNull().default(0),
  createdAt: text('created_at').notNull(),
});

export const equipment = pgTable('equipment', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  serialNumber: text('serial_number').notNull(),
  engineHours: integer('engine_hours').notNull().default(0),
  bladeServiceIntervalHours: integer('blade_service_interval_hours').notNull().default(25),
  hoursSinceBladeService: integer('hours_since_blade_service').notNull().default(0),
  fuelChecked: integer('fuel_checked').notNull().default(1),
  oilChecked: integer('oil_checked').notNull().default(1),
  assignedCrewId: text('assigned_crew_id').references(() => crews.id, { onDelete: 'set null' }),
  status: text('status').notNull().default('ready'),
  lastServicedAt: text('last_serviced_at'),
  isSample: integer('is_sample').notNull().default(0),
  createdAt: text('created_at').notNull(),
});

export const equipmentLogs = pgTable('equipment_logs', {
  id: text('id').primaryKey(),
  equipmentId: text('equipment_id')
    .notNull()
    .references(() => equipment.id, { onDelete: 'cascade' }),
  crewId: text('crew_id').references(() => crews.id, { onDelete: 'set null' }),
  action: text('action').notNull(),
  engineHoursAtLog: integer('engine_hours_at_log').notNull().default(0),
  fuelChecked: integer('fuel_checked').notNull().default(1),
  oilChecked: integer('oil_checked').notNull().default(1),
  bladeSharpened: integer('blade_sharpened').notNull().default(0),
  notes: text('notes').default(''),
  createdAt: text('created_at').notNull(),
});

export const routes = pgTable('routes', {
  id: text('id').primaryKey(),
  crewId: text('crew_id')
    .notNull()
    .references(() => crews.id, { onDelete: 'cascade' }),
  routeDate: text('route_date').notNull(),
  neighborhoodSlug: text('neighborhood_slug').notNull(),
  status: text('status').notNull().default('planned'),
  createdAt: text('created_at').notNull(),
});

export const jobs = pgTable(
  'jobs',
  {
    id: text('id').primaryKey(),
    propertyId: text('property_id')
      .notNull()
      .references(() => properties.id, { onDelete: 'cascade' }),
    clientId: text('client_id')
      .notNull()
      .references(() => clients.id, { onDelete: 'cascade' }),
    crewId: text('crew_id').references(() => crews.id, { onDelete: 'set null' }),
    routeId: text('route_id').references(() => routes.id, { onDelete: 'set null' }),
    serviceType: text('service_type').notNull(),
    title: text('title').notNull(),
    scheduledDate: text('scheduled_date').notNull(),
    scheduledWindow: text('scheduled_window').notNull().default('08:00 - 11:00'),
    status: text('status').notNull().default('scheduled'),
    priceCents: bigint('price_cents', { mode: 'bigint' }).notNull(),
    beforePhotoUrl: text('before_photo_url').default(''),
    afterPhotoUrl: text('after_photo_url').default(''),
    notes: text('notes').default(''),
    completedAt: text('completed_at'),
    isSample: integer('is_sample').notNull().default(0),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    index('idx_jobs_scheduled_date').on(table.scheduledDate),
    index('idx_jobs_status').on(table.status),
  ],
);

export const nfcTags = pgTable('nfc_tags', {
  id: text('id').primaryKey(),
  tagType: text('tag_type').notNull(),
  targetId: text('target_id').notNull(),
  label: text('label').notNull(),
  deepLink: text('deep_link').notNull(),
  tapCount: integer('tap_count').notNull().default(0),
  lastTappedAt: text('last_tapped_at'),
  isSample: integer('is_sample').notNull().default(0),
  createdAt: text('created_at').notNull(),
});

export const nfcEvents = pgTable(
  'nfc_events',
  {
    id: text('id').primaryKey(),
    tagId: text('tag_id')
      .notNull()
      .references(() => nfcTags.id, { onDelete: 'cascade' }),
    tagType: text('tag_type').notNull(),
    action: text('action').notNull(),
    actorLabel: text('actor_label').notNull(),
    lat: text('lat').default(''),
    lng: text('lng').default(''),
    metadataJson: text('metadata_json').notNull().default('{}'),
    createdAt: text('created_at').notNull(),
  },
  (table) => [index('idx_nfc_events_tag_id').on(table.tagId)],
);

export const leads = pgTable(
  'leads',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    phone: text('phone').notNull(),
    email: text('email').default(''),
    address: text('address').notNull(),
    neighborhoodSlug: text('neighborhood_slug').notNull(),
    serviceType: text('service_type').notNull(),
    lotSizeTier: text('lot_size_tier').notNull().default('standard'),
    preferredLanguage: text('preferred_language').notNull().default('en'),
    estimatedMinCents: bigint('estimated_min_cents', { mode: 'bigint' }).notNull(),
    estimatedMaxCents: bigint('estimated_max_cents', { mode: 'bigint' }).notNull(),
    photoUrl: text('photo_url').default(''),
    source: text('source').notNull().default('web_quote'),
    status: text('status').notNull().default('new'),
    notes: text('notes').default(''),
    isSample: integer('is_sample').notNull().default(0),
    createdAt: text('created_at').notNull(),
  },
  (table) => [index('idx_leads_created_at').on(table.createdAt)],
);

export const invoices = pgTable('invoices', {
  id: text('id').primaryKey(),
  jobId: text('job_id')
    .notNull()
    .references(() => jobs.id, { onDelete: 'cascade' }),
  clientId: text('client_id')
    .notNull()
    .references(() => clients.id, { onDelete: 'cascade' }),
  invoiceNumber: text('invoice_number').notNull().unique(),
  subtotalCents: bigint('subtotal_cents', { mode: 'bigint' }).notNull(),
  discountCents: bigint('discount_cents', { mode: 'bigint' }).notNull().default(0n),
  taxCents: bigint('tax_cents', { mode: 'bigint' }).notNull().default(0n),
  tipCents: bigint('tip_cents', { mode: 'bigint' }).notNull().default(0n),
  totalCents: bigint('total_cents', { mode: 'bigint' }).notNull(),
  status: text('status').notNull().default('open'),
  stripeSessionId: text('stripe_session_id').default(''),
  paidAt: text('paid_at'),
  isSample: integer('is_sample').notNull().default(0),
  createdAt: text('created_at').notNull(),
});

export const outboundApprovals = pgTable(
  'outbound_approvals',
  {
    id: text('id').primaryKey(),
    approvalCode: text('approval_code').notNull().unique(),
    channel: text('channel').notNull(),
    recipient: text('recipient').notNull(),
    language: text('language').notNull().default('en'),
    subjectOrTitle: text('subject_or_title').notNull(),
    bodyText: text('body_text').notNull(),
    mediaUrl: text('media_url').default(''),
    relatedEntityType: text('related_entity_type').default(''),
    relatedEntityId: text('related_entity_id').default(''),
    status: text('status').notNull().default('pending_approval'),
    providerStatus: text('provider_status').default(''),
    decidedAt: text('decided_at'),
    createdAt: text('created_at').notNull(),
  },
  (table) => [index('idx_approvals_status').on(table.status)],
);

export const promoBanners = pgTable('promo_banners', {
  id: text('id').primaryKey(),
  titleEn: text('title_en').notNull(),
  titleEs: text('title_es').notNull(),
  titlePt: text('title_pt').notNull(),
  ctaEn: text('cta_en').notNull(),
  ctaEs: text('cta_es').notNull(),
  ctaPt: text('cta_pt').notNull(),
  discountBps: integer('discount_bps').notNull().default(1500),
  isActive: integer('is_active').notNull().default(1),
  updatedAt: text('updated_at').notNull(),
});

export const vaultConnections = pgTable('vault_connections', {
  providerKey: text('provider_key').primaryKey(),
  displayName: text('display_name').notNull(),
  category: text('category').notNull(),
  encryptedPayload: text('encrypted_payload').default(''),
  maskedPreviewJson: text('masked_preview_json').notNull().default('{}'),
  isConfigured: integer('is_configured').notNull().default(0),
  lastTestedAt: text('last_tested_at'),
  lastTestStatus: text('last_test_status').default('untested'),
  lastTestMessage: text('last_test_message').default(''),
  updatedAt: text('updated_at').notNull(),
});

export const provenanceRecords = pgTable('provenance_records', {
  sequenceNum: integer('sequence_num').primaryKey(),
  id: text('id').notNull().unique(),
  eventType: text('event_type').notNull(),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id').notNull(),
  payloadDigest: text('payload_digest').notNull(),
  prevDigest: text('prev_digest').notNull(),
  recordDigest: text('record_digest').notNull(),
  signatureHex: text('signature_hex').notNull(),
  createdAt: text('created_at').notNull(),
});

export const brandSettings = pgTable('brand_settings', {
  id: text('id').primaryKey(),
  companyName: text('company_name').notNull(),
  heritageBadge: text('heritage_badge').notNull(),
  primaryCity: text('primary_city').notNull(),
  serviceArea: text('service_area').notNull(),
  phoneDisplay: text('phone_display').notNull(),
  defaultLanguage: text('default_language').notNull().default('en'),
  accentPreset: text('accent_preset').notNull().default('emerald'),
  updatedAt: text('updated_at').notNull(),
});

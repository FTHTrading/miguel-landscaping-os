import { getDb, newApprovalCode, newId } from './db';
import { appendProvenanceRecord } from './provenance';
import { calculateInvoiceTotals, formatUsdCompact, toBigIntCents } from './money';
import { estimateQuoteCents, getNeighborhoodBySlug, getServiceById } from './neighborhoods';

export interface PromoBannerRecord {
  id: string;
  title_en: string;
  title_es: string;
  title_pt: string;
  cta_en: string;
  cta_es: string;
  cta_pt: string;
  discount_bps: number;
  is_active: number;
  updated_at: string;
}

export interface JobView {
  id: string;
  property_id: string;
  client_id: string;
  crew_id: string | null;
  service_type: string;
  title: string;
  scheduled_date: string;
  scheduled_window: string;
  status: string;
  price_cents: string;
  before_photo_url: string;
  after_photo_url: string;
  notes: string;
  completed_at: string | null;
  client_name: string;
  client_phone: string;
  client_language: string;
  address: string;
  city: string;
  zip: string;
  neighborhood_slug: string;
  crew_name: string | null;
}

export async function getActivePromo(): Promise<PromoBannerRecord> {
  const db = await getDb();
  const rows = await db.query<PromoBannerRecord>(
    'SELECT * FROM promo_banners WHERE id = ? LIMIT 1',
    ['seasonal-active'],
  );
  return rows[0];
}

export async function updatePromo(data: {
  title_en: string;
  title_es: string;
  title_pt: string;
  cta_en: string;
  cta_es: string;
  cta_pt: string;
  discount_bps: number;
  is_active: number;
}): Promise<PromoBannerRecord> {
  const db = await getDb();
  const now = new Date().toISOString();
  await db.execute(
    `UPDATE promo_banners
     SET title_en = ?, title_es = ?, title_pt = ?, cta_en = ?, cta_es = ?, cta_pt = ?, discount_bps = ?, is_active = ?, updated_at = ?
     WHERE id = ?`,
    [
      data.title_en,
      data.title_es,
      data.title_pt,
      data.cta_en,
      data.cta_es,
      data.cta_pt,
      data.discount_bps,
      data.is_active,
      now,
      'seasonal-active',
    ],
  );
  return getActivePromo();
}

export async function listCrews() {
  const db = await getDb();
  return db.query<{
    id: string;
    name: string;
    lead_name: string;
    phone: string;
    preferred_language: string;
    truck_label: string;
    status: string;
    last_clock_in_at: string | null;
    last_lat: string | null;
    last_lng: string | null;
    created_at: string;
  }>('SELECT * FROM crews ORDER BY created_at ASC');
}

export async function createCrew(input: {
  name: string;
  leadName: string;
  phone: string;
  preferredLanguage?: string;
  truckLabel: string;
  isSample?: number;
  customId?: string;
}) {
  const db = await getDb();
  const id = input.customId || newId('crew');
  const now = new Date().toISOString();
  await db.execute(
    `INSERT INTO crews (id, name, lead_name, phone, preferred_language, truck_label, status, is_sample, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 'clocked_out', ?, ?)`,
    [
      id,
      input.name,
      input.leadName,
      input.phone,
      input.preferredLanguage || 'es',
      input.truckLabel,
      input.isSample || 0,
      now,
    ],
  );

  const tagId = id.replace(/^crew_/, '');
  await db.execute(
    `INSERT INTO nfc_tags (id, tag_type, target_id, label, deep_link, is_sample, created_at)
     VALUES (?, 'crew', ?, ?, ?, ?, ?)`,
    [
      `crew-${tagId}`,
      id,
      `${input.name} (${input.truckLabel})`,
      `/tap/crew/${id}`,
      input.isSample || 0,
      now,
    ],
  );

  await appendProvenanceRecord('crew_provisioned', 'crew', id, {
    name: input.name,
    truckLabel: input.truckLabel,
  });

  return { id, tagId: `crew-${tagId}` };
}

export async function listEquipment() {
  const db = await getDb();
  return db.query<{
    id: string;
    name: string;
    category: string;
    serial_number: string;
    engine_hours: number;
    blade_service_interval_hours: number;
    hours_since_blade_service: number;
    fuel_checked: number;
    oil_checked: number;
    assigned_crew_id: string | null;
    status: string;
    last_serviced_at: string | null;
    created_at: string;
  }>('SELECT * FROM equipment ORDER BY created_at ASC');
}

export async function createEquipment(input: {
  name: string;
  category: string;
  serialNumber: string;
  engineHours?: number;
  assignedCrewId?: string | null;
  isSample?: number;
  customId?: string;
}) {
  const db = await getDb();
  const id = input.customId || newId('equip');
  const now = new Date().toISOString();
  await db.execute(
    `INSERT INTO equipment (id, name, category, serial_number, engine_hours, assigned_crew_id, status, last_serviced_at, is_sample, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 'ready', ?, ?, ?)`,
    [
      id,
      input.name,
      input.category,
      input.serialNumber,
      input.engineHours || 0,
      input.assignedCrewId || null,
      now,
      input.isSample || 0,
      now,
    ],
  );

  const tagSuffix = id.replace(/^equip_/, '');
  await db.execute(
    `INSERT INTO nfc_tags (id, tag_type, target_id, label, deep_link, is_sample, created_at)
     VALUES (?, 'equip', ?, ?, ?, ?, ?)`,
    [
      `equip-${tagSuffix}`,
      id,
      input.name,
      `/tap/equip/${id}`,
      input.isSample || 0,
      now,
    ],
  );

  return { id };
}

export async function listJobs(): Promise<JobView[]> {
  const db = await getDb();
  const rows = await db.query<
    Omit<JobView, 'price_cents'> & { price_cents: number | string | bigint }
  >(
    `SELECT j.*, c.name AS client_name, c.phone AS client_phone, c.preferred_language AS client_language,
            p.address, p.city, p.zip, p.neighborhood_slug, cr.name AS crew_name
     FROM jobs j
     JOIN clients c ON c.id = j.client_id
     JOIN properties p ON p.id = j.property_id
     LEFT JOIN crews cr ON cr.id = j.crew_id
     ORDER BY j.scheduled_date ASC, j.created_at DESC`,
  );
  return rows.map((r) => ({
    ...r,
    price_cents: String(r.price_cents),
  }));
}

export async function createJob(input: {
  propertyId: string;
  clientId: string;
  crewId?: string | null;
  serviceType: string;
  title: string;
  scheduledDate: string;
  scheduledWindow?: string;
  priceCents: bigint;
  notes?: string;
  isSample?: number;
  customId?: string;
}) {
  const db = await getDb();
  const id = input.customId || newId('job');
  const now = new Date().toISOString();
  await db.execute(
    `INSERT INTO jobs (id, property_id, client_id, crew_id, service_type, title, scheduled_date, scheduled_window, status, price_cents, notes, is_sample, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'scheduled', ?, ?, ?, ?)`,
    [
      id,
      input.propertyId,
      input.clientId,
      input.crewId || null,
      input.serviceType,
      input.title,
      input.scheduledDate,
      input.scheduledWindow || '09:00 - 11:30',
      input.priceCents.toString(),
      input.notes || '',
      input.isSample || 0,
      now,
    ],
  );

  await appendProvenanceRecord('job_scheduled', 'job', id, {
    serviceType: input.serviceType,
    priceCents: input.priceCents.toString(),
    scheduledDate: input.scheduledDate,
  });

  return { id };
}

export async function listLeads() {
  const db = await getDb();
  const rows = await db.query<Record<string, unknown>>(
    'SELECT * FROM leads ORDER BY created_at DESC LIMIT 100',
  );
  return rows.map((r) => ({
    ...r,
    estimated_min_cents: String(r.estimated_min_cents),
    estimated_max_cents: String(r.estimated_max_cents),
  }));
}

export async function createLeadAndStageSms(input: {
  name: string;
  phone: string;
  email?: string;
  address: string;
  neighborhoodSlug: string;
  serviceType: string;
  lotSizeTier: 'compact' | 'standard' | 'estate' | 'acreage';
  preferredLanguage: 'en' | 'es' | 'pt';
  photoUrl?: string;
  source?: string;
  notes?: string;
  isSample?: number;
}) {
  const db = await getDb();
  const id = newId('lead');
  const now = new Date().toISOString();
  const { minCents, maxCents } = estimateQuoteCents(input.serviceType, input.lotSizeTier);
  const svc = getServiceById(input.serviceType);
  const area = getNeighborhoodBySlug(input.neighborhoodSlug);

  await db.execute(
    `INSERT INTO leads (id, name, phone, email, address, neighborhood_slug, service_type, lot_size_tier, preferred_language, estimated_min_cents, estimated_max_cents, photo_url, source, status, notes, is_sample, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?, ?, ?)`,
    [
      id,
      input.name,
      input.phone,
      input.email || '',
      input.address,
      input.neighborhoodSlug,
      input.serviceType,
      input.lotSizeTier,
      input.preferredLanguage,
      minCents.toString(),
      maxCents.toString(),
      input.photoUrl || '',
      input.source || 'web_quote',
      input.notes || '',
      input.isSample || 0,
      now,
    ],
  );

  await appendProvenanceRecord('lead_quote_created', 'lead', id, {
    neighborhood: input.neighborhoodSlug,
    serviceType: input.serviceType,
    minCents: minCents.toString(),
    maxCents: maxCents.toString(),
  });

  const rangeStr = `${formatUsdCompact(minCents)}–${formatUsdCompact(maxCents)}`;
  const areaName = area?.name || 'Central Florida';
  const svcName = svc.name[input.preferredLanguage];

  const smsTemplates: Record<'en' | 'es' | 'pt', string> = {
    en: `Hi ${input.name}! Miguel's Landscaping received your ${svcName} request in ${areaName} (${input.address}). Est. range: ${rangeStr}. Reply with your best gate time or call (407) 555-0194.`,
    es: `Hola ${input.name}! Miguel's Landscaping recibió su solicitud de ${svcName} en ${areaName} (${input.address}). Rango est.: ${rangeStr}. Responda con su mejor horario.`,
    pt: `Olá ${input.name}! A equipe do Miguel recebeu seu pedido de ${svcName} em ${areaName} (${input.address}). Faixa est.: ${rangeStr}. Responda com o melhor horário.`,
  };

  const approvalCode = newApprovalCode();
  const approvalId = newId('apr');
  await db.execute(
    `INSERT INTO outbound_approvals (id, approval_code, channel, recipient, language, subject_or_title, body_text, media_url, related_entity_type, related_entity_id, status, created_at)
     VALUES (?, ?, 'sms', ?, ?, ?, ?, ?, 'lead', ?, 'pending_approval', ?)`,
    [
      approvalId,
      approvalCode,
      input.phone,
      input.preferredLanguage,
      `Instant Quote Confirmation (${areaName})`,
      smsTemplates[input.preferredLanguage],
      input.photoUrl || '',
      id,
      now,
    ],
  );

  return {
    id,
    estimatedMinCents: minCents.toString(),
    estimatedMaxCents: maxCents.toString(),
    approvalCode,
  };
}

export async function listInvoices() {
  const db = await getDb();
  const rows = await db.query<Record<string, unknown>>(
    `SELECT i.*, c.name AS client_name, c.email AS client_email, j.title AS job_title
     FROM invoices i
     JOIN clients c ON c.id = i.client_id
     JOIN jobs j ON j.id = i.job_id
     ORDER BY i.created_at DESC`,
  );
  return rows.map((r) => ({
    ...r,
    subtotal_cents: String(r.subtotal_cents),
    discount_cents: String(r.discount_cents),
    tax_cents: String(r.tax_cents),
    tip_cents: String(r.tip_cents),
    total_cents: String(r.total_cents),
  }));
}

export async function createInvoiceForJob(jobId: string, discountCents = 0n, tipCents = 0n) {
  const db = await getDb();
  const existing = await db.query<{ id: string }>('SELECT id FROM invoices WHERE job_id = ?', [
    jobId,
  ]);
  if (existing.length > 0) return existing[0].id;

  const jobRows = await db.query<{ id: string; client_id: string; price_cents: string | number; is_sample: number }>(
    'SELECT id, client_id, price_cents, is_sample FROM jobs WHERE id = ?',
    [jobId],
  );
  if (jobRows.length === 0) throw new Error('Job not found');
  const job = jobRows[0];
  const subtotal = toBigIntCents(job.price_cents);
  const totals = calculateInvoiceTotals(subtotal, discountCents, 0n, tipCents);

  const id = newId('inv');
  const num = `ML-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const now = new Date().toISOString();

  await db.execute(
    `INSERT INTO invoices (id, job_id, client_id, invoice_number, subtotal_cents, discount_cents, tax_cents, tip_cents, total_cents, status, is_sample, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?, ?)`,
    [
      id,
      job.id,
      job.client_id,
      num,
      totals.subtotalCents.toString(),
      totals.discountCents.toString(),
      totals.taxCents.toString(),
      totals.tipCents.toString(),
      totals.totalCents.toString(),
      job.is_sample || 0,
      now,
    ],
  );

  await appendProvenanceRecord('invoice_issued', 'invoice', id, {
    jobId: job.id,
    totalCents: totals.totalCents.toString(),
  });

  return id;
}

export async function listNfcTags() {
  const db = await getDb();
  return db.query<{
    id: string;
    tag_type: string;
    target_id: string;
    label: string;
    deep_link: string;
    tap_count: number;
    last_tapped_at: string | null;
    created_at: string;
  }>('SELECT * FROM nfc_tags ORDER BY tag_type ASC, created_at DESC');
}

export async function listApprovals() {
  const db = await getDb();
  return db.query<{
    id: string;
    approval_code: string;
    channel: string;
    recipient: string;
    language: string;
    subject_or_title: string;
    body_text: string;
    media_url: string;
    related_entity_type: string;
    related_entity_id: string;
    status: string;
    provider_status: string;
    decided_at: string | null;
    created_at: string;
  }>('SELECT * FROM outbound_approvals ORDER BY created_at DESC LIMIT 100');
}

export async function getDashboardStats() {
  const db = await getDb();
  const [jobsList, leadsList, approvalsList, invoicesList, crewsList, equipmentList] =
    await Promise.all([
      listJobs(),
      listLeads(),
      listApprovals(),
      listInvoices(),
      listCrews(),
      listEquipment(),
    ]);

  const scheduledCount = jobsList.filter(
    (j) => j.status === 'scheduled' || j.status === 'en_route' || j.status === 'in_progress',
  ).length;
  const completedCount = jobsList.filter((j) => j.status === 'completed').length;
  const pendingApprovals = approvalsList.filter((a) => a.status === 'pending_approval').length;

  let invoicedTotalCents = 0n;
  for (const inv of invoicesList) {
    invoicedTotalCents += toBigIntCents(inv.total_cents as string);
  }

  return {
    scheduledCount,
    completedCount,
    openLeadsCount: leadsList.length,
    pendingApprovalsCount: pendingApprovals,
    invoicedTotalCents: invoicedTotalCents.toString(),
    crewsCount: crewsList.length,
    equipmentCount: equipmentList.length,
    hasSampleData: jobsList.some((j) => (j as unknown as { is_sample?: number }).is_sample === 1),
  };
}

export async function clearSampleScenario() {
  const db = await getDb();
  await db.execute("DELETE FROM outbound_approvals WHERE related_entity_id LIKE '%demo%'");
  await db.execute('DELETE FROM nfc_tags WHERE is_sample = 1');
  await db.execute('DELETE FROM invoices WHERE is_sample = 1');
  await db.execute('DELETE FROM jobs WHERE is_sample = 1');
  await db.execute('DELETE FROM leads WHERE is_sample = 1');
  await db.execute('DELETE FROM equipment WHERE is_sample = 1');
  await db.execute('DELETE FROM crews WHERE is_sample = 1');
  await db.execute('DELETE FROM properties WHERE is_sample = 1');
  await db.execute('DELETE FROM clients WHERE is_sample = 1');
}

export async function loadSampleScenario() {
  await clearSampleScenario();
  const db = await getDb();
  const now = new Date().toISOString();
  const today = now.slice(0, 10);

  // Sample Client + Property
  await db.execute(
    `INSERT INTO clients (id, name, email, phone, preferred_language, referral_code, is_sample, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 1, ?)`,
    [
      'client_demo_01',
      'Elena Ramirez',
      'elena.ramirez@example.com',
      '+14075550142',
      'es',
      'STCLOUD-ELENA25',
      now,
    ],
  );
  await db.execute(
    `INSERT INTO clients (id, name, email, phone, preferred_language, referral_code, is_sample, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 1, ?)`,
    [
      'client_demo_02',
      'Marcus & Clara Silva',
      'silva.lakenona@example.com',
      '+14075550188',
      'pt',
      'LAKENONA-SILVA25',
      now,
    ],
  );

  await db.execute(
    `INSERT INTO properties (id, client_id, address, city, zip, neighborhood_slug, lot_sqft, turf_type, gate_code, notes, is_sample, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
    [
      'prop_demo_01',
      'client_demo_01',
      '1420 Lakeshore Blvd',
      'St. Cloud',
      '34769',
      'st-cloud',
      9800,
      'St. Augustine Floratam',
      '#4421',
      'Lakefront gate on left side; dogs indoors on Tuesdays.',
      now,
    ],
  );
  await db.execute(
    `INSERT INTO properties (id, client_id, address, city, zip, neighborhood_slug, lot_sqft, turf_type, gate_code, notes, is_sample, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
    [
      'prop_demo_02',
      'client_demo_02',
      '9318 Tavistock Lakes Blvd',
      'Lake Nona',
      '32827',
      'lake-nona',
      11500,
      'Empire Zoysia',
      'HOA-889',
      'Maintain 2.5" Zoysia cut; blow travertine pool deck.',
      now,
    ],
  );

  await createCrew({
    customId: 'crew_demo_01',
    name: 'Osceola Alpha Crew',
    leadName: 'Carlos Mendez',
    phone: '+14075550111',
    preferredLanguage: 'es',
    truckLabel: 'Ford F-250 #01',
    isSample: 1,
  });

  await createEquipment({
    customId: 'equip_demo_01',
    name: 'Scag Turf Tiger II 61"',
    category: 'Zero-Turn Mower',
    serialNumber: 'STT61V-89412',
    engineHours: 342,
    assignedCrewId: 'crew_demo_01',
    isSample: 1,
  });

  await createJob({
    customId: 'job_demo_01',
    propertyId: 'prop_demo_01',
    clientId: 'client_demo_01',
    crewId: 'crew_demo_01',
    serviceType: 'weekly_lawn_care',
    title: 'Weekly St. Augustine Cut & Lakefront Edge',
    scheduledDate: today,
    scheduledWindow: '08:30 - 10:00',
    priceCents: 6500n,
    notes: 'Sample test stop in St. Cloud.',
    isSample: 1,
  });

  await createJob({
    customId: 'job_demo_02',
    propertyId: 'prop_demo_02',
    clientId: 'client_demo_02',
    crewId: 'crew_demo_01',
    serviceType: 'palm_hurricane_trim',
    title: 'Roebelenii Palm Canopy & Zoysia Detail',
    scheduledDate: today,
    scheduledWindow: '13:30 - 15:30',
    priceCents: 22500n,
    notes: 'Sample test stop in Lake Nona.',
    isSample: 1,
  });

  // Attach sample verified photos to job_demo_02 and mark completed + invoice
  await db.execute(
    `UPDATE jobs SET status = 'completed', before_photo_url = '/images/before-lawn.svg', after_photo_url = '/images/after-lawn.svg', completed_at = ? WHERE id = ?`,
    [now, 'job_demo_02'],
  );
  await createInvoiceForJob('job_demo_02', 0n, 1500n);

  // Yard Sign NFC Tag
  await db.execute(
    `INSERT INTO nfc_tags (id, tag_type, target_id, label, deep_link, is_sample, created_at)
     VALUES (?, 'yard', ?, ?, ?, 1, ?)`,
    [
      'yard-stcloud-01',
      'prop_demo_01',
      'St. Cloud Lakeshore Yard Sign #01',
      '/tap/yard/prop_demo_01',
      now,
    ],
  );

  // Stage 1 sample approval item
  await db.execute(
    `INSERT INTO outbound_approvals (id, approval_code, channel, recipient, language, subject_or_title, body_text, media_url, related_entity_type, related_entity_id, status, created_at)
     VALUES (?, ?, 'social_instagram', 'Instagram @miguelslandscapingfl', 'es', ?, ?, '/images/after-lawn.svg', 'job', 'job_demo_02', 'pending_approval', ?)`,
    [
      newId('apr'),
      newApprovalCode(),
      'Lake Nona Palm & Zoysia Transformation',
      'Acabado impecable hoy en Lake Nona (32827). Palmeras Roebelenii podadas y césped Zoysia nivelado. Cotice su visita en 30 segundos en nuestro sitio. #LakeNona #OrlandoLandscaping #StCloudFL',
      now,
    ],
  );
}

export interface BrandSettingsRecord {
  id: string;
  company_name: string;
  heritage_badge: string;
  primary_city: string;
  service_area: string;
  phone_display: string;
  default_language: 'en' | 'es' | 'pt';
  accent_preset: 'emerald' | 'coastal' | 'copper';
  updated_at: string;
}

export async function getBrandSettings(): Promise<BrandSettingsRecord> {
  const db = await getDb();
  const rows = await db.query<BrandSettingsRecord>(
    'SELECT * FROM brand_settings WHERE id = ? LIMIT 1',
    ['primary'],
  );
  return rows[0];
}

export async function updateBrandSettings(input: {
  company_name: string;
  heritage_badge: string;
  primary_city: string;
  service_area: string;
  phone_display: string;
  default_language: 'en' | 'es' | 'pt';
  accent_preset: 'emerald' | 'coastal' | 'copper';
}): Promise<BrandSettingsRecord> {
  const db = await getDb();
  const now = new Date().toISOString();
  await db.execute(
    `UPDATE brand_settings
     SET company_name = ?, heritage_badge = ?, primary_city = ?, service_area = ?, phone_display = ?, default_language = ?, accent_preset = ?, updated_at = ?
     WHERE id = ?`,
    [
      input.company_name,
      input.heritage_badge,
      input.primary_city,
      input.service_area,
      input.phone_display,
      input.default_language,
      input.accent_preset,
      now,
      'primary',
    ],
  );
  return getBrandSettings();
}

export async function createQuickClientAndJob(input: {
  clientName: string;
  phone: string;
  email?: string;
  preferredLanguage?: 'en' | 'es' | 'pt';
  address: string;
  neighborhoodSlug: string;
  serviceType: string;
  title: string;
  scheduledDate: string;
  scheduledWindow?: string;
  priceCents: bigint;
  crewId?: string | null;
}) {
  const db = await getDb();
  const now = new Date().toISOString();
  const clientId = newId('cli');
  const propertyId = newId('prop');
  const area = getNeighborhoodBySlug(input.neighborhoodSlug);
  const referralCode = `${(area?.name || 'FL').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 8)}-${clientId.slice(-4).toUpperCase()}`;

  await db.execute(
    `INSERT INTO clients (id, name, email, phone, preferred_language, referral_code, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      clientId,
      input.clientName,
      input.email || '',
      input.phone,
      input.preferredLanguage || 'en',
      referralCode,
      now,
    ],
  );

  await db.execute(
    `INSERT INTO properties (id, client_id, address, city, zip, neighborhood_slug, turf_type, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 'St. Augustine Floratam', ?)`,
    [
      propertyId,
      clientId,
      input.address,
      area?.name || 'St. Cloud',
      area?.zipCodes[0] || '34769',
      input.neighborhoodSlug,
      now,
    ],
  );

  const jobRes = await createJob({
    propertyId,
    clientId,
    crewId: input.crewId || null,
    serviceType: input.serviceType,
    title: input.title,
    scheduledDate: input.scheduledDate,
    scheduledWindow: input.scheduledWindow || '09:00 - 11:30',
    priceCents: input.priceCents,
  });

  const tagId = newId('yard');
  const deepLink = `/tap/yard/${propertyId}`;
  await db.execute(
    `INSERT INTO nfc_tags (id, tag_type, target_id, label, deep_link, created_at)
     VALUES (?, 'yard', ?, ?, ?, ?)`,
    [tagId, propertyId, `${input.address} Gate Tag`, deepLink, now],
  );

  return { clientId, propertyId, jobId: jobRes.id, tagId, deepLink };
}

export async function convertLeadToJobAndClient(
  leadId: string,
  crewId: string | null = null,
  scheduledDate?: string,
) {
  const db = await getDb();
  const rows = await db.query<{
    id: string;
    name: string;
    phone: string;
    email: string;
    address: string;
    neighborhood_slug: string;
    service_type: string;
    preferred_language: string;
    estimated_min_cents: string | number;
    status: string;
  }>('SELECT * FROM leads WHERE id = ? LIMIT 1', [leadId]);

  if (rows.length === 0) {
    throw new Error('Lead not found');
  }
  const lead = rows[0];
  const svc = getServiceById(lead.service_type);
  const lang: 'en' | 'es' | 'pt' =
    lead.preferred_language === 'es' || lead.preferred_language === 'pt'
      ? lead.preferred_language
      : 'en';
  const targetDate = scheduledDate || new Date(Date.now() + 86400000).toISOString().slice(0, 10);

  const created = await createQuickClientAndJob({
    clientName: lead.name,
    phone: lead.phone,
    email: lead.email || '',
    preferredLanguage: lang,
    address: lead.address,
    neighborhoodSlug: lead.neighborhood_slug,
    serviceType: lead.service_type,
    title: svc.name.en,
    scheduledDate: targetDate,
    priceCents: toBigIntCents(lead.estimated_min_cents),
    crewId,
  });

  await db.execute("UPDATE leads SET status = 'converted' WHERE id = ?", [leadId]);
  await appendProvenanceRecord('lead_converted_to_job', 'lead', leadId, created);
  return created;
}

export async function getInvoiceById(invoiceId: string) {
  const db = await getDb();
  const rows = await db.query<Record<string, unknown>>(
    `SELECT i.*, c.name AS client_name, c.email AS client_email, c.phone AS client_phone,
            p.address, p.city, p.zip, p.turf_type,
            j.title AS job_title, j.scheduled_date, j.completed_at, j.before_photo_url, j.after_photo_url
     FROM invoices i
     JOIN clients c ON c.id = i.client_id
     JOIN jobs j ON j.id = i.job_id
     JOIN properties p ON p.id = j.property_id
     WHERE i.id = ? LIMIT 1`,
    [invoiceId],
  );
  if (rows.length === 0) return null;
  const r = rows[0];
  return {
    ...r,
    subtotal_cents: String(r.subtotal_cents),
    discount_cents: String(r.discount_cents),
    tax_cents: String(r.tax_cents),
    tip_cents: String(r.tip_cents),
    total_cents: String(r.total_cents),
  };
}

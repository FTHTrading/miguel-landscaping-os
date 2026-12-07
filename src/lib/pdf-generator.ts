import fs from 'node:fs';
import path from 'node:path';
import {
  PDFDocument,
  PDFFont,
  PDFForm,
  PDFPage,
  StandardFonts,
  rgb,
} from 'pdf-lib';
import QRCode from 'qrcode';
import { PDF_CATALOG, type PdfCatalogMeta, type PdfDocType } from './pdf-catalog';

export { PDF_CATALOG, type PdfCatalogMeta, type PdfDocType };

export interface PdfPrefillContext {
  companyName?: string;
  heritageBadge?: string;
  phoneDisplay?: string;
  siteUrl?: string;
  clientName?: string;
  phone?: string;
  email?: string;
  address?: string;
  neighborhood?: string;
  serviceTitle?: string;
  estimatedAmount?: string;
  referralCode?: string;
  crewName?: string;
}

const EMERALD = rgb(0.106, 0.369, 0.125); // #1B5E20
const COPPER = rgb(0.91, 0.451, 0.11); // #E8731C
const SLATE = rgb(0.059, 0.09, 0.165); // #0F172A
const MUTED = rgb(0.32, 0.38, 0.46);
const ALABASTER = rgb(0.953, 0.965, 0.98); // #F3F6FA
const BORDER = rgb(0.8, 0.85, 0.9);
const WHITE = rgb(1, 1, 1);

async function embedPublicJpg(doc: PDFDocument, filename: string) {
  const fullPath = path.join(process.cwd(), 'public', 'images', filename);
  if (!fs.existsSync(fullPath)) return null;
  const bytes = fs.readFileSync(fullPath);
  try {
    return await doc.embedJpg(bytes);
  } catch {
    return null;
  }
}

async function embedQrPng(doc: PDFDocument, url: string) {
  const pngBuffer = await QRCode.toBuffer(url, {
    type: 'png',
    width: 240,
    margin: 1,
    color: { dark: '#0F172A', light: '#FFFFFF' },
  });
  return doc.embedPng(pngBuffer);
}

function addTextField(
  form: PDFForm,
  page: PDFPage,
  name: string,
  x: number,
  y: number,
  w: number,
  h: number,
  font: PDFFont,
  defaultValue = '',
  multiline = false,
) {
  const tf = form.createTextField(name);
  if (multiline) tf.enableMultiline();
  if (defaultValue) tf.setText(defaultValue);
  tf.addToPage(page, {
    x,
    y,
    width: w,
    height: h,
    borderWidth: 0.9,
    borderColor: BORDER,
    backgroundColor: WHITE,
    textColor: SLATE,
  });
  tf.setFontSize(9.5);
  tf.updateAppearances(font);
  return tf;
}

function addCheckBox(
  form: PDFForm,
  page: PDFPage,
  name: string,
  x: number,
  y: number,
  checked = false,
) {
  const cb = form.createCheckBox(name);
  if (checked) cb.check();
  cb.addToPage(page, {
    x,
    y,
    width: 12,
    height: 12,
    borderWidth: 1,
    borderColor: EMERALD,
    backgroundColor: WHITE,
    textColor: EMERALD,
  });
  return cb;
}

function addDropdown(
  form: PDFForm,
  page: PDFPage,
  name: string,
  x: number,
  y: number,
  w: number,
  h: number,
  options: string[],
  font: PDFFont,
  selected?: string,
) {
  const dd = form.createDropdown(name);
  dd.addOptions(options);
  if (selected && options.includes(selected)) {
    dd.select(selected);
  } else if (options.length > 0) {
    dd.select(options[0]);
  }
  dd.addToPage(page, {
    x,
    y,
    width: w,
    height: h,
    borderWidth: 0.9,
    borderColor: BORDER,
    backgroundColor: WHITE,
    textColor: SLATE,
  });
  dd.setFontSize(9.5);
  dd.updateAppearances(font);
  return dd;
}

async function drawHeader(
  doc: PDFDocument,
  page: PDFPage,
  bold: PDFFont,
  regular: PDFFont,
  title: string,
  subtitle: string,
  heroFile: string,
  ctx: PdfPrefillContext,
) {
  const company = ctx.companyName || "Miguel's Landscaping";
  const heritage = ctx.heritageBadge || 'Central Florida Craft Since 2006';
  const phone = ctx.phoneDisplay || '(407) 555-0194';

  // Top Emerald Header Bar
  page.drawRectangle({ x: 0, y: 726, width: 612, height: 66, color: EMERALD });
  page.drawRectangle({ x: 0, y: 722, width: 612, height: 4, color: COPPER });

  page.drawText(company.toUpperCase(), {
    x: 34,
    y: 763,
    size: 16,
    font: bold,
    color: WHITE,
  });
  page.drawText(`${heritage}  |  St. Cloud, Lake Nona & Greater Orlando  |  ${phone}`, {
    x: 34,
    y: 744,
    size: 8.5,
    font: regular,
    color: rgb(0.9, 0.96, 0.9),
  });

  // Hero photo thumbnail card on top right
  const img = await embedPublicJpg(doc, heroFile);
  if (img) {
    page.drawRectangle({
      x: 446,
      y: 632,
      width: 132,
      height: 78,
      color: ALABASTER,
      borderColor: BORDER,
      borderWidth: 1,
    });
    page.drawImage(img, { x: 449, y: 635, width: 126, height: 72 });
  }

  // Document Title Block
  page.drawText(title, {
    x: 34,
    y: 690,
    size: 15,
    font: bold,
    color: SLATE,
  });
  page.drawText(subtitle, {
    x: 34,
    y: 672,
    size: 9,
    font: regular,
    color: MUTED,
    maxWidth: 400,
    lineHeight: 12,
  });
  page.drawText('Trilingual Service: English / Espanol / Portugues  |  Verified Service Record', {
    x: 34,
    y: 642,
    size: 8,
    font: bold,
    color: EMERALD,
  });
}

function drawFooter(
  page: PDFPage,
  regular: PDFFont,
  bold: PDFFont,
  qrImg: Awaited<ReturnType<typeof embedQrPng>>,
  siteUrl: string,
  docLabel: string,
) {
  page.drawRectangle({ x: 34, y: 26, width: 544, height: 46, color: ALABASTER, borderColor: BORDER, borderWidth: 0.75 });
  page.drawImage(qrImg, { x: 40, y: 30, width: 38, height: 38 });
  page.drawText('Scan to Open Instant Quote & Verified Portal', {
    x: 86,
    y: 52,
    size: 8.5,
    font: bold,
    color: SLATE,
  });
  page.drawText(`${siteUrl}  |  Osceola & Orange Counties, FL  |  ${docLabel}`, {
    x: 86,
    y: 38,
    size: 7.5,
    font: regular,
    color: MUTED,
  });
}

function sectionBanner(page: PDFPage, bold: PDFFont, text: string, y: number) {
  page.drawRectangle({ x: 34, y, width: 544, height: 18, color: ALABASTER });
  page.drawRectangle({ x: 34, y, width: 3, height: 18, color: COPPER });
  page.drawText(text, { x: 44, y: y + 5, size: 9, font: bold, color: SLATE });
}

export async function generateFillablePdf(
  docType: PdfDocType,
  ctx: PdfPrefillContext = {},
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`${ctx.companyName || "Miguel's Landscaping"} — ${docType}`);
  doc.setAuthor(ctx.companyName || "Miguel's Landscaping Company");
  doc.setSubject('Interactive Fillable Central Florida Landscaping Document');
  doc.setCreator("Miguel's Landscaping Operating System");

  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const form = doc.getForm();
  const page = doc.addPage([612, 792]); // US Letter
  const siteUrl = (ctx.siteUrl || 'https://miguelslandscaping.com').replace(/\/$/, '');
  const qr = await embedQrPng(doc, `${siteUrl}/#instant-quote`);
  const today = new Date().toISOString().slice(0, 10);

  if (docType === 'proposal') {
    await drawHeader(
      doc,
      page,
      bold,
      regular,
      'Residential Property Proposal & Service Agreement',
      'Interactive estimate, scope selection, transparent pricing, and homeowner authorization.',
      'hero-st-cloud.jpg',
      ctx,
    );

    sectionBanner(page, bold, '1. HOMEOWNER & PROPERTY DETAILS', 604);

    const fields1: Array<[string, string, number, number, number, string]> = [
      ['Client Name', 'client_name', 34, 566, 260, ctx.clientName || ''],
      ['Mobile Phone (SMS Updates)', 'client_phone', 308, 566, 130, ctx.phone || ''],
      ['Date', 'proposal_date', 448, 566, 130, today],
      ['Property Street Address', 'property_address', 34, 530, 310, ctx.address || ''],
      ['Email Address', 'client_email', 356, 530, 222, ctx.email || ''],
    ];
    for (const [label, name, x, y, w, val] of fields1) {
      page.drawText(label, { x, y: y + 21, size: 7.5, font: bold, color: MUTED });
      addTextField(form, page, name, x, y, w, 18, regular, val);
    }

    page.drawText('Neighborhood / Route Zone', { x: 34, y: 515, size: 7.5, font: bold, color: MUTED });
    addDropdown(
      form,
      page,
      'neighborhood_zone',
      34,
      494,
      175,
      18,
      ['St. Cloud', 'Lake Nona', 'Kissimmee', 'Harmony', 'Narcoossee', 'Hunters Creek', 'Winter Park'],
      regular,
      ctx.neighborhood || 'St. Cloud',
    );

    page.drawText('Primary Turf Species', { x: 220, y: 515, size: 7.5, font: bold, color: MUTED });
    addDropdown(
      form,
      page,
      'turf_species',
      220,
      494,
      175,
      18,
      ['St. Augustine Floratam', 'Empire Zoysia', 'St. Augustine Palmetto', 'Bahia / Acreage'],
      regular,
    );

    page.drawText('Preferred Language', { x: 406, y: 515, size: 7.5, font: bold, color: MUTED });
    addDropdown(
      form,
      page,
      'preferred_language',
      406,
      494,
      172,
      18,
      ['English (EN)', 'Espanol (ES)', 'Portugues (PT)'],
      regular,
    );

    sectionBanner(page, bold, '2. SELECTED CENTRAL FLORIDA SERVICE SCOPE', 462);
    const scopes = [
      ['scope_mowing', 'Weekly Turf Mowing & Precision Edging', 34, 438, true],
      ['scope_palms', 'Palm Frond Shaping & Storm Prep', 310, 438, false],
      ['scope_hedges', 'Ornamental Hedge & Shrub Sculpting', 34, 416, true],
      ['scope_mulch', 'Cypress Mulch & Bed Weed Barrier', 310, 416, false],
      ['scope_sod', 'Floratam / Zoysia Sod Installation', 34, 394, false],
      ['scope_hoa', 'HOA Inspection & Before/After Photos', 310, 394, true],
    ] as const;

    for (const [name, label, x, y, checked] of scopes) {
      addCheckBox(form, page, name, x, y, checked);
      page.drawText(label, { x: x + 18, y: y + 2.5, size: 8.5, font: regular, color: SLATE });
    }

    sectionBanner(page, bold, '3. ITEMIZED INVESTMENT SCHEDULE (USD)', 362);
    page.drawText('Service Line Description', { x: 34, y: 347, size: 7.5, font: bold, color: MUTED });
    page.drawText('Cadence', { x: 360, y: 347, size: 7.5, font: bold, color: MUTED });
    page.drawText('Amount ($)', { x: 486, y: 347, size: 7.5, font: bold, color: MUTED });

    for (let i = 1; i <= 4; i++) {
      const rowY = 346 - i * 24;
      addTextField(
        form,
        page,
        `line_desc_${i}`,
        34,
        rowY,
        316,
        18,
        regular,
        i === 1 ? ctx.serviceTitle || 'Weekly St. Augustine Turf Care & Concrete Edging' : '',
      );
      addDropdown(
        form,
        page,
        `line_freq_${i}`,
        360,
        rowY,
        116,
        18,
        ['Weekly', 'Bi-Weekly', 'One-Time', 'Seasonal'],
        regular,
      );
      addTextField(
        form,
        page,
        `line_amt_${i}`,
        486,
        rowY,
        92,
        18,
        regular,
        i === 1 ? ctx.estimatedAmount || '$65.00' : '',
      );
    }

    page.drawText('Promo / Neighbor Discount ($)', { x: 256, y: 224, size: 7.5, font: bold, color: MUTED });
    addTextField(form, page, 'promo_discount', 256, 203, 140, 18, regular, '$0.00');
    page.drawText('Estimated Total Due ($)', { x: 416, y: 224, size: 7.5, font: bold, color: EMERALD });
    addTextField(form, page, 'total_due', 416, 203, 162, 18, bold, ctx.estimatedAmount || '$65.00');

    sectionBanner(page, bold, '4. CENTRAL FLORIDA RAIN-DELAY & QUALITY GUARANTEE', 172);
    page.drawText(
      'Rain-Delay Protocol: If afternoon thunderstorms or NWS weather alerts affect your ZIP code, crews automatically shift to the next dry window to protect turf from ruts, with polite SMS updates in English, Spanish, or Portuguese.',
      { x: 34, y: 152, size: 8, font: regular, color: MUTED, maxWidth: 544, lineHeight: 11 },
    );

    page.drawText('Homeowner Signature / Approval', { x: 34, y: 112, size: 7.5, font: bold, color: MUTED });
    addTextField(form, page, 'homeowner_signature', 34, 90, 260, 18, regular);
    page.drawText('Estimator / Crew Lead', { x: 308, y: 112, size: 7.5, font: bold, color: MUTED });
    addTextField(form, page, 'estimator_name', 308, 90, 160, 18, regular, 'Miguel Dispatch');
    page.drawText('Signed Date', { x: 478, y: 112, size: 7.5, font: bold, color: MUTED });
    addTextField(form, page, 'signed_date', 478, 90, 100, 18, regular, today);

    drawFooter(page, regular, bold, qr, siteUrl, 'Form ML-01 Proposal');
  } else if (docType === 'hoa-inspection') {
    await drawHeader(
      doc,
      page,
      bold,
      regular,
      'Central Florida HOA Compliance & Turf Inspection',
      'UF/IFAS blade height, architectural edging, palm canopy & bed weed audit.',
      'paver-hardscape.jpg',
      ctx,
    );

    sectionBanner(page, bold, '1. COMMUNITY & PROPERTY IDENTIFICATION', 604);
    addTextField(form, page, 'hoa_community', 34, 566, 200, 18, regular, ctx.neighborhood || 'Lake Nona / Laureate Park');
    page.drawText('HOA / Subdivision Name', { x: 34, y: 587, size: 7.5, font: bold, color: MUTED });
    addTextField(form, page, 'property_address', 244, 566, 224, 18, regular, ctx.address || '');
    page.drawText('Property Address', { x: 244, y: 587, size: 7.5, font: bold, color: MUTED });
    addTextField(form, page, 'inspection_date', 478, 566, 100, 18, regular, today);
    page.drawText('Inspection Date', { x: 478, y: 587, size: 7.5, font: bold, color: MUTED });

    addTextField(form, page, 'owner_name', 34, 530, 200, 18, regular, ctx.clientName || '');
    page.drawText('Homeowner / Manager', { x: 34, y: 551, size: 7.5, font: bold, color: MUTED });
    addDropdown(
      form,
      page,
      'turf_grade',
      244,
      530,
      170,
      18,
      ['A - HOA Compliant', 'B - Minor Touch-Up', 'C - Remediation Needed'],
      regular,
    );
    page.drawText('Overall Curb Rating', { x: 244, y: 551, size: 7.5, font: bold, color: MUTED });
    addTextField(form, page, 'inspector_name', 424, 530, 154, 18, regular, ctx.crewName || 'Miguel Lead Inspector');
    page.drawText('Certified Inspector', { x: 424, y: 551, size: 7.5, font: bold, color: MUTED });

    sectionBanner(page, bold, '2. 8-POINT UF/IFAS TURF & ARCHITECTURAL SCORECARD', 498);
    page.drawText('Inspection Standard', { x: 34, y: 484, size: 7.5, font: bold, color: MUTED });
    page.drawText('Pass', { x: 280, y: 484, size: 7.5, font: bold, color: EMERALD });
    page.drawText('Action', { x: 318, y: 484, size: 7.5, font: bold, color: COPPER });
    page.drawText('Field Observation & Corrective Note', { x: 364, y: 484, size: 7.5, font: bold, color: MUTED });

    const items = [
      'St. Augustine / Zoysia Mowing Height (3.5-4.0" / 2.5")',
      'Concrete Driveway & Sidewalk Vertical Edging',
      'Mulch Bed Weed Control & Trench Separation',
      'Privacy & Foundation Shrub Height (HOA Max)',
      'Palm Frond Canopy Clearance Over Walkways',
      'Hardscape & Travertine Pool Deck Blow-Off',
      'Lakeside Fertilizer Buffer Compliance (15 ft)',
      'Irrigation Head Clearance & Dry-Spot Check',
    ];

    items.forEach((item, idx) => {
      const y = 460 - idx * 30;
      page.drawText(`${idx + 1}. ${item}`, { x: 34, y: y + 4, size: 8.2, font: regular, color: SLATE });
      addCheckBox(form, page, `pass_${idx + 1}`, 284, y + 1, idx < 6);
      addCheckBox(form, page, `action_${idx + 1}`, 324, y + 1, false);
      addTextField(form, page, `note_${idx + 1}`, 364, y - 2, 214, 18, regular);
    });

    sectionBanner(page, bold, '3. RECOMMENDED ACTION PLAN & CERTIFICATION', 194);
    page.drawText('Inspector Summary & Homeowner Notes', { x: 34, y: 179, size: 7.5, font: bold, color: MUTED });
    addTextField(form, page, 'summary_notes', 34, 118, 544, 56, regular, '', true);

    page.drawText('Inspector Signature', { x: 34, y: 102, size: 7.5, font: bold, color: MUTED });
    addTextField(form, page, 'inspector_sig', 34, 82, 280, 18, regular);
    page.drawText('Verified Service Record Date', { x: 330, y: 102, size: 7.5, font: bold, color: MUTED });
    addTextField(form, page, 'cert_date', 330, 82, 248, 18, regular, today);

    drawFooter(page, regular, bold, qr, siteUrl, 'Form ML-02 HOA Audit');
  } else if (docType === 'hurricane-audit') {
    await drawHeader(
      doc,
      page,
      bold,
      regular,
      'Hurricane Season Palm & Canopy Storm Audit',
      'Pre-storm frond thinning, seed-pod removal, and oak limb clearance checklist.',
      'waterfront-estate.jpg',
      ctx,
    );

    sectionBanner(page, bold, '1. PROPERTY & PRIORITY DISPATCH CONTACT', 604);
    page.drawText('Homeowner Name', { x: 34, y: 587, size: 7.5, font: bold, color: MUTED });
    addTextField(form, page, 'owner_name', 34, 566, 200, 18, regular, ctx.clientName || '');
    page.drawText('Property Address', { x: 244, y: 587, size: 7.5, font: bold, color: MUTED });
    addTextField(form, page, 'property_address', 244, 566, 224, 18, regular, ctx.address || '');
    page.drawText('Audit Date', { x: 478, y: 587, size: 7.5, font: bold, color: MUTED });
    addTextField(form, page, 'audit_date', 478, 566, 100, 18, regular, today);

    sectionBanner(page, bold, '2. PALM & SPECIMEN TREE INVENTORY', 534);
    page.drawText('Species / Zone', { x: 34, y: 520, size: 7.5, font: bold, color: MUTED });
    page.drawText('Qty', { x: 215, y: 520, size: 7.5, font: bold, color: MUTED });
    page.drawText('Height Tier', { x: 270, y: 520, size: 7.5, font: bold, color: MUTED });
    page.drawText('Trim', { x: 416, y: 520, size: 7.5, font: bold, color: EMERALD });
    page.drawText('Estimate ($)', { x: 468, y: 520, size: 7.5, font: bold, color: MUTED });

    const species = [
      'Royal & Bismarck Palms',
      'Queen Palms (Driveway)',
      'Multi-Trunk Roebelenii Clusters',
      'Sabal / Native Cabbage Palms',
      'Live Oak Roofline Clearance',
    ];
    species.forEach((sp, idx) => {
      const y = 496 - idx * 30;
      page.drawText(sp, { x: 34, y: y + 4, size: 8.5, font: regular, color: SLATE });
      addTextField(form, page, `palm_qty_${idx + 1}`, 212, y - 1, 46, 18, regular, '0');
      addDropdown(
        form,
        page,
        `palm_height_${idx + 1}`,
        270,
        y - 1,
        134,
        18,
        ['Under 12 ft', '12-22 ft Lift', '22+ ft Bucket/Climb'],
        regular,
      );
      addCheckBox(form, page, `palm_trim_${idx + 1}`, 420, y + 2, idx < 2);
      addTextField(form, page, `palm_est_${idx + 1}`, 468, y - 1, 110, 18, regular, '$0.00');
    });

    sectionBanner(page, bold, '3. STORM HAZARD MITIGATION & PRIORITY POST-STORM RESPONSE', 330);
    const hazards = [
      ['haz_roof', 'Remove dead hanging fronds within 10 ft of roof / screen enclosure', 34, 304, true],
      ['haz_pods', 'Cut heavy seed pods & fruiting stalks before high-wind season', 34, 282, true],
      ['haz_haul', 'Same-day green debris chip & haul-away included', 34, 260, true],
      ['haz_priority', 'Enroll property in Priority Post-Storm Cleanup Dispatch Route', 34, 238, false],
      ['haz_gate', 'Gate code / backyard access verified for storm-prep crew', 34, 216, false],
    ] as const;
    for (const [name, label, x, y, checked] of hazards) {
      addCheckBox(form, page, name, x, y, checked);
      page.drawText(label, { x: x + 18, y: y + 2.5, size: 8.5, font: regular, color: SLATE });
    }

    page.drawText('Special Access / Screen Enclosure Notes', { x: 34, y: 190, size: 7.5, font: bold, color: MUTED });
    addTextField(form, page, 'storm_notes', 34, 146, 544, 40, regular, '', true);

    page.drawText('Owner Authorization Signature', { x: 34, y: 122, size: 7.5, font: bold, color: MUTED });
    addTextField(form, page, 'owner_auth_sig', 34, 100, 290, 18, regular);
    page.drawText('Total Storm Prep Package ($)', { x: 340, y: 122, size: 7.5, font: bold, color: EMERALD });
    addTextField(form, page, 'storm_total', 340, 100, 238, 18, bold, ctx.estimatedAmount || '$165.00');

    drawFooter(page, regular, bold, qr, siteUrl, 'Form ML-03 Storm Audit');
  } else if (docType === 'crew-equipment-log') {
    await drawHeader(
      doc,
      page,
      bold,
      regular,
      'Crew, Truck & Zero-Turn Mower Daily Safety Log',
      'Morning checkout, engine hours, blade sharpening intervals & mechanic repair log.',
      'twilight-palms.jpg',
      ctx,
    );

    sectionBanner(page, bold, '1. CREW SHIFT & TRUCK DISPATCH HEADER', 604);
    page.drawText('Crew Name / Route', { x: 34, y: 587, size: 7.5, font: bold, color: MUTED });
    addTextField(form, page, 'crew_name', 34, 566, 180, 18, regular, ctx.crewName || 'Osceola Alpha Crew');
    page.drawText('Crew Lead', { x: 224, y: 587, size: 7.5, font: bold, color: MUTED });
    addTextField(form, page, 'crew_lead', 224, 566, 150, 18, regular);
    page.drawText('Truck & Trailer ID', { x: 384, y: 587, size: 7.5, font: bold, color: MUTED });
    addTextField(form, page, 'truck_id', 384, 566, 104, 18, regular, 'F-250 #01');
    page.drawText('Shift Date', { x: 496, y: 587, size: 7.5, font: bold, color: MUTED });
    addTextField(form, page, 'shift_date', 496, 566, 82, 18, regular, today);

    sectionBanner(page, bold, '2. EQUIPMENT CHECKOUT & BLADE MAINTENANCE MATRIX', 534);
    page.drawText('Unit / Mower / Edger', { x: 34, y: 520, size: 7.5, font: bold, color: MUTED });
    page.drawText('Eng Hrs', { x: 230, y: 520, size: 7.5, font: bold, color: MUTED });
    page.drawText('Fuel', { x: 292, y: 520, size: 7.5, font: bold, color: EMERALD });
    page.drawText('Oil', { x: 328, y: 520, size: 7.5, font: bold, color: EMERALD });
    page.drawText('Blades', { x: 360, y: 520, size: 7.5, font: bold, color: EMERALD });
    page.drawText('Condition Note', { x: 410, y: 520, size: 7.5, font: bold, color: MUTED });

    const defaults = [
      'Scag Turf Tiger II 61" Zero-Turn',
      'Commercial Walk-Behind 36"',
      'Stick Edger & String Trimmer Pair',
      'Backpack Blower & Trailer Tie-Downs',
    ];
    defaults.forEach((unit, idx) => {
      const y = 495 - idx * 32;
      addTextField(form, page, `eq_name_${idx + 1}`, 34, y, 188, 18, regular, unit);
      addTextField(form, page, `eq_hrs_${idx + 1}`, 230, y, 52, 18, regular);
      addCheckBox(form, page, `eq_fuel_${idx + 1}`, 296, y + 3, true);
      addCheckBox(form, page, `eq_oil_${idx + 1}`, 330, y + 3, true);
      addCheckBox(form, page, `eq_blade_${idx + 1}`, 368, y + 3, true);
      addTextField(form, page, `eq_note_${idx + 1}`, 410, y, 168, 18, regular);
    });

    sectionBanner(page, bold, '3. DAILY SAFETY & NFC VERIFICATION CHECKS', 344);
    const checks = [
      ['saf_nfc', 'Crew NFC Badge & Truck Tag tapped at morning yard departure', 34, 318, true],
      ['saf_lights', 'Trailer brake lights, hitch pin & safety chains verified', 34, 296, true],
      ['saf_ppe', 'Eye, ear protection & high-visibility crew vests on truck', 34, 274, true],
      ['saf_chute', 'Discharge chutes & mower deck guards inspected intact', 34, 252, true],
      ['saf_rain', 'Rain gear & offline camera photo backup ready for afternoon storms', 34, 230, true],
    ] as const;
    for (const [name, label, x, y, checked] of checks) {
      addCheckBox(form, page, name, x, y, checked);
      page.drawText(label, { x: x + 18, y: y + 2.5, size: 8.5, font: regular, color: SLATE });
    }

    page.drawText('Mechanic Repair Ticket / Blade Swap Request', { x: 34, y: 202, size: 7.5, font: bold, color: MUTED });
    addTextField(form, page, 'mechanic_ticket', 34, 146, 544, 52, regular, '', true);

    page.drawText('Crew Lead Morning Sign-Off', { x: 34, y: 122, size: 7.5, font: bold, color: MUTED });
    addTextField(form, page, 'lead_signoff', 34, 100, 260, 18, regular);
    page.drawText('End-of-Day Return Time', { x: 308, y: 122, size: 7.5, font: bold, color: MUTED });
    addTextField(form, page, 'return_time', 308, 100, 130, 18, regular);
    page.drawText('Stops Completed', { x: 448, y: 122, size: 7.5, font: bold, color: MUTED });
    addTextField(form, page, 'stops_done', 448, 100, 130, 18, regular);

    drawFooter(page, regular, bold, qr, siteUrl, 'Form ML-04 Crew Log');
  } else {
    await drawHeader(
      doc,
      page,
      bold,
      regular,
      'Homeowner Welcome Guide & $25 Neighbor Voucher',
      'Your guide to St. Augustine turf health, rain-delay updates, and same-street savings.',
      'hero-st-cloud.jpg',
      ctx,
    );

    sectionBanner(page, bold, '1. CENTRAL FLORIDA LAWN CARE & WEATHER PROTOCOL', 604);
    const guidePoints = [
      'Precision Turf Heights: We cut St. Augustine Floratam at 3.5-4.0" and Empire Zoysia at 2.0-2.5" to shade out weeds and deepen roots.',
      'Live Radar Rain-Delay Protection: When afternoon storms hit St. Cloud or Orlando, routes shift automatically to avoid mower ruts.',
      'Verified Before & After Yard Photos: Every completed stop uploads timestamped photos directly to your Client Portal.',
      'Trilingual Dispatch Support: Instant updates in English, Espanol, and Portugues via text, voice, or your property gate tag.',
    ];
    guidePoints.forEach((line, idx) => {
      page.drawText(`• ${line}`, {
        x: 38,
        y: 582 - idx * 24,
        size: 8.5,
        font: regular,
        color: SLATE,
        maxWidth: 536,
        lineHeight: 11,
      });
    });

    sectionBanner(page, bold, '2. PERSONALIZED HOMEOWNER PORTAL ACCESS', 474);
    page.drawText('Homeowner Name', { x: 34, y: 458, size: 7.5, font: bold, color: MUTED });
    addTextField(form, page, 'homeowner_name', 34, 437, 200, 18, regular, ctx.clientName || '');
    page.drawText('Service Address', { x: 244, y: 458, size: 7.5, font: bold, color: MUTED });
    addTextField(form, page, 'property_address', 244, 437, 210, 18, regular, ctx.address || '');
    page.drawText('Route Day', { x: 464, y: 458, size: 7.5, font: bold, color: MUTED });
    addDropdown(
      form,
      page,
      'route_day',
      464,
      437,
      114,
      18,
      ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      regular,
    );

    // Framed $25 Neighbor Referral Certificate
    page.drawRectangle({
      x: 34,
      y: 132,
      width: 544,
      height: 274,
      color: ALABASTER,
      borderColor: EMERALD,
      borderWidth: 2,
    });
    page.drawRectangle({ x: 34, y: 374, width: 544, height: 32, color: EMERALD });
    page.drawText('SAME-STREET NEIGHBOR REFERRAL CERTIFICATE — $25 CREDIT EACH', {
      x: 52,
      y: 386,
      size: 11,
      font: bold,
      color: WHITE,
    });
    page.drawText(
      'Because our crew is already on your street each week, both your household and any neighbor on your block receive $25 off their next service when they scan this certificate or enter your referral code.',
      { x: 52, y: 348, size: 8.5, font: regular, color: SLATE, maxWidth: 380, lineHeight: 12 },
    );

    const voucherQr = await embedQrPng(doc, `${siteUrl}/tap/yard/prop_demo_01`);
    page.drawRectangle({ x: 456, y: 270, width: 102, height: 102, color: WHITE, borderColor: BORDER, borderWidth: 1 });
    page.drawImage(voucherQr, { x: 462, y: 276, width: 90, height: 90 });

    page.drawText('Referring Homeowner', { x: 52, y: 300, size: 7.5, font: bold, color: MUTED });
    addTextField(form, page, 'referrer_name', 52, 279, 185, 18, regular, ctx.clientName || '');
    page.drawText('Your Referral Code', { x: 248, y: 300, size: 7.5, font: bold, color: COPPER });
    addTextField(form, page, 'referral_code', 248, 279, 185, 18, bold, ctx.referralCode || 'NEIGHBOR25');

    page.drawText('Neighbor Name', { x: 52, y: 248, size: 7.5, font: bold, color: MUTED });
    addTextField(form, page, 'neighbor_name', 52, 227, 185, 18, regular);
    page.drawText('Neighbor Street Address', { x: 248, y: 248, size: 7.5, font: bold, color: MUTED });
    addTextField(form, page, 'neighbor_address', 248, 227, 310, 18, regular);

    page.drawText('Neighbor Mobile Phone', { x: 52, y: 196, size: 7.5, font: bold, color: MUTED });
    addTextField(form, page, 'neighbor_phone', 52, 175, 185, 18, regular);
    page.drawText('Requested Service', { x: 248, y: 196, size: 7.5, font: bold, color: MUTED });
    addDropdown(
      form,
      page,
      'neighbor_service',
      248,
      175,
      185,
      18,
      ['Weekly Lawn & Turf Care', 'Palm & Hurricane Trim', 'Sod & Mulch Refresh', 'Estate Design'],
      regular,
    );
    page.drawText('Valid Through', { x: 444, y: 196, size: 7.5, font: bold, color: MUTED });
    addTextField(form, page, 'valid_through', 444, 175, 114, 18, regular, '2027-12-31');

    drawFooter(page, regular, bold, qr, siteUrl, 'Form ML-05 Welcome & Referral');
  }

  return doc.save();
}

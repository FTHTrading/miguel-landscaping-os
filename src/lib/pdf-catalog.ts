export type PdfDocType =
  | 'proposal'
  | 'hoa-inspection'
  | 'hurricane-audit'
  | 'crew-equipment-log'
  | 'welcome-referral-pack';

export interface PdfCatalogMeta {
  docType: PdfDocType;
  filename: string;
  title: string;
  subtitle: string;
  fieldCountHint: string;
  audience: string;
}

export const PDF_CATALOG: PdfCatalogMeta[] = [
  {
    docType: 'proposal',
    filename: '01-residential-proposal-and-agreement.pdf',
    title: 'Executive Residential Proposal & Service Agreement',
    subtitle:
      'Fillable quote builder, service scope checkboxes, pricing table, Rain-Delay guarantee, and signature block.',
    fieldCountHint: '28+ Interactive Fields',
    audience: 'Homeowners & Estimators',
  },
  {
    docType: 'hoa-inspection',
    filename: '02-hoa-compliance-and-turf-inspection.pdf',
    title: 'Central Florida HOA Compliance & Turf Health Inspection',
    subtitle:
      '8-point UF/IFAS turf height, edging, weed-control, and palm canopy scorecard with Pass/Action checkboxes.',
    fieldCountHint: '26+ Interactive Fields',
    audience: 'Lake Nona, St. Cloud & Hunters Creek HOAs',
  },
  {
    docType: 'hurricane-audit',
    filename: '03-hurricane-palm-prep-checklist.pdf',
    title: 'Hurricane Season Palm & Canopy Storm-Readiness Audit',
    subtitle:
      'Royal, Queen & Roebelenii palm inventory, storm-hazard checkboxes, priority dispatch opt-in, and authorization.',
    fieldCountHint: '24+ Interactive Fields',
    audience: 'Storm Prep & Estate Owners',
  },
  {
    docType: 'crew-equipment-log',
    filename: '04-crew-equipment-daily-log.pdf',
    title: 'Zero-Turn Mower, Trailer & Crew Safety Daily Log',
    subtitle:
      'Engine hours, blade sharpening intervals, fuel/oil verification checkboxes, and mechanic repair ticket.',
    fieldCountHint: '28+ Interactive Fields',
    audience: 'Field Crews & Fleet Mechanics',
  },
  {
    docType: 'welcome-referral-pack',
    filename: '05-homeowner-welcome-and-referral-pack.pdf',
    title: 'Homeowner Welcome Guide & $25 Neighbor Referral Certificate',
    subtitle:
      'Central Florida seasonal turf calendar, rain-delay protocol, trilingual support, and fillable $25 voucher.',
    fieldCountHint: '14+ Interactive Fields + QR',
    audience: 'New Clients & Neighborhood Referrals',
  },
];

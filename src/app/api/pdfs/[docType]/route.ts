import { NextRequest, NextResponse } from 'next/server';
import {
  PDF_CATALOG,
  PdfDocType,
  PdfPrefillContext,
  generateFillablePdf,
} from '@/lib/pdf-generator';
import { getBrandSettings, listJobs, listLeads } from '@/lib/repository';
import { formatUsd, toBigIntCents } from '@/lib/money';
import { getNeighborhoodBySlug, getServiceById } from '@/lib/neighborhoods';

export const runtime = 'nodejs';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ docType: string }> },
) {
  const { docType } = await context.params;
  const meta = PDF_CATALOG.find((m) => m.docType === docType);
  if (!meta) {
    return NextResponse.json({ ok: false, error: 'Unknown PDF template' }, { status: 404 });
  }

  const brand = await getBrandSettings();
  const sp = req.nextUrl.searchParams;
  const leadId = sp.get('leadId') || '';
  const jobId = sp.get('jobId') || '';
  const preview = sp.get('preview') === '1';

  const ctx: PdfPrefillContext = {
    companyName: brand?.company_name,
    heritageBadge: brand?.heritage_badge,
    phoneDisplay: brand?.phone_display,
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL || req.nextUrl.origin,
    clientName: sp.get('clientName') || undefined,
    phone: sp.get('phone') || undefined,
    email: sp.get('email') || undefined,
    address: sp.get('address') || undefined,
    neighborhood: sp.get('neighborhood') || undefined,
    serviceTitle: sp.get('serviceTitle') || undefined,
    estimatedAmount: sp.get('estimatedAmount') || undefined,
    referralCode: sp.get('referralCode') || undefined,
    crewName: sp.get('crewName') || undefined,
  };

  if (leadId) {
    const leads = (await listLeads()) as Array<Record<string, unknown>>;
    const lead = leads.find((l) => l.id === leadId);
    if (lead) {
      const area = getNeighborhoodBySlug(String(lead.neighborhood_slug || 'st-cloud'));
      const svc = getServiceById(String(lead.service_type || 'weekly_lawn_care'));
      ctx.clientName = String(lead.name || '');
      ctx.phone = String(lead.phone || '');
      ctx.email = String(lead.email || '');
      ctx.address = String(lead.address || '');
      ctx.neighborhood = area?.name || 'St. Cloud';
      ctx.serviceTitle = svc.name.en;
      ctx.estimatedAmount = formatUsd(toBigIntCents(String(lead.estimated_min_cents || '6500')));
    }
  } else if (jobId) {
    const jobs = await listJobs();
    const job = jobs.find((j) => j.id === jobId);
    if (job) {
      ctx.clientName = job.client_name;
      ctx.phone = job.client_phone;
      ctx.address = `${job.address}, ${job.city} ${job.zip}`;
      ctx.neighborhood = job.city;
      ctx.serviceTitle = job.title;
      ctx.estimatedAmount = formatUsd(toBigIntCents(job.price_cents));
      ctx.crewName = job.crew_name || undefined;
    }
  }

  const pdfBytes = await generateFillablePdf(docType as PdfDocType, ctx);
  const disposition = preview ? 'inline' : 'attachment';

  return new NextResponse(Buffer.from(pdfBytes), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `${disposition}; filename="${meta.filename}"`,
      'Cache-Control': 'no-store',
    },
  });
}

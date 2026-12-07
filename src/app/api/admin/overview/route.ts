import { NextResponse } from 'next/server';
import {
  getActivePromo,
  getDashboardStats,
  listApprovals,
  listCrews,
  listEquipment,
  listInvoices,
  listJobs,
  listLeads,
  listNfcTags,
} from '@/lib/repository';
import { verifyProvenanceChain } from '@/lib/provenance';
import { getLiveCentralFloridaWeather } from '@/lib/weather';

export const runtime = 'nodejs';

export async function GET() {
  const [stats, jobs, crews, equipment, leads, invoices, approvals, nfcTags, promo, chain, weather] =
    await Promise.all([
      getDashboardStats(),
      listJobs(),
      listCrews(),
      listEquipment(),
      listLeads(),
      listInvoices(),
      listApprovals(),
      listNfcTags(),
      getActivePromo(),
      verifyProvenanceChain(),
      getLiveCentralFloridaWeather(false),
    ]);

  return NextResponse.json({
    stats,
    jobs,
    crews,
    equipment,
    leads,
    invoices,
    approvals,
    nfcTags,
    promo,
    serviceRecordChain: {
      valid: chain.valid,
      totalRecords: chain.totalRecords,
      latestSequence: chain.latestSequence,
    },
    weather,
  });
}

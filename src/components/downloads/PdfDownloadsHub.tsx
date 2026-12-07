'use client';

import React, { useState } from 'react';
import { Download, Eye, FileCheck2, FileText, Sparkles } from 'lucide-react';
import { PDF_CATALOG, type PdfDocType } from '@/lib/pdf-catalog';
import { NEIGHBORHOODS } from '@/lib/neighborhoods';

export function PdfDownloadsHub() {
  const [clientName, setClientName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [neighborhood, setNeighborhood] = useState('St. Cloud');
  const [serviceTitle, setServiceTitle] = useState('Weekly St. Augustine Turf & Palm Care');
  const [estimatedAmount, setEstimatedAmount] = useState('$65.00');

  const buildApiUrl = (docType: PdfDocType, preview = false) => {
    const params = new URLSearchParams();
    if (clientName.trim()) params.set('clientName', clientName.trim());
    if (phone.trim()) params.set('phone', phone.trim());
    if (address.trim()) params.set('address', address.trim());
    if (neighborhood) params.set('neighborhood', neighborhood);
    if (serviceTitle.trim()) params.set('serviceTitle', serviceTitle.trim());
    if (estimatedAmount.trim()) params.set('estimatedAmount', estimatedAmount.trim());
    if (preview) params.set('preview', '1');
    const qs = params.toString();
    return `/api/pdfs/${docType}${qs ? `?${qs}` : ''}`;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 space-y-10">
      {/* Header Banner */}
      <div className="glass-card rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-8 sm:p-10 space-y-4 flex flex-col justify-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)] text-xs font-bold w-fit">
            <FileCheck2 className="w-3.5 h-3.5" />
            <span>INTERACTIVE FILLABLE ACROFORM PDF SUITE</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)]">
            Executive Landscaping Forms, Audits & Neighbor Vouchers
          </h1>
          <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
            Every PDF includes real interactive text fields, dropdown menus, and checkboxes that
            work in Chrome, Edge, Adobe Acrobat, and Apple Preview—complete with embedded property
            photography and live QR verification.
          </p>
        </div>
        <div className="lg:col-span-5 min-h-[240px] relative">
          <img
            src="/images/waterfront-estate.jpg"
            alt="St. Cloud waterfront landscaping estate"
            className="absolute inset-0 w-full h-full object-cover"
          />
        </div>
      </div>

      {/* Optional Live Pre-Fill Builder */}
      <div className="glass-card rounded-3xl p-6 sm:p-8 space-y-4">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--accent-gold)]">
          <Sparkles className="w-4 h-4" />
          <span>Optional 1-Click Pre-Fill (Still 100% Editable Inside the PDF)</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <input
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            placeholder="Homeowner Name"
            className="px-3.5 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-xs text-[var(--text-primary)]"
          />
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Phone (407)..."
            className="px-3.5 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-xs text-[var(--text-primary)]"
          />
          <input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Street Address"
            className="px-3.5 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-xs text-[var(--text-primary)]"
          />
          <select
            value={neighborhood}
            onChange={(e) => setNeighborhood(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-xs text-[var(--text-primary)]"
          >
            {NEIGHBORHOODS.map((n) => (
              <option key={n.slug} value={n.name}>
                {n.name}
              </option>
            ))}
          </select>
          <input
            value={serviceTitle}
            onChange={(e) => setServiceTitle(e.target.value)}
            placeholder="Service Scope"
            className="px-3.5 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-xs text-[var(--text-primary)]"
          />
          <input
            value={estimatedAmount}
            onChange={(e) => setEstimatedAmount(e.target.value)}
            placeholder="Amount ($65.00)"
            className="px-3.5 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-xs text-[var(--text-primary)]"
          />
        </div>
      </div>

      {/* 5 Executive Fillable PDF Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {PDF_CATALOG.map((pdf) => (
          <div
            key={pdf.docType}
            className="glass-card rounded-3xl p-6 flex flex-col justify-between gap-5"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)] text-[11px] font-bold">
                  <FileText className="w-3.5 h-3.5" />
                  <span>{pdf.fieldCountHint}</span>
                </span>
                <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                  {pdf.audience}
                </span>
              </div>

              <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                {pdf.title}
              </h2>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {pdf.subtitle}
              </p>
            </div>

            <div className="space-y-2.5 pt-3 border-t border-[var(--border-glass)]">
              <div className="flex gap-2">
                <a
                  href={buildApiUrl(pdf.docType, false)}
                  download={pdf.filename}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold btn-emerald"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Fillable PDF</span>
                </a>
                <a
                  href={buildApiUrl(pdf.docType, true)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold glass-elevated text-[var(--text-primary)]"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Preview</span>
                </a>
              </div>
              <a
                href={`/downloads/${pdf.filename}`}
                download={pdf.filename}
                className="block text-center text-[11px] font-semibold text-[var(--text-muted)] hover:text-[var(--accent-emerald)] underline"
              >
                Direct Blank Static File ({pdf.filename})
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

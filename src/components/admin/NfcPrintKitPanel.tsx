'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Nfc, Printer, QrCode } from 'lucide-react';

interface NfcTagItem {
  id: string;
  tag_type: string;
  label: string;
  deep_link: string;
  tap_count: number;
}

export function NfcPrintKitPanel({ tags }: { tags: NfcTagItem[] }) {
  const [nfcStatus, setNfcStatus] = useState('');

  const writePhysicalNfcTag = async (deepLink: string, label: string) => {
    const fullUrl = `${window.location.origin}${deepLink}`;
    const win = window as unknown as {
      NDEFReader?: new () => {
        write: (msg: { records: Array<{ recordType: string; data: string }> }) => Promise<void>;
      };
    };
    if (!win.NDEFReader) {
      await navigator.clipboard?.writeText(fullUrl);
      setNfcStatus(
        `Web NFC writer requires Android Chrome. Copied "${fullUrl}" to clipboard so you can write it to an NTAG215 tag using NFC Tools.`,
      );
      return;
    }
    try {
      setNfcStatus(`Hold blank NTAG215 sticker/badge to phone back to write: ${label}...`);
      const writer = new win.NDEFReader();
      await writer.write({ records: [{ recordType: 'url', data: fullUrl }] });
      setNfcStatus(`Programmed NTAG215 successfully for "${label}" -> ${fullUrl}`);
    } catch (err) {
      setNfcStatus(err instanceof Error ? err.message : 'NFC write canceled.');
    }
  };

  return (
    <div className="glass-card rounded-3xl p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)] flex items-center gap-2">
            <QrCode className="w-5 h-5 text-[var(--accent-emerald)]" />
            <span>Printable QR & Physical NFC Tag Kit</span>
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Print yard signs & truck stickers with live scannable QR codes, or write directly to
            physical NTAG215 badges on Android Chrome.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold btn-emerald cursor-pointer print:hidden"
        >
          <Printer className="w-4 h-4" />
          <span>Print Yard-Sign & Badge Kit</span>
        </button>
      </div>

      {nfcStatus && (
        <div className="p-3.5 rounded-xl bg-[var(--accent-gold-soft)] border border-[var(--accent-gold)]/30 text-xs font-semibold text-[var(--text-primary)]">
          {nfcStatus}
        </div>
      )}

      {tags.length === 0 ? (
        <p className="text-xs text-[var(--text-muted)]">
          No NFC tags provisioned yet. Add a crew, add a route stop, or load the Sample Scenario.
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {tags.map((tag) => (
            <div
              key={tag.id}
              className="p-4 rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] flex flex-col justify-between gap-3 break-inside-avoid"
            >
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded-md bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)] text-[10px] font-bold uppercase">
                  {tag.tag_type}
                </span>
                <span className="text-[11px] text-[var(--text-muted)]">{tag.tap_count} taps</span>
              </div>

              <div className="flex justify-center p-2 bg-white rounded-xl border border-slate-200">
                <img
                  src={`/api/nfc/qr?path=${encodeURIComponent(tag.deep_link)}`}
                  alt={`QR for ${tag.label}`}
                  className="w-36 h-36"
                />
              </div>

              <div>
                <div className="font-display font-bold text-sm text-[var(--text-primary)] truncate">
                  {tag.label}
                </div>
                <div className="font-mono text-[10px] text-[var(--text-muted)] truncate">
                  {tag.deep_link}
                </div>
              </div>

              <div className="flex gap-2 print:hidden">
                <button
                  type="button"
                  onClick={() => writePhysicalNfcTag(tag.deep_link, tag.label)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold btn-copper cursor-pointer"
                >
                  <Nfc className="w-3.5 h-3.5" />
                  <span>Write NFC</span>
                </button>
                <Link
                  href={tag.deep_link}
                  className="px-3 py-2 rounded-xl text-xs font-bold glass-card text-[var(--text-primary)]"
                >
                  Test
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

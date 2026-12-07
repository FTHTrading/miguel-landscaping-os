import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  addCents,
  applyBps,
  applyDiscountCents,
  calculateInvoiceTotals,
  formatUsd,
  formatUsdCompact,
  parseUsdInputToCents,
  subCents,
  toCents,
} from '../src/lib/money';
import { decryptSecretJson, encryptSecretJson } from '../src/lib/crypto';
import { DICTIONARY } from '../src/lib/i18n/dictionary';
import { NEIGHBORHOODS, SERVICE_CATALOG, estimateQuoteCents } from '../src/lib/neighborhoods';
import { appendProvenanceRecord, verifyProvenanceChain } from '../src/lib/provenance';
import { getBrandSettings, updateBrandSettings } from '../src/lib/repository';
import { PDF_CATALOG, generateFillablePdf } from '../src/lib/pdf-generator';
import { PDFDocument } from 'pdf-lib';
import QRCode from 'qrcode';

test('money.ts enforces exact BigInt integer arithmetic with zero float drift', () => {
  assert.equal(toCents(65n), 6500n);
  assert.equal(addCents(4500n, 1500n), 6000n);
  assert.equal(subCents(6500n, 2500n), 4000n);
  // 15% (1500 bps) of $65.00 = $9.75 (975n)
  assert.equal(applyBps(6500n, 1500n), 975n);
  // Half-up rounding check: 15% of 101 cents = 15.15 -> 15n; 50% of 3 cents = 1.5 -> 2n
  assert.equal(applyBps(3n, 5000n), 2n);

  const discount = applyDiscountCents(10000n, 500n, 1000n);
  assert.equal(discount, 1500n);

  const inv = calculateInvoiceTotals(10000n, 1500n, 700n, 1000n);
  assert.equal(inv.taxCents, 595n);
  assert.equal(inv.totalCents, 10095n);

  assert.equal(formatUsd(inv.totalCents), '$100.95');
  assert.equal(formatUsdCompact(6500n), '$65');
  assert.equal(formatUsdCompact(6550n), '$65.50');
  assert.equal(parseUsdInputToCents('$1,250.45'), 125045n);
});

test('crypto.ts AES-256-GCM encrypts, decrypts, and rejects tampered ciphertext', () => {
  const secret = { apiKey: 'KEY_TEST_123456', fromNumber: '+14075550194' };
  const packed = encryptSecretJson(secret);
  const decrypted = decryptSecretJson(packed);
  assert.deepEqual(decrypted, secret);

  const tampered = `${packed.slice(0, -2)}ff`;
  assert.throws(() => decryptSecretJson(tampered));
});

test('provenance.ts appends signed records and verifies unbroken chain', async () => {
  const rec = await appendProvenanceRecord('unit_test_event', 'test', 'test_001', {
    amountCents: '6500',
  });
  assert.ok(rec.sequenceNum >= 1);
  assert.equal(rec.recordDigest.length, 64);

  const check = await verifyProvenanceChain();
  assert.equal(check.valid, true);
  assert.ok(check.totalRecords >= 1);
});

test('i18n dictionary maintains 100% key parity across EN, ES, and PT', () => {
  const flattenKeys = (obj: unknown, prefix = ''): string[] => {
    if (!obj || typeof obj !== 'object') return [prefix];
    return Object.entries(obj as Record<string, unknown>).flatMap(([k, v]) =>
      flattenKeys(v, prefix ? `${prefix}.${k}` : k),
    );
  };
  const enKeys = flattenKeys(DICTIONARY.en).sort();
  const esKeys = flattenKeys(DICTIONARY.es).sort();
  const ptKeys = flattenKeys(DICTIONARY.pt).sort();
  assert.deepEqual(esKeys, enKeys);
  assert.deepEqual(ptKeys, enKeys);
});

test('neighborhoods.ts covers all 7 Central Florida markets and integer quote bands', () => {
  assert.equal(NEIGHBORHOODS.length, 7);
  assert.ok(SERVICE_CATALOG.length >= 4);
  const est = estimateQuoteCents('weekly_lawn_care', 'estate');
  assert.ok(est.minCents > 0n);
  assert.ok(est.maxCents > est.minCents);
});

test('UI components and i18n copy contain zero forbidden crypto jargon and zero emojis', () => {
  const forbiddenWords = [
    'web3',
    'blockchain',
    'crypto',
    'wallet',
    'token',
    'decentralized',
    'on-chain',
    'smart contract',
  ];
  const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

  const scanDirs = [
    path.join(process.cwd(), 'src', 'components'),
    path.join(process.cwd(), 'src', 'lib', 'i18n'),
  ];

  const collectFiles = (dir: string): string[] => {
    const out: string[] = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) out.push(...collectFiles(full));
      else if (/\.(ts|tsx)$/.test(entry.name)) out.push(full);
    }
    return out;
  };

  for (const dir of scanDirs) {
    for (const file of collectFiles(dir)) {
      const content = fs.readFileSync(file, 'utf8');
      assert.equal(
        emojiRegex.test(content),
        false,
        `Found forbidden emoji character in ${file}`,
      );
      // Skip ConnectionsVaultDrawer where metaAccessToken / provider token field names exist in code
      if (!file.endsWith('ConnectionsVaultDrawer.tsx')) {
        const lower = content.toLowerCase();
        for (const word of forbiddenWords) {
          assert.equal(
            lower.includes(word),
            false,
            `Found forbidden jargon "${word}" in ${file}`,
          );
        }
      }
    }
  }
});

test('qrcode generates valid SVG for NFC touchpoint URLs', async () => {
  const svg = await QRCode.toString('https://miguelslandscaping.com/tap/yard/prop_demo_01', {
    type: 'svg',
    margin: 1,
  });
  assert.ok(svg.includes('<svg'));
  assert.ok(svg.includes('</svg>'));
});

test('brand_settings read and update roundtrip cleanly', async () => {
  const initial = await getBrandSettings();
  assert.ok(initial.company_name.length > 0);
  const updated = await updateBrandSettings({
    company_name: initial.company_name,
    heritage_badge: initial.heritage_badge,
    primary_city: initial.primary_city,
    service_area: initial.service_area,
    phone_display: initial.phone_display,
    default_language: 'en',
    accent_preset: 'emerald',
  });
  assert.equal(updated.id, 'primary');
  assert.equal(updated.company_name, initial.company_name);
});

test('all 5 interactive AcroForm PDFs build cleanly with >= 8 fillable fields and static assets exist', async () => {
  for (const meta of PDF_CATALOG) {
    const bytes = await generateFillablePdf(meta.docType, {
      clientName: 'Sofia Morales',
      address: '1420 Lakeshore Blvd, St. Cloud FL',
      estimatedAmount: '$65.00',
    });
    assert.equal(Buffer.from(bytes.slice(0, 5)).toString('ascii'), '%PDF-');
    const loaded = await PDFDocument.load(bytes);
    const fields = loaded.getForm().getFields();
    assert.ok(
      fields.length >= 8,
      `Expected >= 8 interactive AcroForm fields in ${meta.docType}, got ${fields.length}`,
    );

    const staticPath = path.join(process.cwd(), 'public', 'downloads', meta.filename);
    assert.ok(fs.existsSync(staticPath), `Missing static PDF ${staticPath}`);
  }

  const requiredJpgs = [
    'hero-st-cloud.jpg',
    'waterfront-estate.jpg',
    'twilight-palms.jpg',
    'lake-nona-palms.jpg',
    'paver-hardscape.jpg',
    'before-lawn.jpg',
    'after-lawn.jpg',
  ];
  for (const imgName of requiredJpgs) {
    const full = path.join(process.cwd(), 'public', 'images', imgName);
    assert.ok(fs.existsSync(full), `Missing photo ${full}`);
    const data = fs.readFileSync(full);
    assert.ok(data.length > 20_000, `Photo ${imgName} unexpectedly small`);
    assert.equal(data[0], 0xff, `Photo ${imgName} missing JPEG magic byte 0xFF`);
    assert.equal(data[1], 0xd8, `Photo ${imgName} missing JPEG magic byte 0xD8`);
  }
});

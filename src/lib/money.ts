/**
 * Integer-only financial math utilities using BigInt cents (100n = $1.00).
 * Zero floating-point arithmetic is permitted in financial calculations.
 */

const BPS_DENOMINATOR = 10_000n;
const HALF_BPS = 5_000n;

export function toBigIntCents(value: bigint | number | string): bigint {
  if (typeof value === 'bigint') return value;
  if (typeof value === 'number') {
    if (!Number.isInteger(value)) {
      throw new Error(`Expected integer cents, received non-integer number: ${value}`);
    }
    return BigInt(value);
  }
  const trimmed = value.trim();
  if (!/^-?\d+$/.test(trimmed)) {
    throw new Error(`Invalid integer cent string: "${value}"`);
  }
  return BigInt(trimmed);
}

export function toCents(dollarsInteger: bigint): bigint {
  return dollarsInteger * 100n;
}

export function addCents(a: bigint, b: bigint): bigint {
  return a + b;
}

export function subCents(a: bigint, b: bigint): bigint {
  return a - b;
}

/**
 * Half-up integer basis-points calculation (100 bps = 1%).
 * Never emits floating-point dust.
 */
export function applyBps(amountCents: bigint, bps: bigint): bigint {
  if (amountCents < 0n || bps < 0n) {
    throw new Error('Negative values are not allowed in applyBps');
  }
  if (amountCents === 0n || bps === 0n) return 0n;
  return (amountCents * bps + HALF_BPS) / BPS_DENOMINATOR;
}

export function applyDiscountCents(
  subtotalCents: bigint,
  flatDiscountCents: bigint = 0n,
  discountBps: bigint = 0n,
): bigint {
  const pctDiscount = applyBps(subtotalCents, discountBps);
  const combined = flatDiscountCents + pctDiscount;
  return combined > subtotalCents ? subtotalCents : combined;
}

export interface InvoiceTotalBreakdown {
  subtotalCents: bigint;
  discountCents: bigint;
  taxCents: bigint;
  tipCents: bigint;
  totalCents: bigint;
}

/**
 * Computes exact integer-cent invoice totals.
 * Florida landscaping maintenance is typically tax-exempt; material/hardscape taxBps can be passed explicitly (e.g. 750n for 7.5%).
 */
export function calculateInvoiceTotals(
  subtotalCents: bigint,
  discountCents: bigint = 0n,
  taxBps: bigint = 0n,
  tipCents: bigint = 0n,
): InvoiceTotalBreakdown {
  const clampedDiscount = discountCents > subtotalCents ? subtotalCents : discountCents;
  const taxableBase = subtotalCents - clampedDiscount;
  const taxCents = applyBps(taxableBase, taxBps);
  const safeTip = tipCents < 0n ? 0n : tipCents;
  const totalCents = taxableBase + taxCents + safeTip;

  return {
    subtotalCents,
    discountCents: clampedDiscount,
    taxCents,
    tipCents: safeTip,
    totalCents,
  };
}

/**
 * Formats integer cents as USD (e.g. 6500n -> "$65.00") using pure integer division/modulo.
 */
export function formatUsd(centsInput: bigint | number | string): string {
  const cents = toBigIntCents(centsInput);
  const negative = cents < 0n;
  const abs = negative ? -cents : cents;
  const dollars = abs / 100n;
  const rem = abs % 100n;
  const dollarStr = dollars.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const centStr = rem.toString().padStart(2, '0');
  return `${negative ? '-' : ''}$${dollarStr}.${centStr}`;
}

/**
 * Formats whole-dollar estimates cleanly when cents are 00 (e.g., "$65" or "$65.50").
 */
export function formatUsdCompact(centsInput: bigint | number | string): string {
  const cents = toBigIntCents(centsInput);
  const rem = (cents < 0n ? -cents : cents) % 100n;
  const full = formatUsd(cents);
  return rem === 0n ? full.slice(0, -3) : full;
}

/**
 * Parses a decimal USD string like "45.50" or "$1,250.00" into exact BigInt cents without parseFloat.
 */
export function parseUsdInputToCents(input: string): bigint {
  const cleaned = input.replace(/[$,\s]/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) {
    throw new Error(`Invalid USD input: "${input}"`);
  }
  const [dollarsPart, centsPart = ''] = cleaned.split('.');
  const dollars = BigInt(dollarsPart);
  const cents = BigInt(centsPart.padEnd(2, '0'));
  return dollars * 100n + cents;
}

export function centsToJsonNumber(cents: bigint): number {
  const maxSafe = BigInt(Number.MAX_SAFE_INTEGER);
  if (cents > maxSafe || cents < -maxSafe) {
    throw new Error('Cent value exceeds Number.MAX_SAFE_INTEGER');
  }
  return Number(cents);
}

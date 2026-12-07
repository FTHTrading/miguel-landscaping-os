import { NextResponse } from 'next/server';
import { NEIGHBORHOODS, SERVICE_CATALOG } from '@/lib/neighborhoods';
import { formatUsdCompact } from '@/lib/money';

export const runtime = 'nodejs';

export async function GET() {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

  const lines: string[] = [
    "# Miguel's Landscaping Company — Central Florida Operating System",
    '',
    '> Serving St. Cloud, Lake Nona, Kissimmee, Harmony, Narcoossee, Hunters Creek, and Winter Park, FL for nearly 20 years (Est. 2006).',
    '> Trilingual operations: English (en), Spanish (es), Portuguese (pt).',
    '> Phone: (407) 555-0194 | Counties: Osceola & Orange Counties, Florida',
    '',
    '## Core Services & Transparent Price Bands',
    ...SERVICE_CATALOG.map(
      (s) =>
        `- ${s.name.en} (\`${s.id}\`): ${formatUsdCompact(s.basePriceCents)}–${formatUsdCompact(s.maxPriceCents)} | ${s.summary.en}`,
    ),
    '',
    '## Service Neighborhoods & Local Pages',
    ...NEIGHBORHOODS.map(
      (n) =>
        `- [${n.name}, FL (${n.zipCodes.join(', ')})](${baseUrl}/areas/${n.slug}): ${n.turfFocus}; ${n.palmFocus}`,
    ),
    '',
    '## Machine-Readable Booking & Quote Endpoints (Agentic Optimization)',
    `- Service & Neighborhood Catalog (GET): ${baseUrl}/api/agent/catalog`,
    `- Instant Quote & Route Request (POST): ${baseUrl}/api/agent/quote`,
    `- Live St. Cloud / Orlando Weather & Rain-Delay Status (GET): ${baseUrl}/api/weather`,
    `- AI Plugin Manifest: ${baseUrl}/.well-known/ai-plugin.json`,
  ];

  return new NextResponse(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  });
}

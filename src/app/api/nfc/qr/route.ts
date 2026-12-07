import { NextRequest, NextResponse } from 'next/server';
import QRCode from 'qrcode';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const relPath = req.nextUrl.searchParams.get('path') || '/';
  const safePath = relPath.startsWith('/') ? relPath : `/${relPath}`;
  const origin = process.env.NEXT_PUBLIC_SITE_URL || req.nextUrl.origin;
  const targetUrl = `${origin.replace(/\/$/, '')}${safePath}`;

  try {
    const svg = await QRCode.toString(targetUrl, {
      type: 'svg',
      margin: 1,
      width: 220,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    });
    return new NextResponse(svg, {
      headers: {
        'Content-Type': 'image/svg+xml; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'QR generation failed' },
      { status: 500 },
    );
  }
}

import { NextRequest, NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { z } from 'zod';
import { createLeadAndStageSms, listLeads } from '@/lib/repository';

export const runtime = 'nodejs';

const QuoteInputSchema = z.object({
  name: z.string().min(2).max(100),
  phone: z.string().min(7).max(30),
  email: z.string().optional().default(''),
  address: z.string().min(4).max(180),
  neighborhoodSlug: z.string().min(2).max(60),
  serviceType: z.string().min(2).max(60),
  lotSizeTier: z.enum(['compact', 'standard', 'estate', 'acreage']).default('standard'),
  preferredLanguage: z.enum(['en', 'es', 'pt']).default('en'),
  photoDataUrl: z.string().optional().default(''),
  notes: z.string().optional().default(''),
});

function persistOptionalPhoto(dataUrl: string): string {
  if (!dataUrl || !dataUrl.startsWith('data:image/')) return '';
  const match = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) return '';
  const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length > 5 * 1024 * 1024) return '';
  const dir = path.join(process.cwd(), 'public', 'uploads', 'quotes');
  fs.mkdirSync(dir, { recursive: true });
  const filename = `quote_${crypto.randomBytes(6).toString('hex')}.${ext}`;
  fs.writeFileSync(path.join(dir, filename), buffer);
  return `/uploads/quotes/${filename}`;
}

export async function GET() {
  const leads = await listLeads();
  return NextResponse.json({ leads });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = QuoteInputSchema.parse(body);
    const photoUrl = persistOptionalPhoto(parsed.photoDataUrl);
    const result = await createLeadAndStageSms({
      ...parsed,
      photoUrl,
    });
    return NextResponse.json({ ok: true, ...result }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Unable to calculate quote' },
      { status: 400 },
    );
  }
}

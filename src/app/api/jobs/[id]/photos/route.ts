import { NextRequest, NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { appendProvenanceRecord } from '@/lib/provenance';
import { stageSocialPostsForJob } from '@/lib/agents';

export const runtime = 'nodejs';

const PhotoUploadSchema = z.object({
  kind: z.enum(['before', 'after']),
  dataUrl: z.string().min(20),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const parsed = PhotoUploadSchema.parse(await req.json());

    const match = /^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,([A-Za-z0-9+/=]+)$/.exec(
      parsed.dataUrl,
    );
    if (!match) {
      return NextResponse.json(
        { ok: false, error: 'Invalid image data URL format' },
        { status: 400 },
      );
    }

    const rawExt = match[1];
    const ext = rawExt === 'jpeg' ? 'jpg' : rawExt === 'svg+xml' ? 'svg' : rawExt;
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length > 6 * 1024 * 1024) {
      return NextResponse.json(
        { ok: false, error: 'Image exceeds 6MB upload limit' },
        { status: 413 },
      );
    }

    const db = await getDb();
    const existing = await db.query<{ id: string }>('SELECT id FROM jobs WHERE id = ?', [id]);
    if (existing.length === 0) {
      return NextResponse.json({ ok: false, error: 'Job not found' }, { status: 404 });
    }

    const dir = path.join(process.cwd(), 'public', 'uploads', 'jobs');
    fs.mkdirSync(dir, { recursive: true });
    const filename = `${id}_${parsed.kind}_${crypto.randomBytes(4).toString('hex')}.${ext}`;
    fs.writeFileSync(path.join(dir, filename), buffer);
    const photoUrl = `/uploads/jobs/${filename}`;

    const column = parsed.kind === 'before' ? 'before_photo_url' : 'after_photo_url';
    await db.execute(`UPDATE jobs SET ${column} = ? WHERE id = ?`, [photoUrl, id]);

    await appendProvenanceRecord(`job_${parsed.kind}_photo_verified`, 'job', id, {
      photoUrl,
      bytes: buffer.length,
    });

    let stagedSocialCodes: string[] = [];
    if (parsed.kind === 'after') {
      stagedSocialCodes = await stageSocialPostsForJob(id, photoUrl);
    }

    return NextResponse.json({
      ok: true,
      photoUrl,
      stagedSocialCodes,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Photo upload failed' },
      { status: 400 },
    );
  }
}

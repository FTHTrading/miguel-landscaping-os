import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb, newId } from '@/lib/db';
import { listNfcTags } from '@/lib/repository';

export const runtime = 'nodejs';

const CreateTagSchema = z.object({
  tagType: z.enum(['crew', 'equip', 'yard']),
  targetId: z.string().min(2),
  label: z.string().min(2).max(120),
});

export async function GET() {
  const tags = await listNfcTags();
  return NextResponse.json({ tags });
}

export async function POST(req: NextRequest) {
  try {
    const parsed = CreateTagSchema.parse(await req.json());
    const db = await getDb();
    const id = newId(parsed.tagType);
    const deepLink = `/tap/${parsed.tagType}/${parsed.targetId}`;
    await db.execute(
      `INSERT INTO nfc_tags (id, tag_type, target_id, label, deep_link, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, parsed.tagType, parsed.targetId, parsed.label, deepLink, new Date().toISOString()],
    );
    return NextResponse.json({ ok: true, id, deepLink }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Unable to create NFC tag' },
      { status: 400 },
    );
  }
}

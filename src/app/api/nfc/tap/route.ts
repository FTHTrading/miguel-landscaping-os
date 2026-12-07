import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb, newId } from '@/lib/db';
import { appendProvenanceRecord } from '@/lib/provenance';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const tagType = req.nextUrl.searchParams.get('tagType') || '';
  const tagId = req.nextUrl.searchParams.get('tagId') || '';
  const db = await getDb();

  const tags = await db.query<Record<string, unknown>>(
    'SELECT * FROM nfc_tags WHERE (tag_type = ? AND target_id = ?) OR id = ? LIMIT 1',
    [tagType, tagId, tagId],
  );
  const tag = tags[0] || null;

  let target: Record<string, unknown> | null = null;
  let recentJobs: Record<string, unknown>[] = [];

  if (tagType === 'crew') {
    const crews = await db.query<Record<string, unknown>>(
      'SELECT * FROM crews WHERE id = ? LIMIT 1',
      [tagId],
    );
    target = crews[0] || null;
    if (target) {
      recentJobs = await db.query<Record<string, unknown>>(
        `SELECT j.*, p.address, p.city FROM jobs j JOIN properties p ON p.id = j.property_id WHERE j.crew_id = ? ORDER BY j.scheduled_date DESC LIMIT 5`,
        [tagId],
      );
    }
  } else if (tagType === 'equip') {
    const eq = await db.query<Record<string, unknown>>(
      'SELECT * FROM equipment WHERE id = ? LIMIT 1',
      [tagId],
    );
    target = eq[0] || null;
  } else if (tagType === 'yard') {
    const props = await db.query<Record<string, unknown>>(
      `SELECT p.*, c.name AS client_name, c.referral_code
       FROM properties p
       JOIN clients c ON c.id = p.client_id
       WHERE p.id = ? LIMIT 1`,
      [tagId],
    );
    target = props[0] || null;
    if (target) {
      recentJobs = await db.query<Record<string, unknown>>(
        'SELECT * FROM jobs WHERE property_id = ? ORDER BY scheduled_date DESC LIMIT 5',
        [tagId],
      );
    }
  }

  return NextResponse.json({ tag, target, recentJobs });
}

const TapActionSchema = z.object({
  tagType: z.enum(['crew', 'equip', 'yard']),
  tagId: z.string().min(1),
  action: z.string().min(2).max(60),
  actorLabel: z.string().min(1).max(80).default('Field Tap'),
  lat: z.string().optional().default(''),
  lng: z.string().optional().default(''),
  engineHours: z.number().int().min(0).optional(),
  fuelChecked: z.boolean().optional(),
  oilChecked: z.boolean().optional(),
  bladeSharpened: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const parsed = TapActionSchema.parse(await req.json());
    const db = await getDb();
    const now = new Date().toISOString();

    let tags = await db.query<{ id: string }>(
      'SELECT id FROM nfc_tags WHERE (tag_type = ? AND target_id = ?) OR id = ? LIMIT 1',
      [parsed.tagType, parsed.tagId, parsed.tagId],
    );

    let resolvedTagRowId = tags[0]?.id;
    if (!resolvedTagRowId) {
      resolvedTagRowId = newId(parsed.tagType);
      await db.execute(
        `INSERT INTO nfc_tags (id, tag_type, target_id, label, deep_link, tap_count, last_tapped_at, created_at)
         VALUES (?, ?, ?, ?, ?, 1, ?, ?)`,
        [
          resolvedTagRowId,
          parsed.tagType,
          parsed.tagId,
          `${parsed.tagType.toUpperCase()} ${parsed.tagId}`,
          `/tap/${parsed.tagType}/${parsed.tagId}`,
          now,
          now,
        ],
      );
    } else {
      await db.execute(
        'UPDATE nfc_tags SET tap_count = tap_count + 1, last_tapped_at = ? WHERE id = ?',
        [now, resolvedTagRowId],
      );
    }

    if (parsed.tagType === 'crew') {
      const nextStatus =
        parsed.action === 'clock_in'
          ? 'clocked_in'
          : parsed.action === 'clock_out'
            ? 'clocked_out'
            : undefined;
      if (nextStatus) {
        await db.execute(
          `UPDATE crews SET status = ?, last_clock_in_at = ?, last_lat = ?, last_lng = ? WHERE id = ?`,
          [nextStatus, now, parsed.lat || null, parsed.lng || null, parsed.tagId],
        );
      }
    } else if (parsed.tagType === 'equip') {
      const eqRows = await db.query<{
        id: string;
        engine_hours: number;
        hours_since_blade_service: number;
      }>('SELECT id, engine_hours, hours_since_blade_service FROM equipment WHERE id = ?', [
        parsed.tagId,
      ]);
      if (eqRows.length > 0) {
        const eq = eqRows[0];
        const nextHours = parsed.engineHours ?? Number(eq.engine_hours);
        const delta = Math.max(0, nextHours - Number(eq.engine_hours));
        const bladeHours = parsed.bladeSharpened
          ? 0
          : Number(eq.hours_since_blade_service) + delta;
        const eqStatus = parsed.action === 'checkout' ? 'checked_out' : 'ready';
        await db.execute(
          `UPDATE equipment SET engine_hours = ?, hours_since_blade_service = ?, fuel_checked = ?, oil_checked = ?, status = ? WHERE id = ?`,
          [
            nextHours,
            bladeHours,
            parsed.fuelChecked === false ? 0 : 1,
            parsed.oilChecked === false ? 0 : 1,
            eqStatus,
            parsed.tagId,
          ],
        );
      }
    }

    const eventId = newId('nfcev');
    await db.execute(
      `INSERT INTO nfc_events (id, tag_id, tag_type, action, actor_label, lat, lng, metadata_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        eventId,
        resolvedTagRowId,
        parsed.tagType,
        parsed.action,
        parsed.actorLabel,
        parsed.lat,
        parsed.lng,
        JSON.stringify({
          engineHours: parsed.engineHours,
          bladeSharpened: parsed.bladeSharpened,
        }),
        now,
      ],
    );

    const record = await appendProvenanceRecord(
      `nfc_${parsed.tagType}_${parsed.action}`,
      parsed.tagType,
      parsed.tagId,
      {
        eventId,
        lat: parsed.lat,
        lng: parsed.lng,
        action: parsed.action,
      },
    );

    return NextResponse.json({
      ok: true,
      eventId,
      recordId: record.id,
      timestamp: now,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'NFC tap recording failed' },
      { status: 400 },
    );
  }
}

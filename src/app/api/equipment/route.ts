import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createEquipment, listEquipment } from '@/lib/repository';
import { getDb, newId } from '@/lib/db';
import { appendProvenanceRecord } from '@/lib/provenance';

export const runtime = 'nodejs';

const CreateEquipmentSchema = z.object({
  name: z.string().min(2).max(80),
  category: z.string().min(2).max(60),
  serialNumber: z.string().min(2).max(60),
  engineHours: z.number().int().min(0).max(50000).default(0),
  assignedCrewId: z.string().nullable().optional(),
});

const LogEquipmentSchema = z.object({
  id: z.string().min(2),
  crewId: z.string().nullable().optional(),
  action: z.enum(['checkout', 'checkin', 'blade_service', 'fuel_oil_check']),
  engineHours: z.number().int().min(0).max(50000),
  fuelChecked: z.boolean().default(true),
  oilChecked: z.boolean().default(true),
  bladeSharpened: z.boolean().default(false),
  notes: z.string().optional().default(''),
});

export async function GET() {
  const equipment = await listEquipment();
  return NextResponse.json({ equipment });
}

export async function POST(req: NextRequest) {
  try {
    const parsed = CreateEquipmentSchema.parse(await req.json());
    const result = await createEquipment(parsed);
    return NextResponse.json({ ok: true, ...result }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Unable to add equipment' },
      { status: 400 },
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const parsed = LogEquipmentSchema.parse(await req.json());
    const db = await getDb();
    const existing = await db.query<{
      id: string;
      engine_hours: number;
      hours_since_blade_service: number;
    }>('SELECT id, engine_hours, hours_since_blade_service FROM equipment WHERE id = ?', [
      parsed.id,
    ]);
    if (existing.length === 0) {
      return NextResponse.json({ ok: false, error: 'Equipment not found' }, { status: 404 });
    }
    const eq = existing[0];
    const delta = Math.max(0, parsed.engineHours - Number(eq.engine_hours));
    const nextBladeHours = parsed.bladeSharpened
      ? 0
      : Number(eq.hours_since_blade_service) + delta;
    const nextStatus = parsed.action === 'checkout' ? 'checked_out' : 'ready';
    const now = new Date().toISOString();

    await db.execute(
      `UPDATE equipment
       SET engine_hours = ?, hours_since_blade_service = ?, fuel_checked = ?, oil_checked = ?, status = ?, last_serviced_at = ?
       WHERE id = ?`,
      [
        parsed.engineHours,
        nextBladeHours,
        parsed.fuelChecked ? 1 : 0,
        parsed.oilChecked ? 1 : 0,
        nextStatus,
        parsed.bladeSharpened ? now : null,
        parsed.id,
      ],
    );

    await db.execute(
      `INSERT INTO equipment_logs (id, equipment_id, crew_id, action, engine_hours_at_log, fuel_checked, oil_checked, blade_sharpened, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newId('eqlog'),
        parsed.id,
        parsed.crewId || null,
        parsed.action,
        parsed.engineHours,
        parsed.fuelChecked ? 1 : 0,
        parsed.oilChecked ? 1 : 0,
        parsed.bladeSharpened ? 1 : 0,
        parsed.notes,
        now,
      ],
    );

    await appendProvenanceRecord('equipment_log', 'equipment', parsed.id, {
      action: parsed.action,
      engineHours: parsed.engineHours,
      bladeSharpened: parsed.bladeSharpened,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Equipment log failed' },
      { status: 400 },
    );
  }
}

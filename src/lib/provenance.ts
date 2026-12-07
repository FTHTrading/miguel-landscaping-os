import { getDb, newId } from './db';
import { sha256Hex, hmacSha256Hex } from './crypto';

export interface ProvenanceVerifyResult {
  valid: boolean;
  totalRecords: number;
  latestSequence: number;
  latestDigest: string;
}

const GENESIS_DIGEST = '0'.repeat(64);

function canonicalize(obj: unknown): string {
  if (obj === null || typeof obj !== 'object') {
    return JSON.stringify(obj);
  }
  if (Array.isArray(obj)) {
    return `[${obj.map((item) => canonicalize(item)).join(',')}]`;
  }
  const entries = Object.entries(obj as Record<string, unknown>).sort(([a], [b]) =>
    a.localeCompare(b),
  );
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalize(v)}`).join(',')}}`;
}

/**
 * Silently anchors every job verification, NFC tap, photo proof, and invoice settlement
 * into an immutable SHA-256 chained + HMAC-SHA256 signed service record.
 */
export async function appendProvenanceRecord(
  eventType: string,
  entityType: string,
  entityId: string,
  payload: Record<string, unknown>,
): Promise<{ id: string; sequenceNum: number; recordDigest: string }> {
  const db = await getDb();
  const latest = await db.query<{ sequence_num: number; record_digest: string }>(
    'SELECT sequence_num, record_digest FROM provenance_records ORDER BY sequence_num DESC LIMIT 1',
  );

  const prevSequence = latest.length > 0 ? Number(latest[0].sequence_num) : 0;
  const sequenceNum = prevSequence + 1;
  const prevDigest = latest.length > 0 ? latest[0].record_digest : GENESIS_DIGEST;
  const createdAt = new Date().toISOString();
  const id = newId('rec');

  const payloadDigest = sha256Hex(canonicalize(payload));
  const recordInput = `${sequenceNum}|${id}|${eventType}|${entityType}|${entityId}|${payloadDigest}|${prevDigest}|${createdAt}`;
  const recordDigest = sha256Hex(recordInput);
  const signatureHex = hmacSha256Hex(recordDigest);

  await db.execute(
    `INSERT INTO provenance_records (sequence_num, id, event_type, entity_type, entity_id, payload_digest, prev_digest, record_digest, signature_hex, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      sequenceNum,
      id,
      eventType,
      entityType,
      entityId,
      payloadDigest,
      prevDigest,
      recordDigest,
      signatureHex,
      createdAt,
    ],
  );

  return { id, sequenceNum, recordDigest };
}

export async function verifyProvenanceChain(): Promise<ProvenanceVerifyResult> {
  const db = await getDb();
  const rows = await db.query<{
    sequence_num: number;
    id: string;
    event_type: string;
    entity_type: string;
    entity_id: string;
    payload_digest: string;
    prev_digest: string;
    record_digest: string;
    signature_hex: string;
    created_at: string;
  }>('SELECT * FROM provenance_records ORDER BY sequence_num ASC');

  if (rows.length === 0) {
    return {
      valid: true,
      totalRecords: 0,
      latestSequence: 0,
      latestDigest: GENESIS_DIGEST,
    };
  }

  let expectedPrev = GENESIS_DIGEST;
  for (const row of rows) {
    if (row.prev_digest !== expectedPrev) {
      return {
        valid: false,
        totalRecords: rows.length,
        latestSequence: Number(row.sequence_num),
        latestDigest: row.record_digest,
      };
    }
    const recordInput = `${row.sequence_num}|${row.id}|${row.event_type}|${row.entity_type}|${row.entity_id}|${row.payload_digest}|${row.prev_digest}|${row.created_at}`;
    const expectedDigest = sha256Hex(recordInput);
    const expectedSig = hmacSha256Hex(expectedDigest);
    if (row.record_digest !== expectedDigest || row.signature_hex !== expectedSig) {
      return {
        valid: false,
        totalRecords: rows.length,
        latestSequence: Number(row.sequence_num),
        latestDigest: row.record_digest,
      };
    }
    expectedPrev = row.record_digest;
  }

  const last = rows[rows.length - 1];
  return {
    valid: true,
    totalRecords: rows.length,
    latestSequence: Number(last.sequence_num),
    latestDigest: last.record_digest,
  };
}

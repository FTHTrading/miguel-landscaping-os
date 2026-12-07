import { NextRequest, NextResponse } from 'next/server';
import { detectLanguageFromText } from '@/lib/agents';
import { createLeadAndStageSms } from '@/lib/repository';
import { NEIGHBORHOODS } from '@/lib/neighborhoods';

export const runtime = 'nodejs';

/**
 * Telnyx Inbound SMS/MMS Webhook.
 * Automatically detects EN/ES/PT, parses neighborhood/service cues, and stages an instant reply.
 */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      data?: {
        event_type?: string;
        payload?: {
          from?: { phone_number?: string };
          text?: string;
          media?: Array<{ url?: string }>;
        };
      };
      from?: string;
      text?: string;
    };

    const payload = body.data?.payload;
    const senderPhone = payload?.from?.phone_number || body.from || '';
    const text = payload?.text || body.text || '';
    const mediaUrl = payload?.media?.[0]?.url || '';

    if (!senderPhone || !text) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const lang = detectLanguageFromText(text);
    const lower = text.toLowerCase();

    const matchedArea =
      NEIGHBORHOODS.find(
        (n) =>
          lower.includes(n.name.toLowerCase()) ||
          n.zipCodes.some((zip) => lower.includes(zip)),
      )?.slug || 'st-cloud';

    let serviceType = 'weekly_lawn_care';
    if (/palm|tree|trim|poda|palmera|palmeira/.test(lower)) serviceType = 'palm_hurricane_trim';
    else if (/sod|mulch|césped|grama|cipr/.test(lower)) serviceType = 'sod_mulch_refresh';
    else if (/paver|hardscape|estate|diseñ|paisag/.test(lower))
      serviceType = 'full_estate_landscape';

    const result = await createLeadAndStageSms({
      name: 'SMS Yard Lead',
      phone: senderPhone,
      address: text.slice(0, 120),
      neighborhoodSlug: matchedArea,
      serviceType,
      lotSizeTier: 'standard',
      preferredLanguage: lang,
      photoUrl: mediaUrl,
      source: 'telnyx_sms',
      notes: `Inbound SMS: ${text}`,
    });

    return NextResponse.json({ ok: true, detectedLanguage: lang, ...result });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Telnyx SMS webhook failed' },
      { status: 400 },
    );
  }
}

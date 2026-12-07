import { NextRequest, NextResponse } from 'next/server';
import { stageMissedCallTextBack } from '@/lib/agents';

export const runtime = 'nodejs';

/**
 * Telnyx Call Control Voice Webhook.
 * Handles inbound call events and stages a localized Missed-Call Text-Back in the Approval Queue.
 */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      data?: {
        event_type?: string;
        payload?: {
          from?: string;
          caller_id_name?: string;
          call_control_id?: string;
          hangup_cause?: string;
          digits?: string;
        };
      };
      from?: string;
      preferredLanguage?: 'en' | 'es' | 'pt';
    };

    const eventType = body.data?.event_type || 'call.hangup';
    const payload = body.data?.payload || {};
    const callerPhone = payload.from || body.from || '';

    if (!callerPhone) {
      return NextResponse.json({ ok: true, ignored: true, reason: 'No caller phone present' });
    }

    const digitLang: 'en' | 'es' | 'pt' =
      payload.digits === '2'
        ? 'es'
        : payload.digits === '3'
          ? 'pt'
          : body.preferredLanguage || 'en';

    const missedCauses = ['no_answer', 'user_busy', 'timeout', 'normal_clearing', 'originator_cancel'];
    const shouldTextBack =
      eventType === 'call.hangup' ||
      eventType === 'call.missed' ||
      missedCauses.includes(payload.hangup_cause || '');

    if (shouldTextBack) {
      const staged = await stageMissedCallTextBack({
        callerPhone,
        callerName: payload.caller_id_name,
        preferredLanguage: digitLang,
        callControlId: payload.call_control_id,
      });
      return NextResponse.json({ ok: true, staged });
    }

    return NextResponse.json({
      ok: true,
      eventType,
      afterHoursPrompt:
        'Thank you for calling Miguel’s Landscaping in St. Cloud & Greater Orlando. Press 1 for English, 2 para Español, 3 para Português, or text your address for a 30-second quote.',
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Telnyx voice webhook failed' },
      { status: 400 },
    );
  }
}

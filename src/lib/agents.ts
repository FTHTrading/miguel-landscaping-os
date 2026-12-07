import { getDb, newApprovalCode, newId, readVaultSecret } from './db';
import { appendProvenanceRecord } from './provenance';
import { getLiveCentralFloridaWeather } from './weather';
import { listJobs } from './repository';
import { getNeighborhoodBySlug } from './neighborhoods';

export function detectLanguageFromText(text: string): 'en' | 'es' | 'pt' {
  const lower = text.toLowerCase();
  if (
    /\b(olá|ola|grama|gramado|orçamento|orcamento|quintal|poda|obrigado|bom dia|boa tarde|você|voce)\b/.test(
      lower,
    )
  ) {
    return 'pt';
  }
  if (
    /\b(hola|césped|cesped|patio|cotización|cotizacion|palmeras|gracias|buenos días|buenas tardes|jardín|jardin)\b/.test(
      lower,
    )
  ) {
    return 'es';
  }
  return 'en';
}

export async function stageMissedCallTextBack(input: {
  callerPhone: string;
  callerName?: string;
  preferredLanguage?: 'en' | 'es' | 'pt';
  callControlId?: string;
}) {
  const db = await getDb();
  const lang = input.preferredLanguage || 'en';
  const now = new Date().toISOString();
  const leadId = newId('lead');

  await db.execute(
    `INSERT INTO leads (id, name, phone, email, address, neighborhood_slug, service_type, lot_size_tier, preferred_language, estimated_min_cents, estimated_max_cents, source, status, notes, created_at)
     VALUES (?, ?, ?, '', 'Pending SMS Reply', 'st-cloud', 'weekly_lawn_care', 'standard', ?, 4500, 9500, 'telnyx_missed_call', 'new', ?, ?)`,
    [
      leadId,
      input.callerName || 'Inbound Caller',
      input.callerPhone,
      lang,
      `Missed call webhook ${input.callControlId || ''}`.trim(),
      now,
    ],
  );

  const bodies: Record<'en' | 'es' | 'pt', string> = {
    en: "Hey! Miguel's crew is out on a lawn right now—text us your address or a quick photo of your yard for a fast 30-second quote across St. Cloud & Orlando.",
    es: '¡Hola! El equipo de Miguel está cortando un césped en este momento—envíenos su dirección o una foto de su patio para darle una cotización rápida en St. Cloud y Orlando.',
    pt: 'Olá! A equipe do Miguel está em atendimento agora—envie seu endereço ou uma foto do seu quintal para receber um orçamento rápido em St. Cloud e Orlando.',
  };

  const approvalCode = newApprovalCode();
  const approvalId = newId('apr');
  await db.execute(
    `INSERT INTO outbound_approvals (id, approval_code, channel, recipient, language, subject_or_title, body_text, related_entity_type, related_entity_id, status, created_at)
     VALUES (?, ?, 'sms', ?, ?, ?, ?, 'lead', ?, 'pending_approval', ?)`,
    [
      approvalId,
      approvalCode,
      input.callerPhone,
      lang,
      'Telnyx Missed-Call Text-Back',
      bodies[lang],
      leadId,
      now,
    ],
  );

  await appendProvenanceRecord('missed_call_staged', 'lead', leadId, {
    callerPhone: input.callerPhone,
    approvalCode,
  });

  return { leadId, approvalCode, lang };
}

export async function runWeatherRouteShifter(forceTrigger = false) {
  const db = await getDb();
  const weather = await getLiveCentralFloridaWeather(true);
  const allJobs = await listJobs();
  const scheduled = allJobs.filter((j) => j.status === 'scheduled');

  if (!weather.rainDelayRecommended && !forceTrigger) {
    return {
      shiftedCount: 0,
      weather,
      stagedCodes: [] as string[],
      message: 'Live radar shows clear routing conditions across St. Cloud & Orlando. No jobs shifted.',
    };
  }

  const now = new Date().toISOString();
  const stagedCodes: string[] = [];

  for (const job of scheduled) {
    await db.execute(
      "UPDATE jobs SET status = 'weather_rescheduled', notes = ? WHERE id = ?",
      [
        `${job.notes ? `${job.notes} | ` : ''}Weather shift: ${weather.rainDelayReason}`,
        job.id,
      ],
    );

    const lang: 'en' | 'es' | 'pt' =
      job.client_language === 'es' || job.client_language === 'pt'
        ? job.client_language
        : 'en';
    const areaName = getNeighborhoodBySlug(job.neighborhood_slug)?.name || job.city;

    const templates: Record<'en' | 'es' | 'pt', string> = {
      en: `Hi ${job.client_name}, this is Miguel's Landscaping. Rain and storm cells in ${areaName} (${weather.rainDelayReason}) are passing through your route window. To protect your turf from ruts, we have shifted today's visit (${job.address}) to our next dry window tomorrow morning. Reply if you need a different time.`,
      es: `Hola ${job.client_name}, le saluda Miguel's Landscaping. Lluvias en ${areaName} están pasando por su ruta. Para proteger su césped, movimos la visita de hoy (${job.address}) a la próxima ventana seca mañana por la mañana.`,
      pt: `Olá ${job.client_name}, aqui é a equipe do Miguel's Landscaping. Chuvas em ${areaName} estão passando pela sua rota. Para proteger o seu gramado, movemos a visita de hoje (${job.address}) para a próxima janela seca amanhã cedo.`,
    };

    const code = newApprovalCode();
    stagedCodes.push(code);
    await db.execute(
      `INSERT INTO outbound_approvals (id, approval_code, channel, recipient, language, subject_or_title, body_text, related_entity_type, related_entity_id, status, created_at)
       VALUES (?, ?, 'sms', ?, ?, ?, ?, 'job', ?, 'pending_approval', ?)`,
      [
        newId('apr'),
        code,
        job.client_phone,
        lang,
        `Rain-Delay Route Notice (${areaName})`,
        templates[lang],
        job.id,
        now,
      ],
    );
  }

  await appendProvenanceRecord('weather_route_shift', 'weather', 'central_fl', {
    shiftedCount: scheduled.length,
    reason: weather.rainDelayReason,
  });

  return {
    shiftedCount: scheduled.length,
    weather,
    stagedCodes,
    message:
      scheduled.length > 0
        ? `Shifted ${scheduled.length} scheduled stop(s) and staged polite homeowner SMS alerts for approval.`
        : 'Rain-delay check active, no pending scheduled stops to shift.',
  };
}

export async function stageSocialPostsForJob(jobId: string, photoUrl: string) {
  const db = await getDb();
  const jobs = await listJobs();
  const job = jobs.find((j) => j.id === jobId);
  if (!job) return [];

  const areaName = getNeighborhoodBySlug(job.neighborhood_slug)?.name || job.city;
  const now = new Date().toISOString();
  const drafts: Array<{ channel: string; lang: 'en' | 'es' | 'pt'; title: string; body: string }> = [
    {
      channel: 'social_instagram',
      lang: 'en',
      title: `Instagram Spotlight — ${areaName}`,
      body: `Freshly completed ${job.title} in ${areaName}, FL. Crisp St. Augustine lines, clean edges, and Florida-tough palm care backed by 19+ years in Central Florida. Book your 30-second quote online. #StCloudFL #LakeNona #OrlandoLandscaping`,
    },
    {
      channel: 'social_facebook',
      lang: 'es',
      title: `Facebook Showcase — ${areaName}`,
      body: `Trabajo terminado en ${areaName}: ${job.title}. Más de 19 años cuidando residencias en St. Cloud, Lake Nona y Orlando con servicio bilingüe y fotos verificadas.`,
    },
    {
      channel: 'google_business_profile',
      lang: 'pt',
      title: `Google Business Update — ${areaName}`,
      body: `Serviço concluído em ${areaName}, FL: ${job.title}. Qualidade, pontualidade e cuidado com gramados St. Augustine e Zoysia na Flórida Central.`,
    },
  ];

  const codes: string[] = [];
  for (const d of drafts) {
    const code = newApprovalCode();
    codes.push(code);
    await db.execute(
      `INSERT INTO outbound_approvals (id, approval_code, channel, recipient, language, subject_or_title, body_text, media_url, related_entity_type, related_entity_id, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'job', ?, 'pending_approval', ?)`,
      [
        newId('apr'),
        code,
        d.channel,
        d.channel === 'google_business_profile' ? 'Google Business Profile' : 'Meta Social Pages',
        d.lang,
        d.title,
        d.body,
        photoUrl,
        job.id,
        now,
      ],
    );
  }
  return codes;
}

export async function stageReputationAndNeighborOffers(jobId: string) {
  const db = await getDb();
  const jobs = await listJobs();
  const job = jobs.find((j) => j.id === jobId);
  if (!job) return [];

  const lang: 'en' | 'es' | 'pt' =
    job.client_language === 'es' || job.client_language === 'pt' ? job.client_language : 'en';
  const areaName = getNeighborhoodBySlug(job.neighborhood_slug)?.name || job.city;
  const now = new Date().toISOString();

  const reviewMsg: Record<'en' | 'es' | 'pt', string> = {
    en: `Thank you for choosing Miguel's Landscaping at ${job.address}! Your before & after yard photos are ready in your Client Portal. If your lawn looks sharp, tap here to leave a quick 1-tap Google Review: https://g.page/r/miguels-landscaping-fl/review`,
    es: `¡Gracias por confiar en Miguel's Landscaping en ${job.address}! Sus fotos de antes y después están listas en su Portal. Si le gustó el resultado, déjenos una reseña en Google: https://g.page/r/miguels-landscaping-fl/review`,
    pt: `Obrigado por escolher a Miguel's Landscaping em ${job.address}! Suas fotos de antes e depois já estão no Portal do Cliente. Se gostou do resultado, deixe uma avaliação no Google: https://g.page/r/miguels-landscaping-fl/review`,
  };

  const referralMsg: Record<'en' | 'es' | 'pt', string> = {
    en: `Same-Street Route Offer for ${areaName}: Our crew is already on your block weekly! Share code NEIGHBOR25 with any neighbor on your street and both homes receive $25 off the next service.`,
    es: `Oferta para su calle en ${areaName}: ¡Nuestra cuadrilla ya pasa cada semana por su cuadra! Comparta el código NEIGHBOR25 y ambos hogares reciben $25 de descuento.`,
    pt: `Oferta para a sua rua em ${areaName}: Nossa equipe já passa toda semana no seu quarteirão! Compartilhe o código NEIGHBOR25 e ambos ganham $25 de desconto.`,
  };

  const code1 = newApprovalCode();
  const code2 = newApprovalCode();

  await db.execute(
    `INSERT INTO outbound_approvals (id, approval_code, channel, recipient, language, subject_or_title, body_text, related_entity_type, related_entity_id, status, created_at)
     VALUES (?, ?, 'sms', ?, ?, ?, ?, 'job', ?, 'pending_approval', ?)`,
    [
      newId('apr'),
      code1,
      job.client_phone,
      lang,
      `1-Tap Google Review Request (${areaName})`,
      reviewMsg[lang],
      job.id,
      now,
    ],
  );

  await db.execute(
    `INSERT INTO outbound_approvals (id, approval_code, channel, recipient, language, subject_or_title, body_text, related_entity_type, related_entity_id, status, created_at)
     VALUES (?, ?, 'sms', ?, ?, ?, ?, 'job', ?, 'pending_approval', ?)`,
    [
      newId('apr'),
      code2,
      job.client_phone,
      lang,
      `Same-Street Neighbor Offer (${areaName})`,
      referralMsg[lang],
      job.id,
      now,
    ],
  );

  return [code1, code2];
}

export async function decideOutboundApproval(
  identifier: string,
  decision: 'approve' | 'reject',
): Promise<{
  ok: boolean;
  status: string;
  providerStatus: string;
  approvalCode?: string;
}> {
  const db = await getDb();
  const rows = await db.query<{
    id: string;
    approval_code: string;
    channel: string;
    recipient: string;
    body_text: string;
    status: string;
  }>(
    'SELECT * FROM outbound_approvals WHERE id = ? OR approval_code = ? LIMIT 1',
    [identifier, identifier.toUpperCase()],
  );

  if (rows.length === 0) {
    return { ok: false, status: 'not_found', providerStatus: 'Approval item not found.' };
  }

  const item = rows[0];
  const now = new Date().toISOString();

  if (decision === 'reject') {
    await db.execute(
      "UPDATE outbound_approvals SET status = 'rejected', provider_status = 'Held by Admin', decided_at = ? WHERE id = ?",
      [now, item.id],
    );
    return {
      ok: true,
      status: 'rejected',
      providerStatus: 'Held by Admin',
      approvalCode: item.approval_code,
    };
  }

  let providerStatus = 'Approved locally';

  if (item.channel === 'sms') {
    const telnyx = await readVaultSecret('telnyx');
    if (telnyx.apiKey?.trim() && telnyx.fromNumber?.trim()) {
      try {
        const res = await fetch('https://api.telnyx.com/v2/messages', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${telnyx.apiKey.trim()}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: telnyx.fromNumber.trim(),
            to: item.recipient,
            text: item.body_text,
            messaging_profile_id: telnyx.messagingProfileId?.trim() || undefined,
          }),
          signal: AbortSignal.timeout(8000),
        });
        providerStatus = res.ok
          ? 'Dispatched live via Telnyx SMS'
          : `Approved; Telnyx returned HTTP ${res.status}`;
      } catch (err) {
        providerStatus = `Approved; Telnyx error: ${err instanceof Error ? err.message : 'network'}`;
      }
    } else {
      providerStatus = 'Approved (Connect Telnyx keys in Vault to transmit live SMS)';
    }
  } else if (item.channel.startsWith('social_')) {
    const meta = await readVaultSecret('social_meta');
    providerStatus = meta.metaAccessToken?.trim()
      ? 'Approved & queued to Meta Graph publisher'
      : 'Approved (Connect Meta Graph token in Vault to auto-publish)';
  } else if (item.channel === 'google_business_profile') {
    const google = await readVaultSecret('google');
    providerStatus = google.gbpLocationId?.trim()
      ? 'Approved & queued to Google Business Profile'
      : 'Approved (Connect Google Business Profile ID in Vault to auto-publish)';
  }

  await db.execute(
    "UPDATE outbound_approvals SET status = 'approved', provider_status = ?, decided_at = ? WHERE id = ?",
    [providerStatus, now, item.id],
  );

  await appendProvenanceRecord('outbound_approved', 'outbound_approval', item.id, {
    approvalCode: item.approval_code,
    channel: item.channel,
    providerStatus,
  });

  return {
    ok: true,
    status: 'approved',
    providerStatus,
    approvalCode: item.approval_code,
  };
}

import { getDb, readVaultSecret, saveVaultSecret } from './db';

export interface VaultConnectionSummary {
  providerKey: string;
  displayName: string;
  category: string;
  isConfigured: boolean;
  maskedPreview: Record<string, string>;
  lastTestedAt: string | null;
  lastTestStatus: string;
  lastTestMessage: string;
  updatedAt: string;
}

export async function listVaultConnections(): Promise<VaultConnectionSummary[]> {
  const db = await getDb();
  const rows = await db.query<{
    provider_key: string;
    display_name: string;
    category: string;
    masked_preview_json: string;
    is_configured: number;
    last_tested_at: string | null;
    last_test_status: string;
    last_test_message: string;
    updated_at: string;
  }>('SELECT provider_key, display_name, category, masked_preview_json, is_configured, last_tested_at, last_test_status, last_test_message, updated_at FROM vault_connections ORDER BY provider_key ASC');

  return rows.map((row) => ({
    providerKey: row.provider_key,
    displayName: row.display_name,
    category: row.category,
    isConfigured: Boolean(row.is_configured),
    maskedPreview: JSON.parse(row.masked_preview_json || '{}') as Record<string, string>,
    lastTestedAt: row.last_tested_at,
    lastTestStatus: row.last_test_status || 'untested',
    lastTestMessage: row.last_test_message || '',
    updatedAt: row.updated_at,
  }));
}

export async function updateVaultConnection(
  providerKey: string,
  payload: Record<string, string>,
): Promise<VaultConnectionSummary[]> {
  await saveVaultSecret(providerKey, payload);
  return listVaultConnections();
}

export async function testVaultConnection(providerKey: string): Promise<{
  ok: boolean;
  status: string;
  message: string;
}> {
  const db = await getDb();
  const secret = await readVaultSecret(providerKey);
  const now = new Date().toISOString();

  if (Object.keys(secret).length === 0) {
    await db.execute(
      `UPDATE vault_connections SET last_tested_at = ?, last_test_status = ?, last_test_message = ? WHERE provider_key = ?`,
      [now, 'missing', 'No API credentials saved for this provider yet.', providerKey],
    );
    return { ok: false, status: 'missing', message: 'No API credentials saved for this provider yet.' };
  }

  let ok = false;
  let status = 'failed';
  let message = 'Unable to verify provider connection.';

  try {
    if (providerKey === 'telnyx') {
      const apiKey = secret.apiKey?.trim();
      if (!apiKey) {
        message = 'Missing Telnyx API v2 Key.';
      } else {
        const res = await fetch('https://api.telnyx.com/v2/phone_numbers?page[size]=1', {
          headers: { Authorization: `Bearer ${apiKey}` },
          signal: AbortSignal.timeout(8000),
        });
        if (res.ok) {
          ok = true;
          status = 'connected';
          message = 'Telnyx API v2 authenticated successfully.';
        } else {
          message = `Telnyx returned HTTP ${res.status}. Check API key.`;
        }
      }
    } else if (providerKey === 'stripe') {
      const secretKey = secret.secretKey?.trim();
      if (!secretKey) {
        message = 'Missing Stripe Secret Key.';
      } else {
        const res = await fetch('https://api.stripe.com/v1/balance', {
          headers: { Authorization: `Bearer ${secretKey}` },
          signal: AbortSignal.timeout(8000),
        });
        if (res.ok) {
          ok = true;
          status = 'connected';
          message = 'Stripe live/test balance endpoint verified.';
        } else {
          message = `Stripe returned HTTP ${res.status}. Check secret key.`;
        }
      }
    } else if (providerKey === 'weather_ai') {
      const openWeatherKey = secret.openWeatherApiKey?.trim();
      if (openWeatherKey) {
        const res = await fetch(
          `https://api.openweathermap.org/data/2.5/weather?lat=28.2489&lon=-81.2812&appid=${encodeURIComponent(openWeatherKey)}&units=imperial`,
          { signal: AbortSignal.timeout(8000) },
        );
        if (res.ok) {
          ok = true;
          status = 'connected';
          message = 'OpenWeather St. Cloud radar endpoint verified.';
        } else {
          message = `OpenWeather returned HTTP ${res.status}.`;
        }
      } else if (secret.openAiApiKey?.trim() || secret.geminiApiKey?.trim()) {
        ok = true;
        status = 'saved_unverified';
        message = 'AI Studio key saved. Live NOAA/Open-Meteo weather remains active without an OpenWeather key.';
      } else {
        message = 'Provide an OpenWeather API key or AI Studio key.';
      }
    } else if (providerKey === 'social_meta') {
      const accessToken = secret.metaAccessToken?.trim();
      if (!accessToken) {
        message = 'Missing Meta Graph Access Token.';
      } else {
        const res = await fetch(
          `https://graph.facebook.com/v20.0/me?access_token=${encodeURIComponent(accessToken)}`,
          { signal: AbortSignal.timeout(8000) },
        );
        if (res.ok) {
          ok = true;
          status = 'connected';
          message = 'Meta Graph token verified for Instagram/Facebook publishing.';
        } else {
          message = `Meta Graph returned HTTP ${res.status}.`;
        }
      }
    } else if (providerKey === 'google') {
      const mapsKey = secret.mapsApiKey?.trim();
      if (mapsKey) {
        const res = await fetch(
          `https://maps.googleapis.com/maps/api/geocode/json?address=St+Cloud+FL&key=${encodeURIComponent(mapsKey)}`,
          { signal: AbortSignal.timeout(8000) },
        );
        const data = (await res.json()) as { status?: string };
        if (res.ok && data.status === 'OK') {
          ok = true;
          status = 'connected';
          message = 'Google Maps Geocoding API verified for Central Florida.';
        } else {
          message = `Google Maps API returned status: ${data.status || res.status}.`;
        }
      } else if (secret.gbpLocationId?.trim() || secret.gaMeasurementId?.trim()) {
        ok = true;
        status = 'saved';
        message = 'Google Business Profile / Analytics IDs saved.';
      } else {
        message = 'Provide a Google Maps API key or Business Profile ID.';
      }
    }
  } catch (err) {
    message = err instanceof Error ? err.message : 'Network error verifying provider.';
  }

  await db.execute(
    `UPDATE vault_connections SET last_tested_at = ?, last_test_status = ?, last_test_message = ? WHERE provider_key = ?`,
    [now, status, message, providerKey],
  );

  return { ok, status, message };
}

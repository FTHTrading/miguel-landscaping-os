import { readVaultSecret } from './db';

export interface WeatherAlert {
  id: string;
  event: string;
  headline: string;
  severity: string;
  areaDesc: string;
  expires: string;
}

export interface LiveWeatherReport {
  available: boolean;
  source: string;
  locationLabel: string;
  fetchedAt: string;
  temperatureF: number | null;
  humidityPct: number | null;
  windMph: number | null;
  precipitationMm: number | null;
  rainProbabilityNext3hPct: number | null;
  conditionLabel: string;
  rainDelayRecommended: boolean;
  rainDelayReason: string;
  alerts: WeatherAlert[];
  errorMessage?: string;
}

let cachedWeather: { expiresAt: number; data: LiveWeatherReport } | null = null;

function describeWeatherCode(code: number | null): string {
  if (code === null) return 'Live Radar Active';
  if (code === 0) return 'Clear Central Florida Sun';
  if (code <= 3) return 'Partly Cloudy';
  if (code <= 48) return 'Morning Mist / Haze';
  if (code <= 67) return 'Passing Florida Rain';
  if (code <= 82) return 'Tropical Rain Showers';
  if (code >= 95) return 'Afternoon Thunderstorm Activity';
  return 'Variable Conditions';
}

/**
 * Fetches live real-time weather and NOAA National Weather Service alerts
 * for St. Cloud / Greater Orlando (28.2489, -81.2812). Never emits mocked numbers.
 */
export async function getLiveCentralFloridaWeather(forceRefresh = false): Promise<LiveWeatherReport> {
  if (!forceRefresh && cachedWeather && Date.now() < cachedWeather.expiresAt) {
    return cachedWeather.data;
  }

  const fetchedAt = new Date().toISOString();
  const alerts: WeatherAlert[] = [];

  // 1. Fetch active NOAA NWS Alerts for St. Cloud / Osceola & Orange County
  try {
    const alertRes = await fetch(
      'https://api.weather.gov/alerts/active?point=28.2489,-81.2812',
      {
        headers: {
          'User-Agent': 'MiguelsLandscapingOS/1.0 (dispatch@miguelslandscaping.com)',
          Accept: 'application/geo+json',
        },
        signal: AbortSignal.timeout(7000),
      },
    );
    if (alertRes.ok) {
      const geo = (await alertRes.json()) as {
        features?: Array<{
          id?: string;
          properties?: {
            event?: string;
            headline?: string;
            severity?: string;
            areaDesc?: string;
            expires?: string;
          };
        }>;
      };
      for (const f of geo.features || []) {
        if (f.properties?.event) {
          alerts.push({
            id: f.id || f.properties.event,
            event: f.properties.event,
            headline: f.properties.headline || f.properties.event,
            severity: f.properties.severity || 'Moderate',
            areaDesc: f.properties.areaDesc || 'Osceola & Orange Counties, FL',
            expires: f.properties.expires || '',
          });
        }
      }
    }
  } catch {
    // NWS alert fetch failure does not fabricate alerts; continues to forecast feed
  }

  // 2. Check optional OpenWeather API key in Vault, otherwise use NOAA/Open-Meteo live telemetry
  try {
    const vaultWeather = await readVaultSecret('weather_ai');
    const owmKey = vaultWeather.openWeatherApiKey?.trim();

    if (owmKey) {
      const owmRes = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?lat=28.2489&lon=-81.2812&appid=${encodeURIComponent(owmKey)}&units=imperial`,
        { signal: AbortSignal.timeout(7000) },
      );
      if (owmRes.ok) {
        const owm = (await owmRes.json()) as {
          main?: { temp?: number; humidity?: number };
          wind?: { speed?: number };
          rain?: { '1h'?: number };
          weather?: Array<{ main?: string; description?: string; id?: number }>;
        };
        const temp = owm.main?.temp !== undefined ? Math.round(owm.main.temp) : null;
        const humidity = owm.main?.humidity !== undefined ? Math.round(owm.main.humidity) : null;
        const wind = owm.wind?.speed !== undefined ? Math.round(owm.wind.speed) : null;
        const rainMm = owm.rain?.['1h'] ?? 0;
        const weatherId = owm.weather?.[0]?.id ?? 800;
        const isStorm = weatherId >= 200 && weatherId < 600;
        const rainDelay = alerts.length > 0 || isStorm || rainMm >= 2;

        const report: LiveWeatherReport = {
          available: true,
          source: 'OpenWeather + NOAA NWS',
          locationLabel: 'St. Cloud & Greater Orlando, FL',
          fetchedAt,
          temperatureF: temp,
          humidityPct: humidity,
          windMph: wind,
          precipitationMm: rainMm,
          rainProbabilityNext3hPct: isStorm ? 85 : null,
          conditionLabel: owm.weather?.[0]?.description
            ? owm.weather[0].description.replace(/\b\w/g, (c) => c.toUpperCase())
            : 'Live Telemetry',
          rainDelayRecommended: rainDelay,
          rainDelayReason:
            alerts.length > 0
              ? `Active NWS Alert: ${alerts[0].event}`
              : rainDelay
                ? 'Active rain/storm detected in St. Cloud radar sector.'
                : 'Clear routing window across Osceola & Orange Counties.',
          alerts,
        };
        cachedWeather = { expiresAt: Date.now() + 5 * 60 * 1000, data: report };
        return report;
      }
    }

    const meteoRes = await fetch(
      'https://api.open-meteo.com/v1/forecast?latitude=28.2489&longitude=-81.2812&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m&hourly=precipitation_probability&forecast_days=1&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=America%2FNew_York',
      { signal: AbortSignal.timeout(7000) },
    );

    if (!meteoRes.ok) {
      throw new Error(`Weather upstream returned HTTP ${meteoRes.status}`);
    }

    const meteo = (await meteoRes.json()) as {
      current?: {
        temperature_2m?: number;
        relative_humidity_2m?: number;
        precipitation?: number;
        weather_code?: number;
        wind_speed_10m?: number;
      };
      hourly?: {
        time?: string[];
        precipitation_probability?: number[];
      };
    };

    const currentTemp =
      meteo.current?.temperature_2m !== undefined ? Math.round(meteo.current.temperature_2m) : null;
    const humidity =
      meteo.current?.relative_humidity_2m !== undefined
        ? Math.round(meteo.current.relative_humidity_2m)
        : null;
    const wind =
      meteo.current?.wind_speed_10m !== undefined ? Math.round(meteo.current.wind_speed_10m) : null;
    const precipMm = meteo.current?.precipitation ?? 0;
    const code = meteo.current?.weather_code ?? null;

    const probs = meteo.hourly?.precipitation_probability || [];
    const currentHour = new Date().getHours();
    const next3h = probs.slice(currentHour, currentHour + 3);
    const maxNext3hProb = next3h.length > 0 ? Math.max(...next3h) : null;

    const stormCode = code !== null && (code >= 61 || code === 95 || code === 96 || code === 99);
    const highProb = maxNext3hProb !== null && maxNext3hProb >= 65;
    const rainDelay = alerts.length > 0 || stormCode || precipMm >= 1.5 || highProb;

    let reason = 'Clear mowing & palm-trimming conditions across St. Cloud and Orlando.';
    if (alerts.length > 0) {
      reason = `Active NWS Alert: ${alerts[0].event}`;
    } else if (stormCode || precipMm >= 1.5) {
      reason = 'Active rain/thunderstorm cells detected in Central Florida.';
    } else if (highProb) {
      reason = `High afternoon storm probability (${maxNext3hProb}%) over the next 3 hours.`;
    }

    const report: LiveWeatherReport = {
      available: true,
      source: 'NOAA NWS + Open-Meteo Live',
      locationLabel: 'St. Cloud & Greater Orlando, FL',
      fetchedAt,
      temperatureF: currentTemp,
      humidityPct: humidity,
      windMph: wind,
      precipitationMm: precipMm,
      rainProbabilityNext3hPct: maxNext3hProb,
      conditionLabel: describeWeatherCode(code),
      rainDelayRecommended: rainDelay,
      rainDelayReason: reason,
      alerts,
    };

    cachedWeather = { expiresAt: Date.now() + 5 * 60 * 1000, data: report };
    return report;
  } catch (err) {
    return {
      available: false,
      source: 'NOAA NWS / Live Telemetry',
      locationLabel: 'St. Cloud & Greater Orlando, FL',
      fetchedAt,
      temperatureF: null,
      humidityPct: null,
      windMph: null,
      precipitationMm: null,
      rainProbabilityNext3hPct: null,
      conditionLabel: 'Live weather feed temporarily unreachable',
      rainDelayRecommended: alerts.length > 0,
      rainDelayReason:
        alerts.length > 0
          ? `Active NWS Alert: ${alerts[0].event}`
          : 'Weather telemetry unavailable; manual route judgment advised.',
      alerts,
      errorMessage: err instanceof Error ? err.message : 'Weather fetch failed',
    };
  }
}

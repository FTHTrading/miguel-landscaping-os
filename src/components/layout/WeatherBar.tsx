'use client';

import React, { useEffect, useState } from 'react';
import { CloudRain, Sun, Wind, Droplets, AlertTriangle } from 'lucide-react';
import { useApp } from '@/components/providers/AppProviders';
import type { LiveWeatherReport } from '@/lib/weather';

export function WeatherBar() {
  const { t } = useApp();
  const [weather, setWeather] = useState<LiveWeatherReport | null>(null);

  useEffect(() => {
    fetch('/api/weather')
      .then((r) => r.json())
      .then((d: LiveWeatherReport) => setWeather(d))
      .catch(() => {});
  }, []);

  if (!weather) {
    return (
      <div className="w-full border-b border-[var(--border-glass)] bg-[var(--surface-muted)]/60 py-1.5 px-4 text-xs text-[var(--text-muted)]">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <span>{t.weather.liveLabel}</span>
          <span>...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full border-b border-[var(--border-glass)] bg-[var(--surface-muted)]/75 py-1.5 px-4 text-xs">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3 text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
            {weather.rainDelayRecommended ? (
              <CloudRain className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
            ) : (
              <Sun className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
            )}
            <span>{t.weather.liveLabel}</span>
          </span>

          {weather.available ? (
            <>
              <span className="font-semibold text-[var(--text-primary)]">
                {weather.temperatureF !== null ? `${weather.temperatureF}°F` : '--'} ·{' '}
                {weather.conditionLabel}
              </span>
              {weather.rainProbabilityNext3hPct !== null && (
                <span className="inline-flex items-center gap-1">
                  <Droplets className="w-3 h-3" />
                  {t.weather.rainProb}: {weather.rainProbabilityNext3hPct}%
                </span>
              )}
              {weather.windMph !== null && (
                <span className="hidden sm:inline-flex items-center gap-1">
                  <Wind className="w-3 h-3" />
                  {t.weather.wind}: {weather.windMph} mph
                </span>
              )}
            </>
          ) : (
            <span className="text-[var(--text-muted)]">{t.weather.unavailable}</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {weather.rainDelayRecommended ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] font-semibold">
              <AlertTriangle className="w-3 h-3" />
              {t.weather.rainDelayActive}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)] font-semibold">
              {t.weather.clearRouting}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

export async function GET() {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  return NextResponse.json({
    schema_version: 'v1',
    name_for_human: "Miguel's Landscaping (St. Cloud & Orlando)",
    name_for_model: 'miguels_landscaping_central_fl',
    description_for_human:
      '20-year St. Cloud & Greater Orlando landscaping, St. Augustine turf care, palm trimming, and instant quote booking in English, Spanish, and Portuguese.',
    description_for_model:
      'Fetch live Central Florida landscaping pricing ranges, neighborhood coverage (St. Cloud, Lake Nona, Kissimmee, Harmony, Narcoossee, Hunters Creek, Winter Park), live weather status, and submit instant homeowner quote requests.',
    auth: { type: 'none' },
    api: {
      type: 'json',
      catalog_url: `${baseUrl}/api/agent/catalog`,
      quote_url: `${baseUrl}/api/agent/quote`,
      weather_url: `${baseUrl}/api/weather`,
    },
    logo_url: `${baseUrl}/icons/icon.svg`,
    contact_email: 'dispatch@miguelslandscaping.com',
    legal_info_url: `${baseUrl}/`,
  });
}

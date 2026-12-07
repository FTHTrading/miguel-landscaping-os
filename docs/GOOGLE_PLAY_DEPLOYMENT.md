# Google Play Store Deployment & NFC Provisioning Guide

## 1. Live Environment Setup
1. Provision a managed PostgreSQL database and set `DATABASE_URL` in your production host environment.
2. Generate a 32-byte Vault encryption key and set `VAULT_MASTER_KEY`:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
3. Set `NEXT_PUBLIC_SITE_URL` to your production HTTPS domain (e.g., `https://miguelslandscaping.com`).
4. Open `/admin` -> **Connections & Keys** and enter your live Telnyx, Stripe, Google, Meta, and OpenWeather/AI keys.

## 2. Telnyx Webhook Wiring
Point your Telnyx 407/321/689 number & Messaging Profile to:
- **Voice Call Control Webhook:** `https://YOUR_DOMAIN/api/webhooks/telnyx/voice`
- **Inbound SMS/MMS Webhook:** `https://YOUR_DOMAIN/api/webhooks/telnyx/sms`

## 3. Physical NFC Tag Provisioning (NTAG215)
Write standard NDEF URI records to waterproof NTAG215 stickers/cards using any Android/iOS NFC writer:
- **Crew Badges & Truck Dashboards:** `https://YOUR_DOMAIN/tap/crew/<crew_id>`
- **Zero-Turn Mowers & Trailers:** `https://YOUR_DOMAIN/tap/equip/<equipment_id>`
- **Yard Signs & Client Gate Tags:** `https://YOUR_DOMAIN/tap/yard/<property_id>`

## 4. Google Play Store Release (Trusted Web Activity / Bubblewrap)
1. Replace `miguelslandscaping.com` in `android-twa/twa-manifest.json` and `capacitor.config.ts` with your production HTTPS domain.
2. Build the signed Android App Bundle (`.aab`) via Bubblewrap:
   ```bash
   npx @bubblewrap/cli init --manifest https://YOUR_DOMAIN/manifest.webmanifest
   npx @bubblewrap/cli build
   ```
3. Copy your Google Play App Signing SHA-256 fingerprint into `public/.well-known/assetlinks.json` and deploy so Chrome opens the Android app full-screen without a browser address bar.
4. Upload `app-release-bundle.aab` to Google Play Console.

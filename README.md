# Miguel's Landscaping Operating System — Central Florida Edition

An all-in-a-bag, trilingual (**English / Español / Português**) landscaping operating system engineered for **St. Cloud, Lake Nona, Kissimmee, Harmony, Narcoossee, Hunters Creek, and Greater Orlando, Florida**.

---

## One-Click Launches

Launch a live instance immediately with zero manual setup—just deploy, open **`/setup`**, customize your company identity, and paste your API keys into the encrypted **Connections & Keys** drawer inside **`/admin`**.

| Platform | One-Click Launch | What It Provisions |
| :--- | :--- | :--- |
| **Vercel** | [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FFTHTrading%2Fmiguel-landscaping-os&env=VAULT_MASTER_KEY&project-name=miguel-landscaping-os&repository-name=miguel-landscaping-os) | Next.js Edge/Node runtime + scheduled Afternoon Storm Cron |
| **Render** | [![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/FTHTrading/miguel-landscaping-os) | Web Service + Managed PostgreSQL (`render.yaml`) + auto-generated `VAULT_MASTER_KEY` |
| **Railway** | [![Deploy on Railway](https://railway.app/button.svg)](https://railway.app/template?template=https://github.com/FTHTrading/miguel-landscaping-os) | Container/Nixpacks build (`railway.json`) + health check `/api/health` |
| **GitHub Codespaces** | [![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/FTHTrading/miguel-landscaping-os) | Instant browser IDE with Node 24, pre-installed deps, and port `3000` live preview |

### 1-Click Local Launch (Zero Cloud Account Needed)

**Windows (PowerShell):**
```powershell
git clone https://github.com/FTHTrading/miguel-landscaping-os.git
cd miguel-landscaping-os
.\scripts\setup.ps1
```

**macOS / Linux:**
```bash
git clone https://github.com/FTHTrading/miguel-landscaping-os.git
cd miguel-landscaping-os
chmod +x scripts/setup.sh && ./scripts/setup.sh
```

**Docker Compose (App + PostgreSQL 16):**
```bash
docker compose up --build
```

---

## Everything Built Inside the System

```mermaid
flowchart LR
  Customer["Homeowner & Neighbor (EN/ES/PT)"] --> Quote["30-Sec Photo Quote & Portal"]
  Customer --> TapYard["NFC / QR Yard Sign (/tap/yard/:id)"]
  Crew["Field Crew (Big-Button PWA)"] --> TapCrew["NFC Badge & Mower (/tap/crew, /tap/equip)"]
  Crew --> OfflinePhotos["Offline Photo Queue & GPS"]
  Telnyx["Telnyx 407/321/689 Voice & SMS"] --> Agents["Autonomous Agent Workforce"]
  Weather["Live NOAA NWS + Open-Meteo Radar"] --> Agents
  Agents --> Approval["Admin Approval Queue (APPROVE APR-XXXX)"]
  Admin["Back-Office Admin Desk (/admin)"] --> RouteMap["Interactive Route Optimizer & Map"]
  Admin --> SocialStudio["1080x1080 Before/After Social Studio"]
  Admin --> PrintKit["Printable QR & Web NFC Tag Writer"]
  Admin --> Vault["AES-256-GCM Connections & Keys Vault"]
```

### Core Modules Included
- **Trilingual Consumer App (`/`) & 7 Neighborhood SEO/GEO/AEO Pages (`/areas/[slug]`):** Instant `EN | ES | PT` toggle, high-resolution Central Florida estate portfolio gallery, interactive Before/After drag slider, 30-second quote calculator with yard photo upload, live Central Florida radar bar, editable seasonal promo banner, `llms.txt`, `.well-known/ai-plugin.json`, and JSON-LD schemas.
- **Executive Fillable AcroForm PDF Suite (`/downloads` & `public/downloads/`):** 5 interactive, fillable, print-ready PDFs with embedded photography and live QR codes (`01-residential-proposal-and-agreement.pdf`, `02-hoa-compliance-and-turf-inspection.pdf`, `03-hurricane-palm-prep-checklist.pdf`, `04-crew-equipment-daily-log.pdf`, `05-homeowner-welcome-and-referral-pack.pdf`) — downloadable blank or 1-click pre-filled from any lead/job.
- **Homeowner Client Portal (`/portal` & `/invoices/[id]`):** Live crew status timeline, verified Before/After photos, integer-cent crew tipping, direct Stripe Checkout rail, 1-tap add-ons, neighbor referral codes, and printable PDF statements.
- **Crew Field Operations (`/crew` & `/tap/[tagType]/[tagId]`):** High-contrast big buttons for outdoor sun, 1-tap Google Maps GPS launch, offline IndexedDB photo queue for dead zones, and instant NFC tag resolution for crew badges, zero-turn mowers, and yard signs.
- **Back-Office Command Center (`/admin` & `/setup`):**
  - **Route Dispatch Map:** Geo-projected Central Florida map with Haversine nearest-neighbor route optimizer + multi-stop Google Maps launcher + Quick Add Stop.
  - **NFC & QR Print Kit Studio:** Live scannable SVG QR generator (`/api/nfc/qr`), printable sheet for yard signs/badges, and Android Web NFC physical NTAG215 tag writer.
  - **Before & After Social Graphic Studio:** Built-in 1080×1080 canvas card designer with PNG export and 1-click staging to the Approval Queue.
  - **Autonomous Agent Control Deck:** Safe live triggers for Spanish missed-call text-back, Portuguese SMS intake, and Central Florida rain-delay route shifting.
  - **Plug-and-Play API Vault:** Paste and live-test Telnyx, Stripe, Google, Meta, and OpenWeather/AI keys in the UI with AES-256-GCM encryption at rest.
  - **White-Label 5-Minute Launch Wizard (`/setup`):** Customize company name, heritage badge, phone, and region without touching code.
- **Google Play Store Packaging:** Standalone PWA (`manifest.webmanifest`, `sw.js`), Capacitor config (`capacitor.config.ts`), Bubblewrap TWA manifest (`android-twa/twa-manifest.json`), and deployment playbook (`docs/GOOGLE_PLAY_DEPLOYMENT.md`).

---

## Architecture & Financial Guarantees
- **Integer-Only Financial Math:** Every dollar, discount, tip, and invoice calculation runs strictly in `BigInt` integer cents (`src/lib/money.ts`) with half-up basis-point rounding.
- **Zero-Jargon Consumer Experience:** Work proofs and NFC logs anchor silently into an immutable SHA-256 hash chain + HMAC-SHA256 ledger (`src/lib/provenance.ts`), surfaced to homeowners strictly as a **Verified Service Record**.
- **Human-in-the-Loop Outbound Safety:** Every outbound SMS, rain-delay alert, review link, and social post stages in the **Outbound Approval Queue** (`APPROVE APR-XXXX`) before transmission.
- **Zero Mocked Production Telemetry:** Weather reads live NOAA NWS alerts + Open-Meteo telemetry for St. Cloud / Orlando (`28.2489, -81.2812`); use the explicit **Load Sample Scenario** button in `/admin` when demonstrating or testing.

---

## Verification
```bash
npm test      # Unit, BigInt money, AES-256-GCM vault, provenance, i18n parity, QR & governance checks
npm run build # Full Next.js TypeScript + production bundle verification
```

#!/usr/bin/env pwsh
$ErrorActionPreference = 'Stop'

Write-Host "==> Miguel's Landscaping OS — 1-Click Local Launch (Windows)" -ForegroundColor Green

if (!(Test-Path '.env.local')) {
  $key = node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  @(
    "DATABASE_URL="
    "VAULT_MASTER_KEY=$key"
    "NEXT_PUBLIC_SITE_URL=http://localhost:3000"
  ) | Set-Content -Path '.env.local'
  Write-Host "Created .env.local with generated VAULT_MASTER_KEY"
}

npm ci
if ($LASTEXITCODE -ne 0) { npm install }
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

npm test
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

npm run build
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "==> Starting on http://localhost:3000 (Setup Wizard: http://localhost:3000/setup)" -ForegroundColor Cyan
npm start

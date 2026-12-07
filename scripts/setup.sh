#!/usr/bin/env bash
set -euo pipefail

echo "==> Miguel's Landscaping OS — 1-Click Local Launch"

if [ ! -f ".env.local" ]; then
  KEY=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
  cat > .env.local <<EOF
DATABASE_URL=
VAULT_MASTER_KEY=$KEY
NEXT_PUBLIC_SITE_URL=http://localhost:3000
EOF
  echo "Created .env.local with generated VAULT_MASTER_KEY"
fi

npm ci || npm install
npm test
npm run build

echo "==> Starting on http://localhost:3000 (Setup Wizard: http://localhost:3000/setup)"
npm start

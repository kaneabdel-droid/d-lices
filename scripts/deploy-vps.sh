#!/usr/bin/env bash
set -euo pipefail

echo "============================================================"
echo "  D-lices — Déploiement Automatisé Cloud Privé Entreprise"
echo "============================================================"

if [ ! -f ".env.local" ]; then
  echo "🔐 Génération sécurisée des secrets cryptographiques (.env.local)..."
  gen_hex() { openssl rand -hex 32 2>/dev/null || node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"; }
  EDITOR_KEY="DLICES-$(openssl rand -hex 4 2>/dev/null | tr '[:lower:]' '[:upper:]' || echo 'ADMIN2026')"

  cat > .env.local <<EOF
# Configuration auto-générée pour D-lices Cloud Privé (dembasolution.com)
NEXT_PUBLIC_APP_URL=https://dembasolution.com
ENTERPRISE_STORAGE_DIR=.dlices-cloud-vault
ENTERPRISE_CLOUD_ENCRYPTION_KEY=$(gen_hex)
EDITOR_MASTER_KEY=${EDITOR_KEY}
DEMBA_SUPER_ADMIN_BRIDGE_SECRET=$(gen_hex)
DISABLE_STANDALONE_EDITOR=false
LICENSE_SIGNING_SECRET=$(gen_hex)
UPDATE_SIGNING_SECRET=$(gen_hex)
ACCESS_TOKEN_SECRET=$(gen_hex)
MAKETOU_STORE_URL=https://maketou.com/d-lices
# Optionnel : liens produit Maketou dédiés par niveau (aucun webhook requis)
# MAKETOU_URL_STARTER=
# MAKETOU_URL_PRO=
# MAKETOU_URL_ENTERPRISE=
# MAKETOU_URL_NETWORK=
DIRECT_BANK_IBAN=CI93 CI00 8011 1100 1234 5678 9012
DIRECT_BANK_HOLDER=DEMBA SOLUTION / D-LICES
DIRECT_CASH_PHONE=+221 70 848 42 98
SUPPORT_EMAIL=support@dembasolution.com
EOF
  chmod 600 .env.local
  echo "✅ Fichier .env.local créé (permissions 600)."
  echo "🔑 Votre Clé Maître Console Éditeur (/admin-editeur) : ${EDITOR_KEY}"
else
  echo "ℹ️  Fichier .env.local déjà présent — secrets conservés."
fi

if command -v docker >/dev/null 2>&1; then
  echo "🐳 Construction et démarrage du conteneur Docker D-lices..."
  docker compose up -d --build
  echo "✅ D-lices est en ligne sur le port 3000 (prêt pour https://dembasolution.com) !"
  echo "   • Application     : https://dembasolution.com/"
  echo "   • Page Vitrine    : https://dembasolution.com/installer"
  echo "   • Console Éditeur : https://dembasolution.com/admin-editeur"
else
  echo "📦 Docker non détecté — déploiement natif Node.js..."
  npm ci
  npm run build
  echo "✅ Build prêt. Lancez avec : npm run start -- -p 3000"
fi

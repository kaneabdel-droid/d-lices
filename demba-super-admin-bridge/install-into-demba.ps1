# ==============================================================================
# D-lices -> DEMBA & Demba Super Admin : Script d'installation Windows
# Exécutez ce script depuis PowerShell dans C:\.antigravity-ide\DEMBA\d-lices
# ==============================================================================

$ErrorActionPreference = "Stop"

Write-Host "================================================================" -ForegroundColor Yellow
Write-Host "  Intégration D-lices dans DEMBA & Demba Super Admin" -ForegroundColor Yellow
Write-Host "================================================================" -ForegroundColor Yellow

$DlicesDir = (Get-Location).Path
$DembaRoot = Split-Path -Parent $DlicesDir

function New-HexSecret {
    $bytes = New-Object byte[] 32
    [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
    return ($bytes | ForEach-Object { $_.ToString("x2") }) -join ""
}

$EnvFile = Join-Path $DlicesDir ".env.local"
$BridgeSecret = ""

if (Test-Path $EnvFile) {
    Write-Host "[OK] .env.local déjà présent dans $DlicesDir" -ForegroundColor Green
    $match = Select-String -Path $EnvFile -Pattern "^DEMBA_SUPER_ADMIN_BRIDGE_SECRET=(.+)$"
    if ($match) {
        $BridgeSecret = $match.Matches[0].Groups[1].Value.Trim()
    }
}

if (-not $BridgeSecret) {
    $BridgeSecret = New-HexSecret
    $EditorKey = "DLICES-" + (New-HexSecret).Substring(0, 8).ToUpper()
    @"
# Configuration officielle D-lices (dembasolution.com) + Bridge Demba Super Admin
NEXT_PUBLIC_APP_URL=https://dembasolution.com
ENTERPRISE_STORAGE_DIR=.dlices-cloud-vault
ENTERPRISE_CLOUD_ENCRYPTION_KEY=$(New-HexSecret)
EDITOR_MASTER_KEY=$EditorKey
DEMBA_SUPER_ADMIN_BRIDGE_SECRET=$BridgeSecret
# Passez à true dès que l'onglet D-lices est actif dans Demba Super Admin :
DISABLE_STANDALONE_EDITOR=false
LICENSE_SIGNING_SECRET=$(New-HexSecret)
UPDATE_SIGNING_SECRET=$(New-HexSecret)
ACCESS_TOKEN_SECRET=$(New-HexSecret)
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
"@ | Set-Content -Path $EnvFile -Encoding UTF8
    Write-Host "[OK] Fichier .env.local généré avec secrets 256-bit." -ForegroundColor Green
}

Write-Host ""
Write-Host "1) Installation des dépendances npm dans $DlicesDir..." -ForegroundColor Cyan
npm install

Write-Host ""
Write-Host "================================================================" -ForegroundColor Green
Write-Host "  Variables à ajouter dans votre projet DEMBA ($DembaRoot\.env.local) :" -ForegroundColor Green
Write-Host "================================================================" -ForegroundColor Green
Write-Host "DLICES_INTERNAL_URL=http://127.0.0.1:3001"
Write-Host "DEMBA_SUPER_ADMIN_BRIDGE_SECRET=$BridgeSecret"
Write-Host ""
Write-Host "Fichiers prêts à copier dans Demba Super Admin :" -ForegroundColor Cyan
Write-Host "  - API Proxy  : $DlicesDir\demba-super-admin-bridge\api-proxy-route.ts"
Write-Host "  - Composant  : $DlicesDir\demba-super-admin-bridge\DlicesSuperAdminPanel.tsx"
Write-Host ""
Write-Host "Pour démarrer D-lices sur le port 3001 (sans conflit avec DEMBA sur 3000) :" -ForegroundColor Yellow
Write-Host "  npm run dev -- -p 3001"

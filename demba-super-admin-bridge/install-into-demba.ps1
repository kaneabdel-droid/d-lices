# ==============================================================================
# D-lices -> DEMBA & Demba Super Admin : Script d'installation Windows Intelligent
# Exécutez ce script depuis PowerShell dans C:\.antigravity-ide\DEMBA\d-lices
# Option : .\demba-super-admin-bridge\install-into-demba.ps1 -AutoCopy
# ==============================================================================

param(
    [switch]$AutoCopy
)

$ErrorActionPreference = "Stop"

Write-Host "================================================================" -ForegroundColor Yellow
Write-Host "  Intégration D-lices dans DEMBA & Demba Super Admin" -ForegroundColor Yellow
Write-Host "================================================================" -ForegroundColor Yellow

$BridgeDir = $PSScriptRoot
$DlicesDir = Split-Path -Parent $BridgeDir
$DembaRoot = Split-Path -Parent $DlicesDir

if (-not (Test-Path (Join-Path $DlicesDir "package.json"))) {
    Write-Host "[ERREUR] package.json introuvable dans $DlicesDir." -ForegroundColor Red
    Write-Host "Vérifiez que d-lices-pack.zip a bien été extrait dans C:\.antigravity-ide\DEMBA\d-lices." -ForegroundColor Yellow
    exit 1
}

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
Push-Location $DlicesDir
try {
    npm install
} finally {
    Pop-Location
}

Write-Host ""
Write-Host "2) Auto-détection de l'architecture du dossier parent ($DembaRoot)..." -ForegroundColor Cyan

$NextSrcApp = Join-Path $DembaRoot "src\app"
$NextApp = Join-Path $DembaRoot "app"
$DetectedStack = "Générique"

if (Test-Path $NextSrcApp) {
    $DetectedStack = "Next.js (src/app)"
    $TargetProxyDir = Join-Path $NextSrcApp "api\super-admin\d-lices"
    $TargetCompDir = Join-Path $DembaRoot "src\components"
    Write-Host "   -> Projet Next.js (src/app) détecté !" -ForegroundColor Green
    if ($AutoCopy) {
        New-Item -ItemType Directory -Force -Path $TargetProxyDir | Out-Null
        New-Item -ItemType Directory -Force -Path $TargetCompDir | Out-Null
        Copy-Item (Join-Path $BridgeDir "api-proxy-route.ts") (Join-Path $TargetProxyDir "route.ts") -Force
        Copy-Item (Join-Path $BridgeDir "DlicesSuperAdminPanel.tsx") (Join-Path $TargetCompDir "DlicesSuperAdminPanel.tsx") -Force
        Write-Host "   [COPIÉ] $TargetProxyDir\route.ts" -ForegroundColor Green
        Write-Host "   [COPIÉ] $TargetCompDir\DlicesSuperAdminPanel.tsx" -ForegroundColor Green
    }
} elseif (Test-Path $NextApp) {
    $DetectedStack = "Next.js (app)"
    $TargetProxyDir = Join-Path $NextApp "api\super-admin\d-lices"
    $TargetCompDir = Join-Path $DembaRoot "components"
    Write-Host "   -> Projet Next.js (app) détecté !" -ForegroundColor Green
    if ($AutoCopy) {
        New-Item -ItemType Directory -Force -Path $TargetProxyDir | Out-Null
        New-Item -ItemType Directory -Force -Path $TargetCompDir | Out-Null
        Copy-Item (Join-Path $BridgeDir "api-proxy-route.ts") (Join-Path $TargetProxyDir "route.ts") -Force
        Copy-Item (Join-Path $BridgeDir "DlicesSuperAdminPanel.tsx") (Join-Path $TargetCompDir "DlicesSuperAdminPanel.tsx") -Force
        Write-Host "   [COPIÉ] $TargetProxyDir\route.ts" -ForegroundColor Green
        Write-Host "   [COPIÉ] $TargetCompDir\DlicesSuperAdminPanel.tsx" -ForegroundColor Green
    }
} elseif ((Test-Path (Join-Path $DembaRoot "composer.json")) -or (Test-Path (Join-Path $DembaRoot "index.php"))) {
    $DetectedStack = "PHP / Laravel"
    Write-Host "   -> Projet PHP détecté ! Utilisez : $BridgeDir\php-proxy.php" -ForegroundColor Green
} elseif (Test-Path (Join-Path $DembaRoot "package.json")) {
    $DetectedStack = "Node.js / Express"
    Write-Host "   -> Projet Node.js détecté ! Utilisez : $BridgeDir\express-proxy-router.js" -ForegroundColor Green
}

Write-Host ""
Write-Host "================================================================" -ForegroundColor Green
Write-Host "  Variables à ajouter dans $DembaRoot\.env.local (Stack : $DetectedStack) :" -ForegroundColor Green
Write-Host "================================================================" -ForegroundColor Green
Write-Host "DLICES_INTERNAL_URL=http://127.0.0.1:3001"
Write-Host "DEMBA_SUPER_ADMIN_BRIDGE_SECRET=$BridgeSecret"
Write-Host ""
Write-Host "Proxies disponibles dans $BridgeDir :" -ForegroundColor Cyan
Write-Host "  - Next.js  : api-proxy-route.ts + DlicesSuperAdminPanel.tsx"
Write-Host "  - Express  : express-proxy-router.js"
Write-Host "  - PHP      : php-proxy.php"
Write-Host "  - Docker   : docker-compose.demba-addon.yml"
Write-Host ""
Write-Host "Astuce : relancez avec -AutoCopy pour copier automatiquement le bridge dans Next.js." -ForegroundColor Yellow
Write-Host "Pour démarrer D-lices sur le port 3001 :" -ForegroundColor Yellow
Write-Host "  npm run dev -- -p 3001"

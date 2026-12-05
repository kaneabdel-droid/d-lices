# D-lices — Point d'Étape & Mémoire du Projet

## Identité & Architecture Validée
- **Nom de l'application** : **D-lices** (Gestion complète de Boulangerie & Pâtisserie)
- **Type** : Application Web & Mobile **PWA ultra-légère**, installable sur tout appareil (téléphone, tablette, ordinateur), 100% responsive.
- **Stack** : Next.js 16 (App Router, TypeScript) + Tailwind CSS + CSS moderne — **100% sans Supabase** (5 dépendances runtime seulement : `next`, `react`, `react-dom`, `lucide-react`, `qrcode`).

## Synchronisation & Transfert des Données (Choix Validé)
1. **Cloud Privé de l'Entreprise** (`/api/sync/cloud`) : coffre-fort intégré chiffré AES-256-GCM + HMAC-SHA256 (`.dlices-cloud-vault`) ou relais HTTPS vers un serveur Cloud privé externe de l'entreprise.
2. **Transfert Local Hors-Ligne via QR Code** (`src/lib/sync-engine.ts`) : trames signées `DLCSQ|...`, découpage multi-trames auto, scanner caméra natif + collage manuel (Téléphone ↔ Tablette ↔ Ordinateur).
3. **Transfert Local Hors-Ligne via Bluetooth** (`src/lib/bluetooth-sync.ts`) : Web Bluetooth GATT (`UUID 0000fd01-...`) + relais natif Bluetooth/AirDrop par fichier signé `.dlices` + écoute pair-à-pair locale.

## Modules Métier & Sécurité Implémentés
- **Paramètres Boulangerie, Sauvegarde Chiffrée AES-256 & Tests E2E** (`src/components/views/SettingsBackupView.tsx`, `src/lib/backup-crypto.ts`, `scripts/verify-all.mjs`) : personnalisation enseigne/logo/adresse/devise imprimés sur tickets, export/restauration chiffrée PBKDF2 + AES-256-GCM (`.dlices-backup`), badges d'alertes temps réel dans la barre latérale (stock critique, cérémonies, livraisons) et suite de tests automatisés (`npm run test:e2e`).
- **Clôture de Caisse (Rapport Z), Paie Équipe, IndexedDB & Pack Docker** (`src/components/views/AccountingView.tsx`, `src/lib/indexed-db.ts`, `Dockerfile`, `docker-compose.yml`) : contrôle d'écart espèces/Mobile Money avec alerte audit, impression thermique 58/80 mm & WhatsApp du Rapport Z, gestion des avances/primes/salaires intégrée à la trésorerie, stockage local haute capacité IndexedDB et déploiement Cloud Privé Docker en 1 commande.
- **Console Éditeur & Pont Demba Super Admin** (`/admin-editeur`, `src/app/api/editor/route.ts`, `src/lib/editor-ledger.ts`, `demba-super-admin-bridge/`) : authentification maître protégée par cookie `HttpOnly` signé HMAC (`EDITOR_MASTER_KEY`), pont serveur-à-serveur sécurisé `X-Demba-Super-Admin-Key` (`DEMBA_SUPER_ADMIN_BRIDGE_SECRET` + `DISABLE_STANDALONE_EDITOR=true`), kit prêt-à-greffer (`api-proxy-route.ts`, `DlicesSuperAdminPanel.tsx`, `install-into-demba.ps1`) pour `C:\.antigravity-ide\DEMBA`, validation des paiements directs (Caisse / Virement) & Maketou avec envoi WhatsApp, Kill-Switch anti-piratage, et publication dynamique de nouveaux codes `UPD-...`.
- **Tickets Thermiques (58/80mm), Reçus WhatsApp & Signature Tactile** (`src/lib/receipts.ts`, `src/components/ThermalReceiptModal.tsx`, `src/components/SignaturePadModal.tsx`) : aperçu & impression calibrée rouleaux thermiques 58 mm / 80 mm, envoi 1-clic sur WhatsApp (caisse, devis cérémonies, bons de livraison), et capture de signature digitale au doigt/stylet/souris lors des livraisons kiosques & clients.
- **Production & Fiches Recettes** (`src/components/views/ProductionView.tsx`, `src/lib/production-engine.ts`) : déduction automatique des intrants (farine 50 kg, beurre, levure, sucre, œufs, emballages) à chaque fournée, crédit auto des produits finis, rendement réel par sac de 50 kg, calcul du coût de revient réel & marges Détail/Kiosque, et prévision des achats intrants.
- **Caisse (POS)** : tarif détail & distributeur, paiement Cash (rendu monnaie), Wave, Orange Money, MTN MoMo, Moov Money, Virement, Mixte.
- **Stock, Offres/Services & Intrants** : produits finis, packs promos, matières premières (farine, beurre, levure, œufs, sucre, emballages) avec alertes.
- **Commandes Clients & Cérémonies** : mariages, baptêmes, anniversaires, devis, acomptes, statuts fournil, encaissement solde.
- **Distributeurs (Kiosques / Boutiques) & Livraisons** : quotas, dotations, créances, tournées livreurs.
- **Retours & Revente en Vrac par Sac** : invendus conditionnés en sacs (pain sec, chapelure, alimentation bétail) + taux de récupération financière.
- **Comptabilité & Trésorerie** : journal recettes/dépenses, ventilation par mode de paiement, export CSV.
- **Multi-utilisateurs RBAC** : collaborateurs & permissions configurables par le bénéficiaire, PIN sécurisé avec verrouillage anti-brute-force (5 essais) + journal d'audit.
- **Clés d'installation illimitées anti-clonage (`dembasolution.com`)** : format `DLCS-<NIVEAU>-XXXX-XXXX-<SIG6>` (HMAC-SHA256 + empreinte matérielle par poste), tarifs officiels à vie **Starter 50 000 FCFA (2 postes)**, **Pro 75 000 FCFA (5 postes)**, **Entreprise 100 000 FCFA (15 postes)**, **Réseau 200 000 FCFA (50 postes)**, achat via **Maketou (liens directs sans webhook)** ou **paiement direct (caisse / virement)** — support `support@dembasolution.com` / `+221 70 848 42 98`.
- **Module de Mise à Jour Rapide par Code** : delta ultra-léger (< 60 Ko) via simple code signé (`UPD-2026-V24-7F9A`, `UPD-2026-V25-9C3E`) avec preuve d'intégrité SHA-256 avant/après garantissant **zéro altération des données client**.

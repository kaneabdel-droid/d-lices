# D-lices — Application Autonome Web & Mobile (PWA) pour Boulangerie & Pâtisserie

Application **100% souveraine (sans Supabase)**, ultra-légère (5 dépendances runtime), responsive et installable sur tout appareil (téléphone Android/iOS, tablette caisse, ordinateur Windows/macOS/Linux) construite avec **Next.js 16 (App Router)** et **Tailwind CSS**.

## Synchronisation Multi-Appareils & Stockage Haute Capacité
1. **Stockage Local IndexedDB** (`src/lib/indexed-db.ts`) : persistance hors-ligne haute capacité (sans limite 5 Mo) pour conserver des années de ventes, signatures tactiles, fournées et Rapports Z.
2. **Cloud Privé de l'Entreprise (`/api/sync/cloud`)** : coffre-fort chiffré **AES-256-GCM + signature HMAC-SHA256** auto-hébergé ou relais HTTPS vers un serveur privé externe (NAS, VPS, Nextcloud, API interne).
3. **Transfert Local Hors-Ligne via QR Code** : QR simples ou multi-trames (`DLCSQ|...`) + scanner caméra natif (téléphone ↔ tablette ↔ ordinateur, 0 Internet).
4. **Transfert Local Hors-Ligne via Bluetooth** : Web Bluetooth GATT (`UUID 0000fd01-...`) + relais natif OS Bluetooth / AirDrop via paquets signés `.dlices`.

## Modules Métier & Sécurité
- **Caisse (POS)** : tarif détail & kiosque, paiement Cash (rendu monnaie), Wave, Orange Money, MTN MoMo, Moov Money, Virement & Mixte.
- **Tickets Thermiques (58/80 mm), Reçus WhatsApp & Signature Tactile** : impression calibrée POS USB/Bluetooth, partage 1-clic WhatsApp (caisse, devis cérémonies, bons de livraison, Rapports Z, reçus paie) et signature au doigt lors des livraisons.
- **Production & Fiches Recettes** : déduction auto des intrants (farine 50 kg, beurre, levure, œufs, sucre, emballages), rendement réel par sac 50 kg, coût de revient réel & prévision achats.
- **Stock, Offres/Services & Intrants** : produits finis, packs promos, matières premières et alertes seuils.
- **Commandes Clients & Cérémonies** : mariages, baptêmes, anniversaires, devis, acomptes & soldes.
- **Distributeurs (Kiosques & Boutiques) & Livraisons** : quotas, créances, tournées signées.
- **Retours & Revente en Vrac par Sac** : pain sec, chapelure, élevage + taux de récupération financière.
- **Comptabilité, Rapport Z de Caisse & Paie Équipe** : clôture journalière avec contrôle d'écart espèces/Mobile Money, avances/primes/salaires et export CSV.
- **Multi-utilisateurs RBAC** + **Licences Illimitées anti-clonage (`DLCS-...`)** + **Mises à jour rapides par code (`UPD-...`)** sans jamais toucher aux données client.
- **Console Éditeur (`/admin-editeur`)** : back-office protégé (`EDITOR_MASTER_KEY`) pour émettre les clés `DLCS`, valider les paiements directs (caisse/virement) & Maketou, révoquer des licences piratées et publier de nouveaux codes `UPD`.

## Déploiement sur `dembasolution.com` (Docker / VPS / Caddy HTTPS)
```bash
./scripts/deploy-vps.sh
sudo cp Caddyfile /etc/caddy/Caddyfile && sudo systemctl reload caddy
```
Les données chiffrées du coffre-fort Cloud Entreprise et du registre Éditeur sont conservées dans le volume persistant `dlices_vault` (`/app/.dlices-cloud-vault`).

- **Domaine officiel** : `https://dembasolution.com` (Vitrine : `/installer` · Console Éditeur : `/admin-editeur`)
- **Tarifs clés à vie** : Starter **50 000 FCFA** (2 postes) · Pro **75 000 FCFA** (5 postes) · Entreprise **100 000 FCFA** (15 postes) · Réseau **200 000 FCFA** (50 postes)
- **Paiement Maketou** : liens directs produit sans webhook
- **Support Demba Solution** : `support@dembasolution.com` · `+221 70 848 42 98`

# Guide Officiel d'Installation & Prise en Main — D-lices

> **Application autonome Web & Mobile (PWA) pour Boulangerie & Pâtisserie**
> Compatible Smartphone Android · iPhone / iPad · Tablette Caisse · Ordinateur Windows / macOS / Linux

---

## 1. Installer D-lices sur les appareils de la boulangerie (2 minutes)

**D-lices** ne nécessite aucun téléchargement lourd sur Play Store ou App Store (< 2 Mo) et fonctionne même sans Internet grâce au stockage local haute capacité (IndexedDB).

### Sur Android (Téléphone livreur / Tablette caisse)
1. Ouvrez **Google Chrome** ou **Microsoft Edge**.
2. Allez sur l'adresse de votre serveur D-lices : `https://votre-domaine.com`.
3. Touchez le bandeau doré **« Installer l'app »** en haut de l'écran (ou le menu `⋮` → **Ajouter à l'écran d'accueil / Installer l'application**).
4. L'icône **D-lices** apparaît sur votre écran d'accueil et s'ouvre en plein écran comme une application native.

### Sur iPhone & iPad (iOS / iPadOS)
1. Ouvrez **Safari** et accédez à `https://votre-domaine.com`.
2. Touchez le bouton **Partager** (carré avec une flèche vers le haut).
3. Faites défiler et touchez **« Sur l'écran d'accueil »**, puis **Ajouter**.

### Sur Ordinateur (Windows, macOS, Linux — Caisse principale & Bureau)
1. Ouvrez **Google Chrome** ou **Microsoft Edge** sur `https://votre-domaine.com`.
2. Cliquez sur l'icône **Installer D-lices** à droite de la barre d'adresse (ou sur le bandeau doré dans l'application).
3. L'application s'installe comme un logiciel de bureau indépendant avec raccourci sur le Bureau / barre des tâches.

---

## 2. Activer la Clé d'Installation Illimitée (Multi-Postes)

Chaque clé d'installation **D-lices** est **valable à vie** et autorise un nombre précis d'appareils simultanés selon votre niveau :
- **Starter** : 2 postes simultanés
- **Pro** : 5 postes simultanés
- **Entreprise** : 15 postes simultanés
- **Réseau** : 50 postes simultanés

### Étapes d'activation sur chaque poste
1. Ouvrez **D-lices** → menu **Licence & Mises à jour**.
2. Dans le champ **« Activer une nouvelle clé d'installation signée »**, saisissez votre clé reçue après achat Maketou ou paiement direct (format `DLCS-PR5-XXXX-XXXX-XXXXXX`).
3. Cliquez sur **Vérifier & Activer** : l'appareil est lié cryptographiquement (anti-clonage).
4. **En cas de perte ou de changement d'appareil** : le gérant peut cliquer sur **Libérer / Révoquer** face à l'ancien appareil pour libérer immédiatement la place pour le nouveau poste.

---

## 3. Paramétrer votre Boulangerie (Premier démarrage)

### A. Identité & Logo sur les tickets
1. Allez dans **Paramètres & Sauvegarde**.
2. Saisissez le **Nom de votre boulangerie**, le **slogan**, l'**adresse**, le **téléphone WhatsApp** et la **devise** (`FCFA` ou `EUR`).
3. Importez votre **logo (PNG/JPG)** puis cliquez sur **Enregistrer l'identité**. Ces informations apparaîtront automatiquement sur vos tickets thermiques 58/80 mm et reçus WhatsApp.

### B. Créer votre équipe & leurs codes PIN
1. Allez dans **Équipe & Sécurité** → **Créer un Collaborateur**.
2. Créez vos profils : *Caissier(ère)*, *Chef Boulanger*, *Gestionnaire Stock*, *Responsable Kiosques*, *Livreur*, *Comptable*.
3. Cochez uniquement les permissions autorisées pour chaque personne et attribuez-lui son **code PIN personnel** (verrouillage anti-intrusion automatique après 5 essais erronés).
4. Pour changer d'opérateur en caisse, cliquez simplement sur **Session PIN** en haut à droite.

### C. Importer vos produits, intrants & fiches recettes
1. **Stock & Intrants** : vérifiez vos matières premières (sacs de farine 50 kg, beurre, levure, œufs, sucre, emballages) et vos tarifs Détail / Kiosque.
2. **Production & Recettes** : vérifiez vos fiches recettes (ex. `1 sac 50 kg = 240 baguettes`). À chaque fournée lancée, D-lices déduit automatiquement vos intrants et calcule votre rendement réel par sac de 50 kg.

---

## 4. Synchroniser Téléphone ↔ Tablette ↔ Ordinateur

Ouvrez **Synchro Cloud / QR / BT** selon votre situation :

| Situation | Méthode recommandée | Fonctionnement |
|---|---|---|
| **Avec Internet (Wi-Fi / 4G)** | **Cloud Privé Entreprise** | Cliquez sur **Synchroniser & Fusionner** : envoi chiffré AES-256-GCM vers le serveur privé de votre entreprise et fusion sans écraser les ventes des autres postes. |
| **Sans Internet (rapide, tout appareil)** | **Transfert QR Code** | Sur le poste source : **Envoyer (Afficher QR)** → choisissez *Ventes du jour* ou *Base complète*. Sur le poste cible : **Recevoir (Scanner QR)** et pointez la caméra. |
| **Sans Internet (proximité)** | **Transfert Bluetooth** | Sur Android/Windows/macOS Chrome : **Envoyer via Web Bluetooth (BLE)** ou **Partage Bluetooth OS / AirDrop (`.dlices`)**, puis importez le fichier `.dlices` sur l'autre appareil. |

> **Conseil sécurité** : faites une sauvegarde chiffrée mensuelle dans **Paramètres & Sauvegarde → Télécharger `.dlices-backup` Chiffré** et stockez le fichier sur une clé USB ou un disque externe.

---

## 5. Configurer l'Imprimante Thermique (58 mm / 80 mm)
1. Branchez votre imprimante thermique en **USB** (PC) ou appairez-la en **Bluetooth** dans les paramètres de votre téléphone/tablette Android.
2. Après une vente en **Caisse**, sur un **Devis Cérémonie**, un **Bon de Livraison signé** ou un **Rapport Z**, cliquez sur **Ticket Thermique 58/80mm**.
3. Sélectionnez votre largeur de rouleau (**58 mm** ou **80 mm**) puis cliquez sur **Imprimer Ticket Thermique** (ou **Envoyer sur WhatsApp** en 1 clic).

---

## 6. Appliquer une Mise à Jour par Code (Zéro perte de données)
1. Lorsque l'éditeur vous envoie un nouveau code officiel (ex. `UPD-2026-V24-7F9A`), ouvrez **Licence & Mises à jour**.
2. Collez le code dans **« Installer par Simple Code de Mise à Jour »**.
3. Cliquez sur **Appliquer la Mise à Jour Sans Risque** : D-lices applique le delta (< 60 Ko) et affiche la preuve cryptographique **SHA-256 avant ≡ après** garantissant que 100% de vos données sont intactes.

---

## 7. Déploiement Serveur / VPS (Pour l'Éditeur ou le Cloud Privé de l'Entreprise)

### Prérequis serveur
- Un VPS Linux (Ubuntu 22.04 / 24.04) avec **Docker** (recommandé) ou **Node.js 22**.
- Un nom de domaine pointant vers l'adresse IP du serveur (ex. `app.dlices-boulangerie.com`).

### Installation en 3 commandes
```bash
# 1. Se placer dans le dossier du projet
cd d-lices

# 2. Générer automatiquement les secrets 256 bits (.env.local) et lancer D-lices
./scripts/deploy-vps.sh

# 3. Activer HTTPS automatique gratuit (Caddy)
sudo apt-get update && sudo apt-get install -y caddy
sudo cp Caddyfile /etc/caddy/Caddyfile
# Modifiez app.votre-domaine.com dans /etc/caddy/Caddyfile puis :
sudo systemctl reload caddy
```

### Vos 3 URLs après déploiement
- `https://votre-domaine.com/` → **Application D-lices** (clients & postes boulangerie)
- `https://votre-domaine.com/installer` → **Page vitrine commerciale & achat de clés**
- `https://votre-domaine.com/admin-editeur` → **Console Éditeur protégée** (utilisez la `EDITOR_MASTER_KEY` affichée par `deploy-vps.sh`)

### Configuration Webhook Maketou
Dans votre tableau de bord **Maketou** :
- **URL Webhook** : `https://votre-domaine.com/api/webhooks/maketou`
- **Secret HMAC** : copiez la valeur `MAKETOU_WEBHOOK_SECRET` de votre fichier `.env.local`
- **Sauvegarde serveur** : sauvegardez régulièrement le volume Docker `dlices_vault` (`/app/.dlices-cloud-vault`).

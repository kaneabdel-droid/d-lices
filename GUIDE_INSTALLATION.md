# Guide Officiel d'Installation & Prise en Main — D-lices (`dembasolution.com`)

> **Application autonome Web & Mobile (PWA) pour Boulangerie & Pâtisserie — par Demba Solution**
> Compatible Smartphone Android · iPhone / iPad · Tablette Caisse · Ordinateur Windows / macOS / Linux

---

## 1. Installer D-lices sur les appareils de la boulangerie (2 minutes)

**D-lices** ne nécessite aucun téléchargement lourd sur Play Store ou App Store (< 2 Mo) et fonctionne même sans Internet grâce au stockage local haute capacité (IndexedDB).

### Sur Android (Téléphone livreur / Tablette caisse)
1. Ouvrez **Google Chrome** ou **Microsoft Edge**.
2. Allez sur **`https://dembasolution.com`**.
3. Touchez le bandeau doré **« Installer l'app »** en haut de l'écran (ou le menu `⋮` → **Ajouter à l'écran d'accueil / Installer l'application**).
4. L'icône **D-lices** apparaît sur votre écran d'accueil et s'ouvre en plein écran comme une application native.

### Sur iPhone & iPad (iOS / iPadOS)
1. Ouvrez **Safari** et accédez à **`https://dembasolution.com`**.
2. Touchez le bouton **Partager** (carré avec une flèche vers le haut).
3. Faites défiler et touchez **« Sur l'écran d'accueil »**, puis **Ajouter**.

### Sur Ordinateur (Windows, macOS, Linux — Caisse principale & Bureau)
1. Ouvrez **Google Chrome** ou **Microsoft Edge** sur **`https://dembasolution.com`**.
2. Cliquez sur l'icône **Installer D-lices** à droite de la barre d'adresse (ou sur le bandeau doré dans l'application).
3. L'application s'installe comme un logiciel de bureau indépendant avec raccourci sur le Bureau / barre des tâches.

---

## 2. Grille Tarifaire & Activation de la Clé d'Installation Illimitée

Chaque clé d'installation **D-lices** est **valable à vie** (paiement unique, zéro abonnement mensuel obligatoire) :

| Niveau | Postes simultanés | Tarif Officiel (À vie) |
|---|---|---|
| **Starter** | 2 postes simultanés | **50 000 FCFA** |
| **Pro** *(Le plus choisi)* | 5 postes simultanés | **75 000 FCFA** |
| **Entreprise** | 15 postes simultanés | **100 000 FCFA** |
| **Réseau** | 50 postes simultanés | **200 000 FCFA** |

### Étapes d'activation sur chaque poste
1. Ouvrez **D-lices** → menu **Licence & Mises à jour** (ou achetez une clé sur `https://dembasolution.com/installer`).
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
| **Avec Internet (Wi-Fi / 4G)** | **Cloud Privé Entreprise** | Cliquez sur **Synchroniser & Fusionner** : envoi chiffré AES-256-GCM vers le serveur privé et fusion sans écraser les ventes des autres postes. |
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

## 7. Déploiement Serveur / VPS pour `dembasolution.com`

### Prérequis DNS & Serveur
- Un VPS Linux (Ubuntu 22.04 / 24.04) avec **Docker** (recommandé) ou **Node.js 22**.
- Dans votre zone DNS `dembasolution.com`, créez deux enregistrements `A` pointant vers l'adresse IP publique de votre VPS :
  - `@` (`dembasolution.com`) → `IP_DE_VOTRE_VPS`
  - `www` (`www.dembasolution.com`) → `IP_DE_VOTRE_VPS`

### Installation en 3 commandes (Caddyfile déjà configuré pour `dembasolution.com`)
```bash
# 1. Se placer dans le dossier du projet
cd d-lices

# 2. Générer automatiquement les secrets 256 bits (.env.local) et lancer D-lices
./scripts/deploy-vps.sh

# 3. Activer HTTPS automatique gratuit Let's Encrypt pour dembasolution.com
sudo apt-get update && sudo apt-get install -y caddy
sudo cp Caddyfile /etc/caddy/Caddyfile
sudo systemctl reload caddy
```

### Vos 3 URLs officielles après déploiement
- `https://dembasolution.com/` → **Application D-lices** (clients & postes boulangerie)
- `https://dembasolution.com/installer` → **Page vitrine commerciale & achat de clés** (50 000 / 75 000 / 100 000 / 200 000 FCFA)
- `https://dembasolution.com/admin-editeur` → **Console Éditeur protégée** (utilisez la `EDITOR_MASTER_KEY` affichée par `deploy-vps.sh`)

### Paiement Maketou (Simple, sans webhook)
Aucun webhook n'est nécessaire :
1. Renseignez votre lien de boutique `MAKETOU_STORE_URL` (ou vos 4 liens produit par niveau : `MAKETOU_URL_STARTER`, `MAKETOU_URL_PRO`, `MAKETOU_URL_ENTERPRISE`, `MAKETOU_URL_NETWORK`) dans `.env.local`.
2. Chaque commande client est automatiquement enregistrée dans **`https://dembasolution.com/admin-editeur`** : vous validez le paiement en 1 clic et envoyez la clé signée `DLCS-...` par WhatsApp.
3. **Sauvegarde serveur** : sauvegardez régulièrement le volume Docker `dlices_vault` (`/app/.dlices-cloud-vault`).

---

## 8. Support Officiel — Demba Solution
- **Site & Application** : `https://dembasolution.com`
- **Email Support** : `support@dembasolution.com`
- **Téléphone / WhatsApp** : `+221 70 848 42 98`


---

## Recommandation essentielle : Installation Locale + Sauvegarde Cloud

Pour sécuriser durablement l'activité de votre boulangerie-pâtisserie :

1. **Installez D-lices en local sur au moins un appareil** (PC Windows `.exe`, Mac `.command`, Linux `.sh`, ou Mobile Android/iOS via PWA) afin de continuer à encaisser et produire même sans connexion Internet.
2. **Créez un compte Cloud / activez la synchronisation Cloud Privé** (onglet *Synchro & Sauvegarde*) pour protéger automatiquement vos ventes, stocks et recettes : en cas de perte, vol ou panne de votre appareil, vos données restent récupérables en quelques secondes sur un nouvel appareil.

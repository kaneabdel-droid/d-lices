# Intégration D-lices dans le Projet « Demba » & « Demba Super Admin »

Ce document décrit la procédure propre et sécurisée pour intégrer **D-lices** (`dembasolution.com`) dans le projet principal **Demba** et centraliser son back-office d'administration dans **Demba Super Admin**.

---

## 1. Architecture cible recommandée

- **Application métier D-lices** : déployée en sous-dossier du monorepo `Demba` (ex. `apps/d-lices` ou `modules/d-lices`) ou en service indépendant derrière Caddy sur `https://dembasolution.com` (ou `https://d-lices.dembasolution.com`).
- **Administration centralisée dans Demba Super Admin** :
  - L'écran autonome `/admin-editeur` (`src/app/admin-editeur/page.tsx`) est intégré en tant que nouvel onglet **« D-lices · Licences & MAJ »** dans **Demba Super Admin**.
  - L'authentification par clé maître séparée (`EDITOR_MASTER_KEY`) est remplacée par la session **Demba Super Admin** (SSO unique).
  - La route publique `/admin-editeur` côté D-lices est désactivée ou redirigée vers Demba Super Admin une fois la greffe effectuée.

---

## 2. Fichiers D-lices à connecter à Demba Super Admin

| Composant D-lices | Fichier source | Rôle dans Demba Super Admin |
|---|---|---|
| **Signature & Vérification HMAC-SHA256** | `src/lib/crypto.ts` | Génération des clés `DLCS-<TIER>-XXXX-XXXX-<SIG6>`, validation anti-clonage, génération des codes MAJ `UPD-...` |
| **Registre des licences, commandes & MAJ** | `src/lib/editor-ledger.ts` | Lecture/écriture du registre (`licenses`, `orders`, `customReleases`) — peut être branché sur la base de données de Demba Super Admin |
| **Grille tarifaire officielle** | `src/lib/demo-store.ts` (`LICENSE_TIERS`) | Starter **50 000 FCFA** (2 postes) · Pro **75 000 FCFA** (5 postes) · Entreprise **100 000 FCFA** (15 postes) · Réseau **200 000 FCFA** (50 postes) |
| **API Back-Office** | `src/app/api/editor/route.ts` | Actions : `mint_license`, `approve_order`, `reject_order`, `toggle_revoke_license` (Kill-Switch anti-piratage), `publish_release` |
| **Interface Back-Office** | `src/app/admin-editeur/page.tsx` | Composant React complet (Validation Paiements Directs & Maketou + Émission Clés + Envoi WhatsApp `+221 70 848 42 98` + Kill-Switch + Publication MAJ) |

---

## 3. Deux modes de branchement possibles

### Option A — Monorepo / Base partagée (le plus direct)
1. Copiez `d-lices/` dans `Demba/apps/d-lices` (ou `Demba/d-lices`).
2. Importez le composant UI de `src/app/admin-editeur/page.tsx` dans une route protégée de **Demba Super Admin** (ex. `/super-admin/d-lices`).
3. Dans `src/app/api/editor/route.ts`, remplacez la vérification du cookie `dlices_editor_session` par votre middleware d'authentification **Demba Super Admin**.
4. Partagez les mêmes variables d'environnement entre D-lices et Demba Super Admin :
   - `LICENSE_SIGNING_SECRET`
   - `UPDATE_SIGNING_SECRET`
   - `ENTERPRISE_STORAGE_DIR` (ou branchez `readEditorLedger` / `writeEditorLedger` sur la base centrale de Demba).

### Option B — Services séparés (Appel Serveur-à-Serveur)
1. Gardez **D-lices** déployé sur son propre conteneur Docker (`dembasolution.com`).
2. Depuis le backend de **Demba Super Admin**, proxyfiez les appels admin vers `POST https://dembasolution.com/api/editor` en utilisant la clé `EDITOR_MASTER_KEY` stockée uniquement côté serveur Demba Super Admin (jamais exposée au navigateur).
3. Ajoutez l'onglet **D-lices** dans le menu de Demba Super Admin qui consomme ce proxy interne.

---

## 4. Variables d'environnement officielles (sans webhook Maketou)

```env
NEXT_PUBLIC_APP_URL=https://dembasolution.com
MAKETOU_STORE_URL=https://maketou.com/d-lices
# Optionnel : liens produit Maketou par niveau (aucun webhook requis)
# MAKETOU_URL_STARTER=
# MAKETOU_URL_PRO=
# MAKETOU_URL_ENTERPRISE=
# MAKETOU_URL_NETWORK=
DIRECT_BANK_HOLDER=DEMBA SOLUTION / D-LICES
DIRECT_CASH_PHONE=+221 70 848 42 98
SUPPORT_EMAIL=support@dembasolution.com
```

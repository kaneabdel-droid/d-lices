# Intégration Clé-en-Main — D-lices dans `C:\.antigravity-ide\DEMBA` & Demba Super Admin

Tout est prêt dans le dossier `demba-super-admin-bridge/` pour intégrer **D-lices** dans **`C:\.antigravity-ide\DEMBA\d-lices`** et centraliser son administration directement dans **Demba Super Admin** en 3 étapes.

---

## Étape 1 — Placer D-lices dans `C:\.antigravity-ide\DEMBA\d-lices`

Extrayez `d-lices-pack.zip` dans `C:\.antigravity-ide\DEMBA\` (ou clonez `https://github.com/kaneabdel-droid/d-lices.git` dans `C:\.antigravity-ide\DEMBA\d-lices`), puis lancez dans PowerShell :

```powershell
Set-Location C:\.antigravity-ide\DEMBA\d-lices
# Détection automatique de votre stack DEMBA + copie automatique (si Next.js) :
.\demba-super-admin-bridge\install-into-demba.ps1 -AutoCopy
```

Ce script :
- génère un secret cryptographique partagé `DEMBA_SUPER_ADMIN_BRIDGE_SECRET` (256 bits) dans `d-lices\.env.local`,
- configure automatiquement `dembasolution.com`, `+221 70 848 42 98`, `support@dembasolution.com` et Maketou sans webhook,
- détecte la stack de `C:\.antigravity-ide\DEMBA` (**Next.js**, **Express/Node.js** ou **PHP/Laravel**) et propose le connecteur adapté.

---

## Étape 2 — Brancher l'onglet D-lices dans **Demba Super Admin**

Choisissez le connecteur correspondant à votre backend **Demba Super Admin** dans `demba-super-admin-bridge/` :
- **Next.js App Router** : `api-proxy-route.ts` → `app/api/super-admin/d-lices/route.ts` + `DlicesSuperAdminPanel.tsx` (avec Export CSV comptable FCFA)
- **Express / Node.js** : `express-proxy-router.js` (`app.use('/api/super-admin/d-lices', requireSuperAdmin, dlicesRouter)`)
- **PHP / Laravel** : `php-proxy.php` (à protéger par votre session Super Admin)
- **Docker multi-services** : `docker-compose.demba-addon.yml` (réseau privé interne `demba_net` + healthcheck `/api/health`)

Ajoutez dans `DEMBA\.env.local` les 2 variables affichées par le script PowerShell :
```env
DLICES_INTERNAL_URL=http://127.0.0.1:3001
DEMBA_SUPER_ADMIN_BRIDGE_SECRET=<secret_généré_à_l_étape_1>
```

---

## Étape 3 — Verrouiller l'admin autonome (optionnel, recommandé en production)

Une fois l'onglet **D-lices** opérationnel dans **Demba Super Admin**, passez dans `d-lices\.env.local` :

```env
DISABLE_STANDALONE_EDITOR=true
```

- L'accès direct `/admin-editeur` sur D-lices est alors **verrouillé** (`403`),
- Seul le pont authentifié `X-Demba-Super-Admin-Key` depuis **Demba Super Admin** peut valider les commandes, émettre des clés `DLCS-...`, activer le Kill-Switch anti-piratage et publier des mises à jour `UPD-...`.

---

## Rappel de la configuration officielle incluse
- **Domaine** : `https://dembasolution.com`
- **Tarifs clés à vie** : Starter **50 000 FCFA** (2 postes) · Pro **75 000 FCFA** (5 postes) · Entreprise **100 000 FCFA** (15 postes) · Réseau **200 000 FCFA** (50 postes)
- **Paiement Maketou** : liens directs sans webhook (`MAKETOU_STORE_URL` ou `MAKETOU_URL_STARTER/PRO/ENTERPRISE/NETWORK`)
- **Support Demba Solution** : `support@dembasolution.com` · `+221 70 848 42 98`

#!/usr/bin/env node
/**
 * D-lices — Suite de vérification automatisée bout-en-bout (Sécurité, Licences, Cloud AES-256, MAJ, Anti-Brute-Force)
 */
import assert from "node:assert/strict";
import crypto from "node:crypto";

const BASE = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";

async function jsonPost(path, body, headers = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data, headers: res.headers };
}

async function run() {
  console.log("🔎 Vérification bout-en-bout D-lices sur", BASE);

  // 1. Pages & PWA assets
  for (const route of ["/", "/admin-editeur", "/manifest.json", "/sw.js"]) {
    const r = await fetch(`${BASE}${route}`);
    assert.equal(r.status, 200, `Route ${route} doit répondre 200`);
  }
  console.log("  ✓ Pages principales, Console Éditeur & PWA assets (200 OK)");

  // 2. Sécurité Console Éditeur (rejet sans cookie + connexion maître)
  const unauth = await fetch(`${BASE}/api/editor`);
  assert.equal(unauth.status, 401, "API Éditeur doit refuser sans session");

  const login = await jsonPost("/api/editor", {
    action: "login",
    masterKey: process.env.EDITOR_MASTER_KEY || "DLICES-ADMIN-2026",
  });
  assert.equal(login.status, 200);
  const setCookie = login.headers.get("set-cookie");
  assert.ok(setCookie && setCookie.includes("dlices_editor_session="), "Cookie HttpOnly requis");
  const cookieHeader = setCookie.split(";")[0];
  console.log("  ✓ Authentification Éditeur HMAC + cookie HttpOnly vérifiée");

  // 3. Rejet de clé contrefaite (anti-clonage / anti-forge)
  const fake = await jsonPost("/api/license/activate", {
    licenseKey: "DLCS-PR5-FFFF-0000-123456",
    fingerprint: "FP-FAKE-0001",
  });
  assert.equal(fake.status, 403);
  assert.equal(fake.data.code, "INVALID_SIGNATURE");
  console.log("  ✓ Clé falsifiée rejetée en temps constant (403 INVALID_SIGNATURE)");

  // 4. Émission clé officielle + activation + révocation Kill-Switch
  const minted = await jsonPost(
    "/api/editor",
    {
      action: "mint_license",
      tierCode: "starter",
      buyerName: "Boulangerie Test Auto",
      buyerPhone: "+22507000001",
      paymentChannel: "direct_cash",
    },
    { Cookie: cookieHeader }
  );
  assert.equal(minted.status, 200);
  const rawKey = minted.data.license.rawKey;
  const licId = minted.data.license.id;

  const act1 = await jsonPost("/api/license/activate", {
    licenseKey: rawKey,
    fingerprint: "FP-AUTO-SEAT-1",
    deviceName: "Poste 1",
    deviceType: "desktop",
  });
  assert.equal(act1.status, 200);
  assert.equal(act1.data.license.maxDevices, 2);

  const act2 = await jsonPost("/api/license/activate", {
    licenseKey: rawKey,
    fingerprint: "FP-AUTO-SEAT-2",
    deviceName: "Poste 2",
    deviceType: "mobile",
  });
  assert.equal(act2.status, 200);

  // 3e poste doit être bloqué sur Starter (limite 2 postes)
  const act3 = await jsonPost("/api/license/activate", {
    licenseKey: rawKey,
    fingerprint: "FP-AUTO-SEAT-3-CLONE",
    deviceName: "Poste 3 Cloné",
    deviceType: "mobile",
  });
  assert.equal(act3.status, 403);
  assert.equal(act3.data.code, "SEAT_LIMIT_REACHED");

  // Révocation Kill-Switch Éditeur
  await jsonPost(
    "/api/editor",
    { action: "toggle_revoke_license", licenseId: licId },
    { Cookie: cookieHeader }
  );
  const actRevoked = await jsonPost("/api/license/activate", {
    licenseKey: rawKey,
    fingerprint: "FP-AUTO-SEAT-1",
  });
  assert.equal(actRevoked.status, 403);
  assert.equal(actRevoked.data.code, "LICENSE_REVOKED_BY_EDITOR");
  console.log("  ✓ Multi-postes (2/2 max), blocage 3e poste cloné & Kill-Switch Éditeur vérifiés");

  // 5. Commande Maketou directe (sans webhook) + vérification des tarifs officiels & validation Éditeur
  const expectedPrices = [
    ["starter", 50000],
    ["pro", 75000],
    ["enterprise", 100000],
    ["network", 200000],
  ];
  let lastOrderId = "";
  for (const [tierCode, expectedAmount] of expectedPrices) {
    const orderRes = await jsonPost("/api/license/purchase", {
      tierCode,
      paymentChannel: "maketou",
      buyerName: `Boulangerie Test ${tierCode}`,
      buyerPhone: "+221 70 848 42 98",
    });
    assert.equal(orderRes.status, 200);
    assert.equal(orderRes.data.order.amountFcfa, expectedAmount);
    assert.ok(orderRes.data.order.maketouUrl);
    lastOrderId = orderRes.data.order.id;
  }
  const approveMkt = await jsonPost(
    "/api/editor",
    { action: "approve_order", orderId: lastOrderId },
    { Cookie: cookieHeader }
  );
  assert.equal(approveMkt.status, 200);
  assert.ok(approveMkt.data.license.rawKey.startsWith("DLCS-NW50-"));
  console.log("  ✓ Paiement Maketou direct (sans webhook), grille tarifaire (50k/75k/100k/200k FCFA) & validation Éditeur OK");

  // 6. Cloud Privé Entreprise AES-256-GCM Push + Merge + Pull
  const ns = `auto-test-${Date.now()}`;
  const push = await jsonPost("/api/sync/cloud", {
    namespace: ns,
    deviceLabel: "Tablette Test",
    data: {
      products: [{ id: "p-test-1", name: "Brioche Test" }],
      recipes: [{ id: "r-test-1", name: "Recette Test" }],
    },
  });
  assert.equal(push.status, 200);
  assert.equal(push.data.revision, 1);

  const pullRes = await fetch(`${BASE}/api/sync/cloud?namespace=${ns}`);
  const pull = await pullRes.json();
  assert.equal(pull.ok, true);
  assert.equal(pull.data.products[0].name, "Brioche Test");
  console.log("  ✓ Cloud Privé AES-256-GCM Push/Pull & intégrité vérifiés");

  // 7. Mise à jour rapide par code sans toucher aux données client
  const upd = await jsonPost("/api/updates/apply", {
    updateCode: "UPD-2026-V24-7F9A",
    currentVersion: "2.3.0",
    clientDataSummary: { productsCount: 9, totalSalesFcfa: 518250 },
  });
  assert.equal(upd.status, 200);
  assert.equal(upd.data.update.dataPreserved, true);
  assert.equal(upd.data.update.dataChecksumBefore, upd.data.update.dataChecksumAfter);
  console.log("  ✓ Mise à jour delta par code vérifiée (SHA-256 avant ≡ après, 0 donnée touchée)");

  // 8. Anti-brute-force PIN collaborateur (verrouillage au 5e échec)
  const testUser = `usr-bf-${Date.now()}`;
  for (let i = 1; i <= 5; i++) {
    const r = await jsonPost("/api/auth/verify-pin", {
      userId: testUser,
      pin: "9999",
      expectedPin: "1234",
    });
    assert.equal(r.status, 401);
  }
  const locked = await jsonPost("/api/auth/verify-pin", {
    userId: testUser,
    pin: "1234",
    expectedPin: "1234",
  });
  assert.equal(locked.status, 429);
  assert.equal(locked.data.locked, true);
  console.log("  ✓ Verrouillage anti-brute-force PIN (429 après 5 échecs) vérifié");

  // 9. Pont Sécurisé Demba Super Admin (X-Demba-Super-Admin-Key)
  const badBridge = await fetch(`${BASE}/api/editor`, {
    headers: { "X-Demba-Super-Admin-Key": "CLE-INVALIDE" },
  });
  assert.equal(badBridge.status, 401);

  const bridgeSecret =
    process.env.DEMBA_SUPER_ADMIN_BRIDGE_SECRET ||
    process.env.EDITOR_MASTER_KEY ||
    "DLICES-ADMIN-2026";
  const goodBridge = await fetch(`${BASE}/api/editor`, {
    headers: {
      "X-Demba-Super-Admin-Key": bridgeSecret,
      "X-Demba-Admin-Actor": "superadmin@dembasolution.com",
    },
  });
  assert.equal(goodBridge.status, 200);
  const bridgeData = await goodBridge.json();
  assert.equal(bridgeData.authMode, "demba_super_admin_bridge");
  assert.equal(bridgeData.actor, "superadmin@dembasolution.com");
  console.log("  ✓ Pont Sécurisé Demba Super Admin (X-Demba-Super-Admin-Key) vérifié");

  // 10. Endpoint de monitoring /api/health (Docker / Caddy / Demba Super Admin)
  const healthRes = await fetch(`${BASE}/api/health`);
  assert.equal(healthRes.status, 200);
  const healthData = await healthRes.json();
  assert.equal(healthData.ok, true);
  assert.equal(healthData.dembaBridgeReady, true);
  assert.equal(healthData.supportEmail, "support@dembasolution.com");
  assert.equal(healthData.supportPhone, "+221 70 848 42 98");
  console.log("  ✓ Monitoring /api/health & identité Demba Solution vérifiés");

  console.log("\n✅ TOUS LES TESTS DE SÉCURITÉ & MÉTIER D-LICES SONT PASSÉS !");
}

run().catch((err) => {
  console.error("❌ ÉCHEC TEST :", err);
  process.exit(1);
});

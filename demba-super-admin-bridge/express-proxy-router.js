/**
 * DEMBA SUPER ADMIN — Proxy Express / Node.js vers D-lices
 * -----------------------------------------------------------------------------
 * À utiliser si le backend de DEMBA tourne sur Express / Node.js :
 *
 *   const dlicesAdminRouter = require("./d-lices/demba-super-admin-bridge/express-proxy-router");
 *   app.use("/api/super-admin/d-lices", requireSuperAdminMiddleware, dlicesAdminRouter);
 *
 * Variables d'environnement requises dans DEMBA/.env :
 *   DLICES_INTERNAL_URL=http://127.0.0.1:3001
 *   DEMBA_SUPER_ADMIN_BRIDGE_SECRET=<secret_partagé_avec_d-lices>
 */

const express = require("express");
const router = express.Router();

const DLICES_BASE = (process.env.DLICES_INTERNAL_URL || "http://127.0.0.1:3001").replace(
  /\/+$/,
  ""
);
const BRIDGE_SECRET = process.env.DEMBA_SUPER_ADMIN_BRIDGE_SECRET || "";

async function proxyRequest(req, res) {
  if (!BRIDGE_SECRET) {
    return res.status(500).json({
      ok: false,
      error: "DEMBA_SUPER_ADMIN_BRIDGE_SECRET manquant dans DEMBA/.env",
    });
  }

  const actor =
    (req.user && (req.user.email || req.user.name)) ||
    req.headers["x-demba-super-admin-email"] ||
    "Demba Super Admin";

  try {
    const upstream = await fetch(`${DLICES_BASE}/api/editor`, {
      method: req.method,
      headers: {
        "Content-Type": "application/json",
        "X-Demba-Super-Admin-Key": BRIDGE_SECRET,
        "X-Demba-Admin-Actor": String(actor),
      },
      body: req.method === "POST" ? JSON.stringify(req.body || {}) : undefined,
    });

    const data = await upstream.json();
    return res.status(upstream.status).json(data);
  } catch {
    return res.status(502).json({
      ok: false,
      error: `Service D-lices inaccessible sur ${DLICES_BASE}/api/editor`,
    });
  }
}

router.get("/", proxyRequest);
router.post("/", proxyRequest);

module.exports = router;

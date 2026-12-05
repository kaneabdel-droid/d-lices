import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import {
  createEditorSessionCookie,
  generateSignedUpdateCode,
  isStandaloneEditorDisabled,
  mintAndRecordLicense,
  readEditorLedger,
  verifyDembaBridgeKey,
  verifyEditorMasterKey,
  verifyEditorSessionCookie,
  writeEditorLedger,
} from "@/lib/editor-ledger";
import { OFFICIAL_UPDATE_PACKAGES } from "@/lib/crypto";
import type { LicenseTierCode } from "@/lib/types";

const COOKIE_NAME = "dlices_editor_session";

function getAuthContext(req: NextRequest): {
  authorized: boolean;
  authMode: "demba_super_admin_bridge" | "standalone_session" | "none";
  actor: string;
} {
  const bridgeHeader = req.headers.get("x-demba-super-admin-key");
  if (verifyDembaBridgeKey(bridgeHeader)) {
    return {
      authorized: true,
      authMode: "demba_super_admin_bridge",
      actor: req.headers.get("x-demba-admin-actor") || "Demba Super Admin",
    };
  }
  if (!isStandaloneEditorDisabled()) {
    const cookie = req.cookies.get(COOKIE_NAME)?.value;
    if (verifyEditorSessionCookie(cookie)) {
      return {
        authorized: true,
        authMode: "standalone_session",
        actor: "Console Éditeur",
      };
    }
  }
  return { authorized: false, authMode: "none", actor: "" };
}

export async function GET(req: NextRequest) {
  const auth = getAuthContext(req);
  if (!auth.authorized) {
    return NextResponse.json(
      {
        ok: false,
        authenticated: false,
        standaloneDisabled: isStandaloneEditorDisabled(),
      },
      { status: 401 }
    );
  }
  const ledger = await readEditorLedger();
  return NextResponse.json({
    ok: true,
    authenticated: true,
    authMode: auth.authMode,
    actor: auth.actor,
    ledger,
    builtinReleases: Object.values(OFFICIAL_UPDATE_PACKAGES),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action } = body ?? {};

    if (action === "login") {
      if (isStandaloneEditorDisabled()) {
        return NextResponse.json(
          {
            ok: false,
            error: "Console autonome désactivée — administrez D-lices depuis Demba Super Admin.",
          },
          { status: 403 }
        );
      }
      const { masterKey = "" } = body;
      if (!verifyEditorMasterKey(String(masterKey))) {
        return NextResponse.json(
          { ok: false, error: "Clé maître éditeur invalide." },
          { status: 401 }
        );
      }
      const res = NextResponse.json({ ok: true, authenticated: true });
      res.cookies.set(COOKIE_NAME, createEditorSessionCookie(), {
        httpOnly: true,
        sameSite: "strict",
        path: "/",
        maxAge: 12 * 60 * 60,
      });
      return res;
    }

    if (action === "logout") {
      const res = NextResponse.json({ ok: true });
      res.cookies.delete(COOKIE_NAME);
      return res;
    }

    const auth = getAuthContext(req);
    if (!auth.authorized) {
      return NextResponse.json(
        { ok: false, error: "Session éditeur ou clé Demba Super Admin requise." },
        { status: 401 }
      );
    }

    if (action === "mint_license") {
      const {
        tierCode = "pro",
        buyerName,
        buyerPhone,
        paymentChannel = "direct_cash",
      } = body;
      if (!buyerName || !buyerPhone) {
        return NextResponse.json(
          { ok: false, error: "Nom de la boulangerie et téléphone requis." },
          { status: 400 }
        );
      }
      const prefix =
        paymentChannel === "maketou" ? "MKT" : paymentChannel === "direct_cash" ? "CASH" : "VIR";
      const referenceCode = `${prefix}-2026-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
      const record = await mintAndRecordLicense({
        tierCode: tierCode as LicenseTierCode,
        buyerName: String(buyerName).trim(),
        buyerPhone: String(buyerPhone).trim(),
        paymentChannel,
        referenceCode,
      });
      const ledger = await readEditorLedger();
      return NextResponse.json({ ok: true, license: record, ledger });
    }

    if (action === "approve_order") {
      const { orderId } = body;
      const ledger = await readEditorLedger();
      const target = ledger.orders.find((o) => o.id === orderId);
      if (!target) {
        return NextResponse.json({ ok: false, error: "Commande introuvable." }, { status: 404 });
      }
      const record = await mintAndRecordLicense({
        tierCode: target.tierCode,
        buyerName: target.buyerName,
        buyerPhone: target.buyerPhone,
        paymentChannel: target.paymentChannel,
        referenceCode: target.referenceCode,
      });
      const updatedLedger = await readEditorLedger();
      updatedLedger.orders = updatedLedger.orders.map((o) =>
        o.id === orderId ? { ...o, status: "issued", issuedKey: record.rawKey } : o
      );
      await writeEditorLedger(updatedLedger);
      return NextResponse.json({ ok: true, license: record, ledger: updatedLedger });
    }

    if (action === "reject_order") {
      const { orderId } = body;
      const ledger = await readEditorLedger();
      ledger.orders = ledger.orders.map((o) =>
        o.id === orderId ? { ...o, status: "rejected" } : o
      );
      await writeEditorLedger(ledger);
      return NextResponse.json({ ok: true, ledger });
    }

    if (action === "toggle_revoke_license") {
      const { licenseId } = body;
      const ledger = await readEditorLedger();
      ledger.licenses = ledger.licenses.map((l) =>
        l.id === licenseId
          ? { ...l, status: l.status === "active" ? "revoked" : "active" }
          : l
      );
      await writeEditorLedger(ledger);
      return NextResponse.json({ ok: true, ledger });
    }

    if (action === "create_release") {
      const { major = 2, minor = 6, title, deltaSizeKb = 45, changelog = [] } = body;
      if (!title || !String(title).trim()) {
        return NextResponse.json({ ok: false, error: "Titre de mise à jour requis." }, { status: 400 });
      }
      const { code, version } = generateSignedUpdateCode(Number(major), Number(minor));
      const ledger = await readEditorLedger();
      const pkg = {
        code,
        version,
        title: String(title).trim(),
        deltaSizeKb: Math.max(12, Number(deltaSizeKb) || 40),
        additiveOnly: true as const,
        featureFlags: { [`release_${version.replace(/\./g, "_")}`]: true },
        changelog:
          Array.isArray(changelog) && changelog.length > 0
            ? changelog.map(String)
            : ["Améliorations de performance", "Intégrité 100% garantie sans toucher aux données client"],
      };
      ledger.customReleases = [
        pkg,
        ...ledger.customReleases.filter((r) => r.code !== pkg.code),
      ];
      await writeEditorLedger(ledger);
      return NextResponse.json({ ok: true, release: pkg, ledger });
    }

    return NextResponse.json({ ok: false, error: "Action éditeur inconnue." }, { status: 400 });
  } catch {
    return NextResponse.json({ ok: false, error: "Erreur serveur Console Éditeur." }, { status: 500 });
  }
}

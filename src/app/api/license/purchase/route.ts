import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { generateSignedLicenseKey } from "@/lib/crypto";
import { LICENSE_TIERS } from "@/lib/demo-store";
import {
  mintAndRecordLicense,
  readEditorLedger,
  writeEditorLedger,
} from "@/lib/editor-ledger";
import type { LicenseTierCode } from "@/lib/types";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      tierCode,
      paymentChannel,
      buyerName,
      buyerPhone,
      buyerEmail,
      proofNote,
      simulateInstantConfirm = false,
    } = body ?? {};

    const tier = LICENSE_TIERS.find((t) => t.code === tierCode);
    if (!tier) {
      return NextResponse.json({ ok: false, error: "Niveau de licence inconnu." }, { status: 400 });
    }
    if (!buyerName || !buyerPhone) {
      return NextResponse.json(
        { ok: false, error: "Nom du bénéficiaire et numéro de téléphone requis." },
        { status: 400 }
      );
    }

    const prefix =
      paymentChannel === "maketou"
        ? "MKT"
        : paymentChannel === "direct_cash"
          ? "CASH"
          : "VIR";
    const refSuffix = crypto.randomBytes(3).toString("hex").toUpperCase();
    const referenceCode = `${prefix}-2026-${refSuffix}`;

    const maketouStoreBase =
      process.env.MAKETOU_STORE_URL || "https://maketou.com/d-lices";
    const tierMaketouUrls: Record<LicenseTierCode, string | undefined> = {
      starter: process.env.MAKETOU_URL_STARTER,
      pro: process.env.MAKETOU_URL_PRO,
      enterprise: process.env.MAKETOU_URL_ENTERPRISE,
      network: process.env.MAKETOU_URL_NETWORK,
    };
    const tierMaketouProductIds: Record<LicenseTierCode, string | undefined> = {
      starter: process.env.MAKETOU_PRODUCT_ID_STARTER || process.env.MAKETOU_PRODUCT_ID,
      pro: process.env.MAKETOU_PRODUCT_ID_PRO || process.env.MAKETOU_PRODUCT_ID,
      enterprise: process.env.MAKETOU_PRODUCT_ID_ENTERPRISE || process.env.MAKETOU_PRODUCT_ID,
      network: process.env.MAKETOU_PRODUCT_ID_NETWORK || process.env.MAKETOU_PRODUCT_ID,
    };
    const directProductUrl = tierMaketouUrls[tier.code as LicenseTierCode];
    let maketouUrl =
      paymentChannel === "maketou"
        ? directProductUrl ||
        `${maketouStoreBase}?plan=${tier.code}&ref=${referenceCode}&amount=${tier.priceFcfa}`
        : undefined;

    if (paymentChannel === "maketou" && process.env.MAKETOU_API_KEY) {
      const productDocumentId = tierMaketouProductIds[tier.code as LicenseTierCode];
      if (productDocumentId) {
        try {
          const maketouApiUrl = (process.env.MAKETOU_API_URL || "https://api.maketou.net").replace(/\/+$/, "");
          const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://d-lices.dembasolution.com").replace(/\/+$/, "");
          const mRes = await fetch(`${maketouApiUrl}/api/v1/stores/cart/checkout`, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${process.env.MAKETOU_API_KEY}`,
              Accept: "application/json",
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              productDocumentId,
              email: buyerEmail || "client@dembasolution.com",
              firstName: String(buyerName).trim(),
              lastName: "D-lices",
              phone: String(buyerPhone).trim(),
              redirectURL: `${appUrl}/installer?ref=${encodeURIComponent(referenceCode)}`,
              meta: { paymentId: referenceCode, tierCode: tier.code },
            }),
            signal: AbortSignal.timeout(15000),
          });
          const mData = await mRes.json().catch(() => null);
          if (mRes.ok && mData?.redirectUrl) {
            maketouUrl = mData.redirectUrl;
          }
        } catch {
          // Repli automatique sur le lien boutique Maketou direct
        }
      }
    }

    let issuedKey: string | undefined;
    let maskedKey: string | undefined;
    if (simulateInstantConfirm) {
      const minted = await mintAndRecordLicense({
        tierCode: tier.code as LicenseTierCode,
        buyerName: String(buyerName).trim(),
        buyerPhone: String(buyerPhone).trim(),
        paymentChannel,
        referenceCode,
      });
      issuedKey = minted.rawKey;
      maskedKey = minted.maskedKey;
    } else {
      // Pré-valider la signature sans émettre tant que l'éditeur n'a pas approuvé
      generateSignedLicenseKey(tier.code as LicenseTierCode, referenceCode);
    }

    // Consigner la commande dans le registre Éditeur (/admin-editeur)
    const ledger = await readEditorLedger();
    const orderId = `po-${Date.now()}`;
    ledger.orders = [
      {
        id: orderId,
        referenceCode,
        tierCode: tier.code,
        paymentChannel,
        buyerName: String(buyerName).trim(),
        buyerPhone: String(buyerPhone).trim(),
        proofNote: proofNote ? String(proofNote).trim() : undefined,
        amountFcfa: tier.priceFcfa,
        status: simulateInstantConfirm ? "issued" : "pending",
        issuedKey,
        createdAt: new Date().toISOString().slice(0, 10),
      },
      ...ledger.orders,
    ];
    await writeEditorLedger(ledger);

    return NextResponse.json({
      ok: true,
      order: {
        id: orderId,
        referenceCode,
        tierCode: tier.code,
        paymentChannel,
        buyerName,
        buyerPhone,
        buyerEmail: buyerEmail || "",
        proofNote: proofNote || "",
        amountFcfa: tier.priceFcfa,
        status: simulateInstantConfirm ? "issued" : "pending",
        maketouUrl,
        issuedKey,
        maskedKey,
        bankDetails: {
          iban: process.env.DIRECT_BANK_IBAN || "SN048 08002 01057183001 43",
          holder: process.env.DIRECT_BANK_HOLDER || "DEMBA SOLUTION / D-LICES",
          cashDeskPhone: process.env.DIRECT_CASH_PHONE || "+221 70 848 42 98",
          supportEmail: process.env.SUPPORT_EMAIL || "support@dembasolution.com",
        },
        createdAt: new Date().toISOString().slice(0, 10),
      },
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Impossible de créer la commande de clé d'installation." },
      { status: 500 }
    );
  }
}

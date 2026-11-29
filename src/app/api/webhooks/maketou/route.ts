import { NextRequest, NextResponse } from "next/server";
import { generateSignedLicenseKey, verifyMaketouSignature } from "@/lib/crypto";
import type { LicenseTierCode } from "@/lib/types";

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get("x-maketou-signature");

    if (!verifyMaketouSignature(rawBody, signature)) {
      return NextResponse.json(
        { ok: false, error: "Signature webhook Maketou invalide." },
        { status: 401 }
      );
    }

    const payload = JSON.parse(rawBody);
    const tierCode = (payload?.plan || "pro") as LicenseTierCode;
    const reference = String(payload?.reference || `MKT-${Date.now()}`);

    const license = generateSignedLicenseKey(tierCode, reference);

    return NextResponse.json({
      ok: true,
      reference,
      tierCode,
      isLifetime: true,
      licenseKeyMasked: license.maskedKey,
      message: "Paiement Maketou validé et clé d'installation illimitée générée.",
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Charge utile webhook invalide." },
      { status: 400 }
    );
  }
}

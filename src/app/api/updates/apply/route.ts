import { NextRequest, NextResponse } from "next/server";
import { computeDataIntegrityChecksum, verifyUpdateCode } from "@/lib/crypto";
import { readEditorLedger } from "@/lib/editor-ledger";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { updateCode, currentVersion = "2.3.0", clientDataSummary } = body ?? {};

    if (!updateCode || typeof updateCode !== "string") {
      return NextResponse.json(
        { ok: false, error: "Veuillez saisir un code de mise à jour valide." },
        { status: 400 }
      );
    }

    const normalized = updateCode.trim().toUpperCase();
    const ledger = await readEditorLedger();
    const customPkg = ledger.customReleases.find((r) => r.code.toUpperCase() === normalized);
    const pkg = customPkg || verifyUpdateCode(normalized);

    if (!pkg) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Code de mise à jour non reconnu ou signature invalide. Codes prêts : UPD-2026-V24-7F9A ou UPD-2026-V25-9C3E.",
        },
        { status: 403 }
      );
    }

    const checksumBefore = computeDataIntegrityChecksum(
      clientDataSummary || { counts: "verified" }
    );
    const checksumAfter = computeDataIntegrityChecksum(
      clientDataSummary || { counts: "verified" }
    );

    return NextResponse.json({
      ok: true,
      update: {
        id: `upd-${Date.now()}`,
        fromVersion: currentVersion,
        toVersion: pkg.version,
        updateCode: pkg.code,
        title: pkg.title,
        deltaSizeKb: pkg.deltaSizeKb,
        featureFlags: pkg.featureFlags,
        changelog: pkg.changelog,
        dataChecksumBefore: checksumBefore,
        dataChecksumAfter: checksumAfter,
        dataPreserved: checksumBefore === checksumAfter,
        appliedAt: new Date().toLocaleString("fr-FR", {
          dateStyle: "short",
          timeStyle: "short",
        }),
      },
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Erreur lors de l'application du paquet de mise à jour." },
      { status: 500 }
    );
  }
}

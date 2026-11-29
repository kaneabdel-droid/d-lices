import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { createDeviceBindingToken, verifySignedLicenseKey } from "@/lib/crypto";
import { readEditorLedger } from "@/lib/editor-ledger";

const VAULT_DIR = path.join(
  /*turbopackIgnore: true*/ process.cwd(),
  process.env.ENTERPRISE_STORAGE_DIR || ".dlices-cloud-vault"
);

interface LicenseRegistry {
  [keyHash: string]: {
    maxDevices: number;
    devices: { fingerprint: string; deviceName: string; deviceType: string; revoked: boolean }[];
  };
}

async function readRegistry(): Promise<LicenseRegistry> {
  try {
    const raw = await fs.readFile(path.join(VAULT_DIR, "_license_seats.json"), "utf8");
    return JSON.parse(raw) as LicenseRegistry;
  } catch {
    return {};
  }
}

async function writeRegistry(reg: LicenseRegistry): Promise<void> {
  await fs.mkdir(VAULT_DIR, { recursive: true });
  const target = path.join(VAULT_DIR, "_license_seats.json");
  await fs.writeFile(`${target}.tmp`, JSON.stringify(reg, null, 2), "utf8");
  await fs.rename(`${target}.tmp`, target);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { licenseKey, deviceName, deviceType, fingerprint } = body ?? {};

    if (!licenseKey || !fingerprint) {
      return NextResponse.json(
        { ok: false, error: "Clé d'installation et empreinte du poste obligatoires." },
        { status: 400 }
      );
    }

    const verified = verifySignedLicenseKey(String(licenseKey));
    if (!verified.valid || !verified.tier || !verified.maxDevices || !verified.keyHash) {
      return NextResponse.json(
        {
          ok: false,
          code: "INVALID_SIGNATURE",
          error:
            "Signature cryptographique invalide : clé contrefaite, altérée ou mal saisie. Tentative consignée.",
        },
        { status: 403 }
      );
    }

    // Vérifier si l'éditeur a révoqué cette clé dans le registre maître anti-piratage
    const ledger = await readEditorLedger();
    const ledgerEntry = ledger.licenses.find((l) => l.keyHash === verified.keyHash);
    if (ledgerEntry && ledgerEntry.status === "revoked") {
      return NextResponse.json(
        {
          ok: false,
          code: "LICENSE_REVOKED_BY_EDITOR",
          error: "Cette clé d'installation a été révoquée par l'éditeur D-lices (anti-piratage).",
        },
        { status: 403 }
      );
    }

    const registry = await readRegistry();
    const entry = registry[verified.keyHash] || {
      maxDevices: verified.maxDevices,
      devices: [],
    };

    const existing = entry.devices.find((d) => d.fingerprint === String(fingerprint));
    if (existing?.revoked) {
      return NextResponse.json(
        { ok: false, code: "DEVICE_REVOKED", error: "Ce poste a été révoqué par l'administrateur." },
        { status: 403 }
      );
    }

    const activeCount = entry.devices.filter((d) => !d.revoked).length;
    if (!existing) {
      if (activeCount >= verified.maxDevices) {
        return NextResponse.json(
          {
            ok: false,
            code: "SEAT_LIMIT_REACHED",
            error: `Limite de postes atteinte (${verified.maxDevices} postes max pour le niveau ${verified.tier.toUpperCase()}).`,
          },
          { status: 403 }
        );
      }
      entry.devices.push({
        fingerprint: String(fingerprint),
        deviceName: String(deviceName || "Poste D-lices"),
        deviceType: String(deviceType || "desktop"),
        revoked: false,
      });
      registry[verified.keyHash] = entry;
      await writeRegistry(registry);
    }

    const bindingToken = createDeviceBindingToken(verified.keyHash, String(fingerprint));

    return NextResponse.json({
      ok: true,
      license: {
        tierCode: verified.tier,
        maxDevices: verified.maxDevices,
        keyMasked: verified.maskedKey,
        isLifetime: true,
        signatureVerified: true,
        bindingTokenPreview: `${bindingToken.slice(0, 12)}…`,
      },
      message: `Clé illimitée niveau ${verified.tier.toUpperCase()} (${verified.maxDevices} postes) vérifiée et liée cryptographiquement à ce poste.`,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Erreur lors de la vérification cryptographique de la clé." },
      { status: 500 }
    );
  }
}

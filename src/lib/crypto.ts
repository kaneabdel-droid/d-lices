import crypto from "crypto";
import type { LicenseTierCode } from "./types";

const LICENSE_SECRET =
  process.env.LICENSE_SIGNING_SECRET || "d-lices-dev-hmac-secret-change-in-production-2026";
const UPDATE_SECRET =
  process.env.UPDATE_SIGNING_SECRET || "d-lices-update-hmac-secret-change-in-production-2026";
const MAKETOU_SECRET =
  process.env.MAKETOU_WEBHOOK_SECRET || "d-lices-maketou-webhook-secret-2026";
const CLOUD_ENC_SECRET =
  process.env.ENTERPRISE_CLOUD_ENCRYPTION_KEY ||
  "d-lices-enterprise-cloud-aes256-secret-2026";

const TIER_PREFIX: Record<LicenseTierCode, string> = {
  starter: "ST2",
  pro: "PR5",
  enterprise: "EN15",
  network: "NW50",
};

export const TIER_SEATS: Record<LicenseTierCode, number> = {
  starter: 2,
  pro: 5,
  enterprise: 15,
  network: 50,
};

/**
 * Génère une clé d'installation cryptographiquement signée à durée illimitée.
 */
export function generateSignedLicenseKey(tier: LicenseTierCode, seed?: string): {
  rawKey: string;
  maskedKey: string;
  keyHash: string;
  hmacSignature: string;
} {
  const prefix = TIER_PREFIX[tier];
  const entropy = seed
    ? crypto.createHash("sha256").update(seed).digest("hex").toUpperCase()
    : crypto.randomBytes(8).toString("hex").toUpperCase();
  const block1 = entropy.slice(0, 4);
  const block2 = entropy.slice(4, 8);
  const payload = `DLCS-${prefix}-${block1}-${block2}`;
  const fullHmac = crypto
    .createHmac("sha256", LICENSE_SECRET)
    .update(payload)
    .digest("hex")
    .toUpperCase();
  const sig6 = fullHmac.slice(0, 6);
  const rawKey = `${payload}-${sig6}`;
  const maskedKey = `DLCS-${prefix}-${block1}-••••-${sig6}`;
  const keyHash = crypto.createHash("sha256").update(rawKey).digest("hex");

  return { rawKey, maskedKey, keyHash, hmacSignature: fullHmac };
}

/**
 * Vérifie une clé d'installation en temps constant (anti-timing attack & anti-clonage).
 */
export function verifySignedLicenseKey(rawKey: string): {
  valid: boolean;
  tier?: LicenseTierCode;
  maxDevices?: number;
  maskedKey?: string;
  keyHash?: string;
} {
  const normalized = rawKey.trim().toUpperCase();
  const parts = normalized.split("-");
  if (parts.length !== 5 || parts[0] !== "DLCS") {
    return { valid: false };
  }

  const [, tierCodeRaw, block1, block2, providedSig] = parts;
  const tierEntry = (Object.entries(TIER_PREFIX) as [LicenseTierCode, string][]).find(
    ([, code]) => code === tierCodeRaw
  );
  if (!tierEntry || block1.length !== 4 || block2.length !== 4 || providedSig.length !== 6) {
    return { valid: false };
  }

  const [tier] = tierEntry;
  const payload = `DLCS-${tierCodeRaw}-${block1}-${block2}`;
  const expectedSig = crypto
    .createHmac("sha256", LICENSE_SECRET)
    .update(payload)
    .digest("hex")
    .toUpperCase()
    .slice(0, 6);

  const a = Buffer.from(providedSig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false };
  }

  return {
    valid: true,
    tier,
    maxDevices: TIER_SEATS[tier],
    maskedKey: `DLCS-${tierCodeRaw}-${block1}-••••-${providedSig}`,
    keyHash: crypto.createHash("sha256").update(normalized).digest("hex"),
  };
}

export function hashAccessKey(pinOrKey: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(pinOrKey, salt, 32).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyAccessKey(pinOrKey: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(pinOrKey, salt, 32);
  const original = Buffer.from(keyHex, "hex");
  return derived.length === original.length && crypto.timingSafeEqual(derived, original);
}

export function createDeviceBindingToken(licenseHash: string, deviceFingerprint: string): string {
  const nonce = crypto.randomBytes(12).toString("hex");
  return crypto
    .createHmac("sha256", LICENSE_SECRET)
    .update(`${licenseHash}:${deviceFingerprint}:${nonce}`)
    .digest("hex");
}

export function computeDataIntegrityChecksum(snapshot: unknown): string {
  return crypto
    .createHash("sha256")
    .update(JSON.stringify(snapshot))
    .digest("hex")
    .slice(0, 16)
    .toUpperCase();
}

/**
 * Chiffrement AES-256-GCM authentifié pour le coffre-fort Cloud Privé de l'entreprise.
 */
export function encryptEnterpriseVault(plainObject: unknown, namespaceKey: string): {
  iv: string;
  authTag: string;
  ciphertext: string;
  hmac: string;
} {
  const key = crypto
    .createHash("sha256")
    .update(`${CLOUD_ENC_SECRET}:${namespaceKey}`)
    .digest();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const plaintext = JSON.stringify(plainObject);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  const ciphertextB64 = encrypted.toString("base64");
  const ivHex = iv.toString("hex");
  const tagHex = authTag.toString("hex");
  const hmac = crypto
    .createHmac("sha256", key)
    .update(`${ivHex}:${tagHex}:${ciphertextB64}`)
    .digest("hex");

  return { iv: ivHex, authTag: tagHex, ciphertext: ciphertextB64, hmac };
}

export function decryptEnterpriseVault<T = unknown>(
  envelope: { iv: string; authTag: string; ciphertext: string; hmac: string },
  namespaceKey: string
): T {
  const key = crypto
    .createHash("sha256")
    .update(`${CLOUD_ENC_SECRET}:${namespaceKey}`)
    .digest();
  const expectedHmac = crypto
    .createHmac("sha256", key)
    .update(`${envelope.iv}:${envelope.authTag}:${envelope.ciphertext}`)
    .digest("hex");

  const a = Buffer.from(envelope.hmac, "utf8");
  const b = Buffer.from(expectedHmac, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    throw new Error("Enveloppe Cloud altérée (échec vérification HMAC).");
  }

  const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(envelope.iv, "hex"));
  decipher.setAuthTag(Buffer.from(envelope.authTag, "hex"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(envelope.ciphertext, "base64")),
    decipher.final(),
  ]);
  return JSON.parse(decrypted.toString("utf8")) as T;
}

export function verifyMaketouSignature(rawBody: string, signatureHeader: string | null): boolean {
  if (!signatureHeader) return false;
  const expected = crypto
    .createHmac("sha256", MAKETOU_SECRET)
    .update(rawBody)
    .digest("hex");
  const a = Buffer.from(signatureHeader.replace(/^sha256=/, ""), "utf8");
  const b = Buffer.from(expected, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export interface SignedUpdatePackage {
  code: string;
  version: string;
  title: string;
  deltaSizeKb: number;
  additiveOnly: true;
  featureFlags: Record<string, boolean>;
  changelog: string[];
}

export const OFFICIAL_UPDATE_PACKAGES: Record<string, SignedUpdatePackage> = {
  "UPD-2026-V24-7F9A": {
    code: "UPD-2026-V24-7F9A",
    version: "2.4.0",
    title: "Pack Performance, Reçus WhatsApp & QR Rapide",
    deltaSizeKb: 42,
    additiveOnly: true,
    featureFlags: {
      whatsapp_receipts: true,
      batch_margin_analytics: true,
      compressed_qr_sync: true,
    },
    changelog: [
      "Partage direct des reçus de caisse & bons de livraison via WhatsApp",
      "Compression accélérée des paquets QR Code & Bluetooth (-40% taille)",
      "Calcul automatique des marges nettes par fournée et par kiosque",
      "Intégrité 100% garantie : aucune donnée client modifiée ou écrasée",
    ],
  },
  "UPD-2026-V25-9C3E": {
    code: "UPD-2026-V25-9C3E",
    version: "2.5.0",
    title: "Module Prévision Farine & Multi-Kiosques Cloud Privé",
    deltaSizeKb: 54,
    additiveOnly: true,
    featureFlags: {
      whatsapp_receipts: true,
      batch_margin_analytics: true,
      compressed_qr_sync: true,
      smart_flour_forecast: true,
      multi_kiosk_alerts: true,
    },
    changelog: [
      "Prévision automatique des besoins en sacs de farine selon l'agenda cérémonies",
      "Synchronisation Cloud Privé différentielle multi-kiosques",
      "Export comptable OHADA / SYSCOHADA optimisé en 1 clic",
      "Zéro impact sur l'historique des ventes, clients, stock et comptabilité",
    ],
  },
};

export function verifyUpdateCode(code: string): SignedUpdatePackage | null {
  const normalized = code.trim().toUpperCase();
  const pkg = OFFICIAL_UPDATE_PACKAGES[normalized];
  if (pkg) return pkg;

  const match = normalized.match(/^UPD-(\d{4})-V(\d)(\d)-([A-F0-9]{4})$/);
  if (!match) return null;
  const [, year, major, minor, sig] = match;
  const expected = crypto
    .createHmac("sha256", UPDATE_SECRET)
    .update(`UPD-${year}-V${major}${minor}`)
    .digest("hex")
    .toUpperCase()
    .slice(0, 4);
  if (sig !== expected) return null;

  return {
    code: normalized,
    version: `${major}.${minor}.0`,
    title: `Mise à jour officielle v${major}.${minor}.0`,
    deltaSizeKb: 36,
    additiveOnly: true,
    featureFlags: { custom_signed_release: true },
    changelog: [
      "Correctifs de sécurité et optimisations de vitesse",
      "Mise à jour strictement additive sans altération des données client",
    ],
  };
}

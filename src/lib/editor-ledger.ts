import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import type { LicenseTierCode } from "./types";
import { generateSignedLicenseKey, TIER_SEATS, type SignedUpdatePackage } from "./crypto";

const VAULT_DIR = path.join(
  /*turbopackIgnore: true*/ process.cwd(),
  process.env.ENTERPRISE_STORAGE_DIR || ".dlices-cloud-vault"
);
const LEDGER_PATH = path.join(VAULT_DIR, "_editor_ledger.json");

const EDITOR_MASTER_KEY = process.env.EDITOR_MASTER_KEY || "DLICES-ADMIN-2026";
const DEMBA_BRIDGE_SECRET =
  process.env.DEMBA_SUPER_ADMIN_BRIDGE_SECRET || EDITOR_MASTER_KEY;
const UPDATE_SECRET =
  process.env.UPDATE_SIGNING_SECRET || "d-lices-update-hmac-secret-change-in-production-2026";
const SESSION_SECRET =
  process.env.ACCESS_TOKEN_SECRET || "d-lices-editor-session-secret-change-in-production-2026";

export interface IssuedLicenseRecord {
  id: string;
  keyHash: string;
  rawKey: string;
  maskedKey: string;
  tierCode: LicenseTierCode;
  maxDevices: number;
  buyerName: string;
  buyerPhone: string;
  paymentChannel: "maketou" | "direct_cash" | "direct_transfer";
  referenceCode: string;
  status: "active" | "revoked";
  issuedAt: string;
}

export interface EditorPurchaseRequest {
  id: string;
  referenceCode: string;
  tierCode: LicenseTierCode;
  paymentChannel: "maketou" | "direct_cash" | "direct_transfer";
  buyerName: string;
  buyerPhone: string;
  proofNote?: string;
  amountFcfa: number;
  status: "pending" | "issued" | "rejected";
  issuedKey?: string;
  createdAt: string;
}

export interface EditorLedger {
  licenses: IssuedLicenseRecord[];
  orders: EditorPurchaseRequest[];
  customReleases: SignedUpdatePackage[];
}

const DEFAULT_LEDGER: EditorLedger = {
  licenses: [
    {
      id: "lic-seed-1",
      keyHash: "seed-pro-default",
      rawKey: "DLCS-PR5-8A4C-••••-E91B20",
      maskedKey: "DLCS-PR5-8A4C-••••-E91B20",
      tierCode: "pro",
      maxDevices: 5,
      buyerName: "Boulangerie-Pâtisserie D-lices",
      buyerPhone: "+225 07 84 21 90 12",
      paymentChannel: "maketou",
      referenceCode: "MKT-2026-904812",
      status: "active",
      issuedAt: "2026-09-14",
    },
  ],
  orders: [
    {
      id: "po-seed-1",
      referenceCode: "VIR-2026-7A2C11",
      tierCode: "enterprise",
      paymentChannel: "direct_transfer",
      buyerName: "Pâtisserie Royale Plateau",
      buyerPhone: "+225 05 12 44 88 10",
      proofNote: "Virement SGCI N°884210 — 100 000 FCFA",
      amountFcfa: 100000,
      status: "pending",
      createdAt: "2026-11-28",
    },
    {
      id: "po-seed-2",
      referenceCode: "CASH-2026-4F90B2",
      tierCode: "starter",
      paymentChannel: "direct_cash",
      buyerName: "Boulangerie Espoir Yopougon",
      buyerPhone: "+225 07 66 23 19 04",
      proofNote: "Versement caisse agence Cocody — Reçu #219",
      amountFcfa: 50000,
      status: "pending",
      createdAt: "2026-11-29",
    },
  ],
  customReleases: [],
};

export async function readEditorLedger(): Promise<EditorLedger> {
  try {
    const raw = await fs.readFile(LEDGER_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<EditorLedger>;
    return {
      licenses: parsed.licenses || DEFAULT_LEDGER.licenses,
      orders: parsed.orders || DEFAULT_LEDGER.orders,
      customReleases: parsed.customReleases || [],
    };
  } catch {
    return structuredClone(DEFAULT_LEDGER);
  }
}

export async function writeEditorLedger(ledger: EditorLedger): Promise<void> {
  await fs.mkdir(VAULT_DIR, { recursive: true });
  const tmp = `${LEDGER_PATH}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(ledger, null, 2), "utf8");
  await fs.rename(tmp, LEDGER_PATH);
}

export function verifyEditorMasterKey(provided: string): boolean {
  const a = Buffer.from(provided.trim(), "utf8");
  const b = Buffer.from(EDITOR_MASTER_KEY.trim(), "utf8");
  return a.length === b.length && a.length > 0 && crypto.timingSafeEqual(a, b);
}

export function verifyDembaBridgeKey(provided?: string | null): boolean {
  if (!provided) return false;
  const a = Buffer.from(provided.trim(), "utf8");
  const b = Buffer.from(DEMBA_BRIDGE_SECRET.trim(), "utf8");
  return a.length === b.length && a.length > 0 && crypto.timingSafeEqual(a, b);
}

export function isStandaloneEditorDisabled(): boolean {
  return process.env.DISABLE_STANDALONE_EDITOR === "true";
}

export function createEditorSessionCookie(): string {
  const issued = String(Date.now());
  const sig = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(`editor:${issued}`)
    .digest("hex");
  return `${issued}.${sig}`;
}

export function verifyEditorSessionCookie(cookieVal?: string | null): boolean {
  if (!cookieVal) return false;
  const [issued, sig] = cookieVal.split(".");
  if (!issued || !sig) return false;
  // Validité session éditeur 12 heures
  if (Date.now() - Number(issued) > 12 * 60 * 60 * 1000) return false;
  const expected = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(`editor:${issued}`)
    .digest("hex");
  const a = Buffer.from(sig, "utf8");
  const b = Buffer.from(expected, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/**
 * Génère un code de mise à jour delta officiel signé HMAC-SHA256 : UPD-YYYY-VMM-<SIG4>
 */
export function generateSignedUpdateCode(major: number, minor: number): {
  code: string;
  version: string;
} {
  const year = new Date().getFullYear();
  const m = Math.max(1, Math.min(9, Math.floor(major)));
  const n = Math.max(0, Math.min(9, Math.floor(minor)));
  const payload = `UPD-${year}-V${m}${n}`;
  const sig = crypto
    .createHmac("sha256", UPDATE_SECRET)
    .update(payload)
    .digest("hex")
    .toUpperCase()
    .slice(0, 4);
  return {
    code: `${payload}-${sig}`,
    version: `${m}.${n}.0`,
  };
}

export async function mintAndRecordLicense(params: {
  tierCode: LicenseTierCode;
  buyerName: string;
  buyerPhone: string;
  paymentChannel: "maketou" | "direct_cash" | "direct_transfer";
  referenceCode: string;
}): Promise<IssuedLicenseRecord> {
  const ledger = await readEditorLedger();
  const generated = generateSignedLicenseKey(
    params.tierCode,
    `${params.referenceCode}-${Date.now()}`
  );
  const record: IssuedLicenseRecord = {
    id: `lic-${Date.now()}`,
    keyHash: generated.keyHash,
    rawKey: generated.rawKey,
    maskedKey: generated.maskedKey,
    tierCode: params.tierCode,
    maxDevices: TIER_SEATS[params.tierCode],
    buyerName: params.buyerName,
    buyerPhone: params.buyerPhone,
    paymentChannel: params.paymentChannel,
    referenceCode: params.referenceCode,
    status: "active",
    issuedAt: new Date().toISOString().slice(0, 10),
  };
  ledger.licenses = [record, ...ledger.licenses];
  await writeEditorLedger(ledger);
  return record;
}

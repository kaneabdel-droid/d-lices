import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import {
  computeDataIntegrityChecksum,
  decryptEnterpriseVault,
  encryptEnterpriseVault,
} from "@/lib/crypto";
import type { BakeryAppState } from "@/lib/types";

const VAULT_DIR = path.join(
  /*turbopackIgnore: true*/ process.cwd(),
  process.env.ENTERPRISE_STORAGE_DIR || ".dlices-cloud-vault"
);

function safeNamespace(ns: string): string {
  return ns.toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 48) || "default-bakery";
}

interface StoredVaultRecord {
  namespace: string;
  revision: number;
  updatedAt: string;
  lastDevice: string;
  checksum: string;
  envelope: {
    iv: string;
    authTag: string;
    ciphertext: string;
    hmac: string;
  };
}

interface SyncDataSlice {
  products?: BakeryAppState["products"];
  inputs?: BakeryAppState["inputs"];
  recipes?: BakeryAppState["recipes"];
  productionBatches?: BakeryAppState["productionBatches"];
  orders?: BakeryAppState["orders"];
  distributors?: BakeryAppState["distributors"];
  deliveries?: BakeryAppState["deliveries"];
  returns?: BakeryAppState["returns"];
  accounting?: BakeryAppState["accounting"];
  collaborators?: BakeryAppState["collaborators"];
}

function mergeById<T extends { id: string }>(existing: T[] = [], incoming: T[] = []): T[] {
  const map = new Map<string, T>();
  for (const item of existing) map.set(item.id, item);
  for (const item of incoming) {
    const prev = map.get(item.id);
    map.set(item.id, prev ? { ...prev, ...item } : item);
  }
  return Array.from(map.values());
}

/**
 * GET /api/sync/cloud?namespace=xxx
 * Récupère et déchiffre (AES-256-GCM) la dernière révision du Cloud Privé de l'entreprise.
 */
export async function GET(req: NextRequest) {
  try {
    const ns = safeNamespace(req.nextUrl.searchParams.get("namespace") || "d-lices-abidjan-01");
    const customUrl = req.nextUrl.searchParams.get("customUrl");
    const token = req.headers.get("authorization");

    // Si l'entreprise utilise son propre serveur Cloud externe (NAS, VPS, API privée)
    if (customUrl && /^https?:\/\//i.test(customUrl)) {
      const upstream = await fetch(`${customUrl}?namespace=${encodeURIComponent(ns)}`, {
        headers: token ? { Authorization: token } : undefined,
      });
      if (!upstream.ok) {
        return NextResponse.json(
          { ok: false, error: `Cloud Entreprise externe inaccessible (HTTP ${upstream.status}).` },
          { status: 502 }
        );
      }
      const data = await upstream.json();
      return NextResponse.json({ ok: true, source: "custom_enterprise_cloud", ...data });
    }

    const vaultPath = path.join(VAULT_DIR, `${ns}.vault.json`);
    try {
      const raw = await fs.readFile(vaultPath, "utf8");
      const stored = JSON.parse(raw) as StoredVaultRecord;
      const decrypted = decryptEnterpriseVault<SyncDataSlice>(stored.envelope, ns);
      return NextResponse.json({
        ok: true,
        exists: true,
        namespace: ns,
        revision: stored.revision,
        updatedAt: stored.updatedAt,
        lastDevice: stored.lastDevice,
        checksum: stored.checksum,
        data: decrypted,
      });
    } catch {
      return NextResponse.json({
        ok: true,
        exists: false,
        namespace: ns,
        revision: 0,
        message: "Aucun coffre-fort encore initialisé pour cet espace. Effectuez un premier envoi Cloud.",
      });
    }
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Erreur lecture Cloud Entreprise." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/sync/cloud
 * Chiffre (AES-256-GCM + HMAC-SHA256) et fusionne de manière non-destructive les données
 * dans le Cloud Privé de l'entreprise (coffre-fort intégré ou relais API privée).
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      namespace = "d-lices-abidjan-01",
      customCloudUrl = "",
      apiToken = "",
      deviceLabel = "Poste D-lices",
      data = {},
    } = body ?? {};

    const ns = safeNamespace(String(namespace));

    // Relais vers serveur Cloud privé externe si configuré par l'entreprise
    if (customCloudUrl && /^https?:\/\//i.test(String(customCloudUrl))) {
      const upstream = await fetch(String(customCloudUrl), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(apiToken ? { Authorization: `Bearer ${apiToken}` } : {}),
        },
        body: JSON.stringify({ namespace: ns, deviceLabel, data }),
      });
      if (!upstream.ok) {
        return NextResponse.json(
          {
            ok: false,
            error: `Échec de synchronisation vers le Cloud Entreprise (${upstream.status}).`,
          },
          { status: 502 }
        );
      }
      const upstreamRes = await upstream.json();
      return NextResponse.json({
        ok: true,
        mode: "custom_enterprise_cloud",
        ...upstreamRes,
      });
    }

    // Coffre-fort Cloud Privé intégré chiffré AES-256-GCM (écriture atomique)
    await fs.mkdir(VAULT_DIR, { recursive: true });
    const vaultPath = path.join(VAULT_DIR, `${ns}.vault.json`);

    let existingData: SyncDataSlice = {};
    let currentRevision = 0;

    try {
      const raw = await fs.readFile(vaultPath, "utf8");
      const stored = JSON.parse(raw) as StoredVaultRecord;
      existingData = decryptEnterpriseVault<SyncDataSlice>(stored.envelope, ns);
      currentRevision = stored.revision || 0;
    } catch {
      // Première initialisation du coffre-fort
    }

    const incoming = data as SyncDataSlice;
    const merged: SyncDataSlice = {
      products: mergeById(existingData.products, incoming.products),
      inputs: mergeById(existingData.inputs, incoming.inputs),
      recipes: mergeById(existingData.recipes, incoming.recipes),
      productionBatches: mergeById(existingData.productionBatches, incoming.productionBatches),
      orders: mergeById(existingData.orders, incoming.orders),
      distributors: mergeById(existingData.distributors, incoming.distributors),
      deliveries: mergeById(existingData.deliveries, incoming.deliveries),
      returns: mergeById(existingData.returns, incoming.returns),
      accounting: mergeById(existingData.accounting, incoming.accounting),
      collaborators: mergeById(existingData.collaborators, incoming.collaborators),
    };

    const nextRevision = currentRevision + 1;
    const checksum = computeDataIntegrityChecksum(merged);
    const envelope = encryptEnterpriseVault(merged, ns);
    const updatedAt = new Date().toISOString();

    const record: StoredVaultRecord = {
      namespace: ns,
      revision: nextRevision,
      updatedAt,
      lastDevice: String(deviceLabel),
      checksum,
      envelope,
    };

    const tmpPath = `${vaultPath}.tmp`;
    await fs.writeFile(tmpPath, JSON.stringify(record, null, 2), "utf8");
    await fs.rename(tmpPath, vaultPath);

    const payloadSizeKb = Math.round((Buffer.byteLength(JSON.stringify(merged), "utf8") / 1024) * 10) / 10;

    return NextResponse.json({
      ok: true,
      mode: "builtin_vault",
      namespace: ns,
      revision: nextRevision,
      checksum,
      payloadSizeKb,
      updatedAt,
      mergedData: merged,
      message: `Synchronisation Cloud Entreprise AES-256-GCM réussie (Révision #${nextRevision}).`,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Erreur lors de la synchronisation Cloud.",
      },
      { status: 500 }
    );
  }
}

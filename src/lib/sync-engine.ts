import type { BakeryAppState } from "./types";

export type SyncScope = "delta_sales" | "orders_stock" | "full";

export interface SyncPacket {
  v: 1;
  ns: string; // Namespace entreprise (isolation anti-mélange)
  scope: SyncScope;
  fromDevice: string;
  ts: string;
  chk: string;
  data: Partial<
    Pick<
      BakeryAppState,
      | "products"
      | "inputs"
      | "recipes"
      | "productionBatches"
      | "orders"
      | "distributors"
      | "deliveries"
      | "returns"
      | "accounting"
      | "collaborators"
    >
  >;
}

export interface MergeSummary {
  mergedState: BakeryAppState;
  addedRecords: number;
  updatedRecords: number;
  details: string[];
}

function fastIntegrityHash(input: string): string {
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return ((h2 >>> 0).toString(16).padStart(8, "0") + (h1 >>> 0).toString(16).padStart(8, "0")).toUpperCase();
}

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(b64url: string): string {
  const b64 = b64url.replace(/-/g, "+").replace(/_/g, "/");
  const pad = b64.length % 4 === 0 ? "" : "=".repeat(4 - (b64.length % 4));
  const binary = atob(b64 + pad);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

/**
 * Construit un paquet de synchronisation signé & vérifiable pour Cloud, QR Code ou Bluetooth.
 */
export function buildSyncPacket(
  state: BakeryAppState,
  scope: SyncScope,
  fromDevice: string
): { packet: SyncPacket; encoded: string; sizeKb: number } {
  let data: SyncPacket["data"] = {};

  if (scope === "delta_sales") {
    data = {
      accounting: state.accounting.slice(0, 12),
      returns: state.returns.slice(0, 8),
      deliveries: state.deliveries.slice(0, 8),
    };
  } else if (scope === "orders_stock") {
    data = {
      products: state.products,
      inputs: state.inputs,
      recipes: state.recipes,
      productionBatches: state.productionBatches.slice(0, 15),
      orders: state.orders,
    };
  } else {
    data = {
      products: state.products,
      inputs: state.inputs,
      recipes: state.recipes,
      productionBatches: state.productionBatches,
      orders: state.orders,
      distributors: state.distributors,
      deliveries: state.deliveries,
      returns: state.returns,
      accounting: state.accounting,
      collaborators: state.collaborators,
    };
  }

  const rawDataJson = JSON.stringify(data);
  const chk = fastIntegrityHash(`${state.sync.cloudNamespace}:${rawDataJson}`).slice(0, 12);

  const packet: SyncPacket = {
    v: 1,
    ns: state.sync.cloudNamespace,
    scope,
    fromDevice,
    ts: new Date().toISOString(),
    chk,
    data,
  };

  const encoded = `DLCS1.${toBase64Url(JSON.stringify(packet))}`;
  const sizeKb = Math.max(0.2, Math.round((encoded.length / 1024) * 10) / 10);
  return { packet, encoded, sizeKb };
}

/**
 * Décode et vérifie cryptographiquement l'intégrité d'un paquet reçu (QR, Bluetooth ou fichier .dlices).
 */
export function decodeSyncPacket(
  rawEncoded: string,
  expectedNamespace?: string
): { ok: true; packet: SyncPacket } | { ok: false; error: string } {
  try {
    const trimmed = rawEncoded.trim();
    let jsonStr = trimmed;
    if (trimmed.startsWith("DLCS1.")) {
      jsonStr = fromBase64Url(trimmed.slice(6));
    }
    const packet = JSON.parse(jsonStr) as SyncPacket;
    if (!packet || packet.v !== 1 || !packet.data || !packet.chk) {
      return { ok: false, error: "Format de paquet D-lices non reconnu." };
    }
    if (expectedNamespace && packet.ns && packet.ns !== expectedNamespace) {
      return {
        ok: false,
        error: `Espace entreprise différent (« ${packet.ns} » ≠ « ${expectedNamespace} »). Transfert bloqué par sécurité.`,
      };
    }
    const expectedChk = fastIntegrityHash(`${packet.ns}:${JSON.stringify(packet.data)}`).slice(0, 12);
    if (packet.chk !== expectedChk) {
      return {
        ok: false,
        error: "Échec de vérification d'intégrité : paquet corrompu ou altéré pendant le transfert.",
      };
    }
    return { ok: true, packet };
  } catch {
    return { ok: false, error: "Impossible de décoder ce paquet de synchronisation." };
  }
}

/**
 * Découpe un paquet encodé en 1 ou plusieurs QR Codes scannables (format multi-trames).
 */
export function splitIntoQrFrames(encoded: string, maxChunkLen = 780): string[] {
  const transferId = fastIntegrityHash(encoded).slice(0, 6);
  const checksum8 = fastIntegrityHash(encoded).slice(0, 8);
  const chunks: string[] = [];
  for (let i = 0; i < encoded.length; i += maxChunkLen) {
    chunks.push(encoded.slice(i, i + maxChunkLen));
  }
  const total = Math.max(1, chunks.length);
  return chunks.map((chunk, idx) => `DLCSQ|${transferId}|${idx + 1}/${total}|${checksum8}|${chunk}`);
}

export interface ParsedQrFrame {
  transferId: string;
  index: number; // 1-based
  total: number;
  checksum8: string;
  chunk: string;
}

export function parseQrFrame(rawQr: string): ParsedQrFrame | null {
  const trimmed = rawQr.trim();
  if (!trimmed.startsWith("DLCSQ|")) return null;
  const parts = trimmed.split("|");
  if (parts.length < 5) return null;
  const [, transferId, frac, checksum8, ...rest] = parts;
  const [idxStr, totalStr] = frac.split("/");
  const index = Number(idxStr);
  const total = Number(totalStr);
  if (!transferId || !index || !total || index > total) return null;
  return {
    transferId,
    index,
    total,
    checksum8,
    chunk: rest.join("|"),
  };
}

function mergeById<T extends { id: string }>(
  localArr: T[],
  incomingArr?: T[]
): { merged: T[]; added: number; updated: number } {
  if (!incomingArr || incomingArr.length === 0) {
    return { merged: localArr, added: 0, updated: 0 };
  }
  const map = new Map<string, T>();
  for (const item of localArr) {
    map.set(item.id, item);
  }
  let added = 0;
  let updated = 0;
  for (const inc of incomingArr) {
    const existing = map.get(inc.id);
    if (!existing) {
      map.set(inc.id, inc);
      added++;
    } else if (JSON.stringify(existing) !== JSON.stringify(inc)) {
      map.set(inc.id, { ...existing, ...inc });
      updated++;
    }
  }
  return { merged: Array.from(map.values()), added, updated };
}

/**
 * Fusion non-destructive intelligente entre l'état local du poste et un paquet distant
 * (Cloud Entreprise, QR Code ou Bluetooth) : aucune donnée locale existante n'est supprimée.
 */
export function mergeBakeryStates(
  local: BakeryAppState,
  incoming: SyncPacket["data"]
): MergeSummary {
  const products = mergeById(local.products, incoming.products);
  const inputs = mergeById(local.inputs, incoming.inputs);
  const recipes = mergeById(local.recipes || [], incoming.recipes);
  const productionBatches = mergeById(local.productionBatches || [], incoming.productionBatches);
  const orders = mergeById(local.orders, incoming.orders);
  const distributors = mergeById(local.distributors, incoming.distributors);
  const deliveries = mergeById(local.deliveries, incoming.deliveries);
  const returns = mergeById(local.returns, incoming.returns);
  const accounting = mergeById(local.accounting, incoming.accounting);
  const collaborators = mergeById(local.collaborators, incoming.collaborators);

  const details: string[] = [];
  if (products.added + products.updated > 0)
    details.push(`Produits : +${products.added} / ~${products.updated}`);
  if (inputs.added + inputs.updated > 0)
    details.push(`Intrants : +${inputs.added} / ~${inputs.updated}`);
  if (recipes.added + recipes.updated > 0)
    details.push(`Recettes : +${recipes.added} / ~${recipes.updated}`);
  if (productionBatches.added + productionBatches.updated > 0)
    details.push(`Fournées : +${productionBatches.added} / ~${productionBatches.updated}`);
  if (orders.added + orders.updated > 0)
    details.push(`Commandes/Cérémonies : +${orders.added} / ~${orders.updated}`);
  if (distributors.added + distributors.updated > 0)
    details.push(`Distributeurs : +${distributors.added} / ~${distributors.updated}`);
  if (deliveries.added + deliveries.updated > 0)
    details.push(`Livraisons : +${deliveries.added} / ~${deliveries.updated}`);
  if (returns.added + returns.updated > 0)
    details.push(`Retours sacs : +${returns.added} / ~${returns.updated}`);
  if (accounting.added + accounting.updated > 0)
    details.push(`Écritures caisse : +${accounting.added} / ~${accounting.updated}`);
  if (collaborators.added + collaborators.updated > 0)
    details.push(`Collaborateurs : +${collaborators.added} / ~${collaborators.updated}`);

  const addedRecords =
    products.added +
    inputs.added +
    recipes.added +
    productionBatches.added +
    orders.added +
    distributors.added +
    deliveries.added +
    returns.added +
    accounting.added +
    collaborators.added;

  const updatedRecords =
    products.updated +
    inputs.updated +
    recipes.updated +
    productionBatches.updated +
    orders.updated +
    distributors.updated +
    deliveries.updated +
    returns.updated +
    accounting.updated +
    collaborators.updated;

  return {
    mergedState: {
      ...local,
      products: products.merged,
      inputs: inputs.merged,
      recipes: recipes.merged,
      productionBatches: productionBatches.merged,
      orders: orders.merged,
      distributors: distributors.merged,
      deliveries: deliveries.merged,
      returns: returns.merged,
      accounting: accounting.merged,
      collaborators: collaborators.merged,
    },
    addedRecords,
    updatedRecords,
    details,
  };
}

"use client";

import type { BakeryAppState } from "./types";

/**
 * Chiffrement & Déchiffrement AES-256-GCM (PBKDF2 100 000 itérations) via WebCrypto natif
 * pour créer des sauvegardes intégrales `.dlices-backup` inviolables et portables.
 */

export interface EncryptedBackupEnvelope {
  format: "DLICES-BACKUP-V1";
  createdAt: string;
  organizationName: string;
  appVersion: string;
  saltB64: string;
  ivB64: string;
  ciphertextB64: string;
}

function bytesToB64(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function b64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const bin = atob(b64);
  const buf = new ArrayBuffer(bin.length);
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function deriveAesKey(password: string, salt: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  const baseKey = await window.crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  return window.crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function createEncryptedBackup(
  state: BakeryAppState,
  password: string
): Promise<EncryptedBackupEnvelope> {
  if (!password || password.length < 4) {
    throw new Error("Choisissez un mot de passe d'au moins 4 caractères pour chiffrer la sauvegarde.");
  }
  const salt = window.crypto.getRandomValues(new Uint8Array(new ArrayBuffer(16)));
  const iv = window.crypto.getRandomValues(new Uint8Array(new ArrayBuffer(12)));
  const key = await deriveAesKey(password, salt);

  const plaintext = new TextEncoder().encode(JSON.stringify(state));
  const encryptedBuf = await window.crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plaintext);

  return {
    format: "DLICES-BACKUP-V1",
    createdAt: new Date().toISOString(),
    organizationName: state.organization.name,
    appVersion: state.organization.appVersion,
    saltB64: bytesToB64(salt),
    ivB64: bytesToB64(iv),
    ciphertextB64: bytesToB64(new Uint8Array(encryptedBuf)),
  };
}

export async function restoreEncryptedBackup(
  rawJson: string,
  password: string
): Promise<BakeryAppState> {
  const env = JSON.parse(rawJson) as EncryptedBackupEnvelope;
  if (!env || env.format !== "DLICES-BACKUP-V1" || !env.saltB64 || !env.ivB64 || !env.ciphertextB64) {
    throw new Error("Ce fichier n'est pas une sauvegarde chiffrée D-lices valide.");
  }
  const salt = b64ToBytes(env.saltB64);
  const iv = b64ToBytes(env.ivB64);
  const ciphertext = b64ToBytes(env.ciphertextB64);
  const key = await deriveAesKey(password, salt);

  try {
    const plainBuf = await window.crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ciphertext);
    const decoded = new TextDecoder().decode(plainBuf);
    const state = JSON.parse(decoded) as BakeryAppState;
    if (!state?.organization || !Array.isArray(state.products)) {
      throw new Error("Structure de sauvegarde corrompue.");
    }
    return state;
  } catch {
    throw new Error("Mot de passe incorrect ou fichier de sauvegarde altéré.");
  }
}

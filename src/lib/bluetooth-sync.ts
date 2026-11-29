"use client";

/**
 * Protocole de transfert local Bluetooth (Web Bluetooth GATT) + Relais OS (Android/iOS/Windows/macOS)
 * pour l'échange sécurisé de données entre Téléphone ↔ Tablette ↔ Ordinateur sans Internet.
 */

export const DLICES_BT_SERVICE_UUID = "0000fd01-0000-1000-8000-00805f9b34fb";
export const DLICES_BT_TX_CHAR_UUID = "0000fd02-0000-1000-8000-00805f9b34fb";
export const DLICES_BT_RX_CHAR_UUID = "0000fd03-0000-1000-8000-00805f9b34fb";

export interface BluetoothCapabilities {
  webBluetoothSupported: boolean;
  nativeShareSupported: boolean;
  platformHint: string;
}

interface NavigatorWithBluetooth extends Navigator {
  bluetooth?: {
    requestDevice: (options: {
      acceptAllDevices?: boolean;
      optionalServices?: string[];
    }) => Promise<{
      id: string;
      name?: string;
      gatt?: {
        connect: () => Promise<{
          getPrimaryService: (uuid: string) => Promise<{
            getCharacteristic: (uuid: string) => Promise<{
              writeValue: (value: BufferSource) => Promise<void>;
            }>;
          }>;
          disconnect: () => void;
        }>;
      };
    }>;
  };
}

export function detectBluetoothCapabilities(): BluetoothCapabilities {
  if (typeof window === "undefined") {
    return {
      webBluetoothSupported: false,
      nativeShareSupported: false,
      platformHint: "Serveur",
    };
  }
  const nav = navigator as NavigatorWithBluetooth;
  const webBluetoothSupported = Boolean(nav.bluetooth && typeof nav.bluetooth.requestDevice === "function");
  const nativeShareSupported = typeof navigator.share === "function";
  const ua = navigator.userAgent || "";
  const isIos = /iPhone|iPad|iPod/i.test(ua);

  const platformHint = webBluetoothSupported
    ? "Web Bluetooth GATT natif détecté (Android / Windows / macOS / Linux Chrome & Edge)"
    : isIos
      ? "iOS détecté : utilisez le partage Bluetooth/AirDrop natif (.dlices) ou le QR Code instantané"
      : "Navigateur sans Web Bluetooth : utilisez le partage fichier Bluetooth OS (.dlices) ou le QR Code";

  return { webBluetoothSupported, nativeShareSupported, platformHint };
}

/**
 * Envoie un paquet signé en trames BLE MTU (200 octets) vers un poste pair Bluetooth.
 */
export async function sendPacketViaWebBluetooth(
  encodedPacket: string,
  onProgress: (pct: number, status: string) => void
): Promise<{ ok: boolean; deviceName?: string; error?: string }> {
  const nav = navigator as NavigatorWithBluetooth;
  if (!nav.bluetooth) {
    return {
      ok: false,
      error:
        "Web Bluetooth n'est pas disponible sur ce navigateur. Utilisez le bouton « Partage Bluetooth / Fichier .dlices » ou le QR Code.",
    };
  }

  try {
    onProgress(5, "Recherche des appareils Bluetooth à proximité (téléphone, tablette, PC)...");
    const device = await nav.bluetooth.requestDevice({
      acceptAllDevices: true,
      optionalServices: [DLICES_BT_SERVICE_UUID],
    });

    const deviceName = device.name || `Poste Bluetooth (${device.id.slice(0, 6)})`;
    onProgress(20, `Connexion GATT sécurisée vers ${deviceName}...`);

    if (!device.gatt) {
      return { ok: false, deviceName, error: "L'appareil sélectionné ne supporte pas GATT." };
    }

    const server = await device.gatt.connect();
    onProgress(40, `Recherche du canal D-lices Sync sur ${deviceName}...`);

    const service = await server.getPrimaryService(DLICES_BT_SERVICE_UUID);
    const txChar = await service.getCharacteristic(DLICES_BT_TX_CHAR_UUID);

    const bytes = new TextEncoder().encode(encodedPacket + "\n");
    const mtu = 200;
    const totalChunks = Math.ceil(bytes.length / mtu);

    for (let i = 0; i < totalChunks; i++) {
      const slice = bytes.slice(i * mtu, (i + 1) * mtu);
      await txChar.writeValue(slice);
      const pct = 45 + Math.round(((i + 1) / totalChunks) * 55);
      onProgress(pct, `Transfert trame BLE ${i + 1}/${totalChunks} vers ${deviceName}...`);
    }

    server.disconnect();
    onProgress(100, `Transfert Bluetooth terminé vers ${deviceName}.`);
    return { ok: true, deviceName };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Transfert Bluetooth interrompu.";
    if (msg.toLowerCase().includes("cancel")) {
      return { ok: false, error: "Sélection d'appareil Bluetooth annulée." };
    }
    return {
      ok: false,
      error: `Connexion BLE non finalisée (${msg}). Astuce : si l'appareil récepteur n'expose pas le service GATT BLE, utilisez « Partage Bluetooth OS (.dlices) » ou le QR Code.`,
    };
  }
}

/**
 * Exporte ou partage le paquet chiffré/signé `.dlices` via le menu Bluetooth / AirDrop natif de l'OS.
 */
export async function shareEncryptedBluetoothFile(
  encodedPacket: string,
  namespace: string
): Promise<{ ok: boolean; method: "native_share" | "download" }> {
  const filename = `dlices-sync-${namespace}-${new Date().toISOString().slice(0, 10)}.dlices`;
  const file = new File([encodedPacket], filename, { type: "application/octet-stream" });

  if (
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function" &&
    typeof navigator.canShare === "function" &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        title: "Synchronisation D-lices",
        text: "Paquet de synchronisation locale signé D-lices (Bluetooth / AirDrop / Proximité)",
        files: [file],
      });
      return { ok: true, method: "native_share" };
    } catch {
      // Repli vers téléchargement direct si l'utilisateur ferme la feuille de partage
    }
  }

  const blob = new Blob([encodedPacket], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
  return { ok: true, method: "download" };
}

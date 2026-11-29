"use client";

/**
 * Empreinte déterministe du poste (Téléphone / Tablette / Ordinateur)
 * pour le contrôle multi-postes anti-clonage et l'identification des pairs Bluetooth / QR.
 */
export async function getDeviceFingerprint(): Promise<{
  fingerprint: string;
  deviceType: "mobile" | "tablet" | "desktop";
  deviceLabel: string;
}> {
  if (typeof window === "undefined") {
    return { fingerprint: "SSR-NODE-0000", deviceType: "desktop", deviceLabel: "Poste Serveur" };
  }

  let installSalt = window.localStorage.getItem("dlices_device_salt");
  if (!installSalt) {
    installSalt =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    window.localStorage.setItem("dlices_device_salt", installSalt);
  }

  const ua = navigator.userAgent || "unknown";
  const isMobile = /Android|iPhone|iPod|Mobile/i.test(ua);
  const isTablet =
    /iPad|Tablet/i.test(ua) || (!isMobile && window.innerWidth <= 1024 && "ontouchstart" in window);
  const deviceType: "mobile" | "tablet" | "desktop" = isMobile
    ? "mobile"
    : isTablet
      ? "tablet"
      : "desktop";

  const rawSignals = [
    navigator.platform || "web",
    navigator.language || "fr",
    `${window.screen.width}x${window.screen.height}x${window.screen.colorDepth}`,
    Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
    String(navigator.hardwareConcurrency || 2),
    installSalt,
  ].join("|");

  let hashHex = "";
  if (window.crypto?.subtle) {
    const encoded = new TextEncoder().encode(rawSignals);
    const buf = await window.crypto.subtle.digest("SHA-256", encoded);
    hashHex = Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase();
  } else {
    let h = 2166136261;
    for (let i = 0; i < rawSignals.length; i++) {
      h ^= rawSignals.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    hashHex = (h >>> 0).toString(16).toUpperCase().padStart(16, "0");
  }

  const shortFp = `FP-${hashHex.slice(0, 4)}-${hashHex.slice(4, 8)}-${hashHex.slice(8, 12)}`;
  const osName = /Android/i.test(ua)
    ? "Android"
    : /iPhone|iPad/i.test(ua)
      ? "iOS"
      : /Windows/i.test(ua)
        ? "Windows"
        : /Mac/i.test(ua)
          ? "macOS"
          : "Linux";

  const deviceLabel =
    deviceType === "mobile"
      ? `Téléphone ${osName}`
      : deviceType === "tablet"
        ? `Tablette ${osName}`
        : `Ordinateur ${osName}`;

  return { fingerprint: shortFp, deviceType, deviceLabel };
}

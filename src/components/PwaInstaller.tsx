"use client";

import { useEffect, useState } from "react";
import { Download, Smartphone, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export default function PwaInstaller() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (isStandalone) {
      setInstalled(true);
      return;
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", () => {
      setInstalled(true);
      setDeferredPrompt(null);
    });

    if (/iPad|iPhone|iPod/.test(navigator.userAgent)) {
      setShowIosGuide(true);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
    };
  }, []);

  if (installed || dismissed || (!deferredPrompt && !showIosGuide)) {
    return null;
  }

  const triggerInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") setInstalled(true);
    setDeferredPrompt(null);
  };

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C07324]/30 bg-[#FDF3E4] px-4 py-3 text-sm text-[#241813]">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#221611] text-[#F2C382]">
          <Smartphone className="h-4 w-4" />
        </div>
        <div>
          <p className="font-semibold">Installer D-lices sur cet appareil (PWA Autonome)</p>
          <p className="text-xs text-[#6C594E]">
            {deferredPrompt
              ? "Installation ultra-légère, fonctionnement 100% hors-ligne avec synchro QR, Bluetooth et Cloud Entreprise."
              : "Sur iPhone/iPad : touchez Partager puis « Sur l'écran d'accueil »."}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        {deferredPrompt && (
          <button
            type="button"
            onClick={triggerInstall}
            className="btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs"
          >
            <Download className="h-3.5 w-3.5" />
            Installer l&apos;app
          </button>
        )}
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Fermer"
          className="rounded-lg p-1.5 text-[#6C594E] hover:bg-black/5"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

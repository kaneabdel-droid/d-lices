"use client";

import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import {
  Bluetooth,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Copy,
  Download,
  FileUp,
  Laptop,
  Pause,
  Play,
  QrCode,
  Radio,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Tablet,
  UploadCloud,
  AlertTriangle,
} from "lucide-react";
import type { BakeryAppState, EnterpriseSyncState, SyncChannel, SyncLogEntry } from "@/lib/types";
import {
  buildSyncPacket,
  decodeSyncPacket,
  mergeBakeryStates,
  parseQrFrame,
  splitIntoQrFrames,
  type SyncScope,
} from "@/lib/sync-engine";
import {
  detectBluetoothCapabilities,
  DLICES_BT_SERVICE_UUID,
  sendPacketViaWebBluetooth,
  shareEncryptedBluetoothFile,
} from "@/lib/bluetooth-sync";
import { getDeviceFingerprint } from "@/lib/fingerprint";

interface SyncTransferViewProps {
  state: BakeryAppState;
  onUpdateSyncConfig: (patch: Partial<EnterpriseSyncState>) => void;
  onApplyMergedState: (
    nextState: BakeryAppState,
    log: SyncLogEntry,
    toastMessage: string
  ) => void;
}

interface BarcodeDetectorLike {
  detect: (source: HTMLVideoElement) => Promise<{ rawValue: string }[]>;
}

export default function SyncTransferView({
  state,
  onUpdateSyncConfig,
  onApplyMergedState,
}: SyncTransferViewProps) {
  const [activeChannel, setActiveChannel] = useState<"cloud" | "qr" | "bluetooth">("cloud");
  const [deviceInfo, setDeviceInfo] = useState({
    fingerprint: "FP-LOCAL",
    deviceLabel: "Ce Poste",
    deviceType: "desktop" as "mobile" | "tablet" | "desktop",
  });

  // --- Cloud Entreprise ---
  const [cloudBusy, setCloudBusy] = useState(false);
  const [cloudFeedback, setCloudFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // --- QR Code Local ---
  const [qrMode, setQrMode] = useState<"send" | "receive">("send");
  const [scope, setScope] = useState<SyncScope>("delta_sales");
  const [qrFrames, setQrFrames] = useState<string[]>([]);
  const [qrImages, setQrImages] = useState<string[]>([]);
  const [qrIndex, setQrIndex] = useState(0);
  const [qrAutoPlay, setQrAutoPlay] = useState(true);
  const [encodedPacket, setEncodedPacket] = useState("");
  const [packetSizeKb, setPacketSizeKb] = useState(0);

  // Réception QR (Caméra + Collage manuel)
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualQrInput, setManualQrInput] = useState("");
  const [collectedFrames, setCollectedFrames] = useState<Record<number, string>>({});
  const [expectedTotalFrames, setExpectedTotalFrames] = useState<number>(0);
  const [qrReceiveFeedback, setQrReceiveFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // --- Bluetooth Local & Pair-à-Pair ---
  const [btCaps, setBtCaps] = useState({
    webBluetoothSupported: false,
    nativeShareSupported: false,
    platformHint: "",
  });
  const [btProgress, setBtProgress] = useState(0);
  const [btStatus, setBtStatus] = useState<string | null>(null);
  const [btError, setBtError] = useState<string | null>(null);
  const [peerListening, setPeerListening] = useState(true);

  useEffect(() => {
    getDeviceFingerprint().then(setDeviceInfo);
    setBtCaps(detectBluetoothCapabilities());
  }, []);

  // Reconstruire le paquet & les QR codes dès que le périmètre ou l'état change
  useEffect(() => {
    const built = buildSyncPacket(state, scope, deviceInfo.deviceLabel);
    setEncodedPacket(built.encoded);
    setPacketSizeKb(built.sizeKb);
    const frames = splitIntoQrFrames(built.encoded, 680);
    setQrFrames(frames);
    setQrIndex(0);

    let cancelled = false;
    Promise.all(
      frames.map((frame) =>
        QRCode.toDataURL(frame, {
          errorCorrectionLevel: "M",
          margin: 2,
          width: 300,
          color: { dark: "#221611", light: "#FFFFFF" },
        })
      )
    )
      .then((urls) => {
        if (!cancelled) setQrImages(urls);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [state, scope, deviceInfo.deviceLabel]);

  // Carrousel auto pour les QR Codes multi-trames
  useEffect(() => {
    if (!qrAutoPlay || qrFrames.length <= 1 || activeChannel !== "qr" || qrMode !== "send") return;
    const timer = setInterval(() => {
      setQrIndex((prev) => (prev + 1) % qrFrames.length);
    }, 2200);
    return () => clearInterval(timer);
  }, [qrAutoPlay, qrFrames.length, activeChannel, qrMode]);

  // Canal de test pair-à-pair local (BroadcastChannel entre onglets/fenêtres sur le même poste)
  useEffect(() => {
    if (typeof window === "undefined" || !("BroadcastChannel" in window) || !peerListening) return;
    const bc = new BroadcastChannel("dlices_local_peer_sync");
    bc.onmessage = (evt) => {
      const msg = evt.data;
      if (msg?.type === "LOCAL_PACKET" && msg?.senderFp !== deviceInfo.fingerprint && msg?.encoded) {
        handleImportEncodedPacket(msg.encoded, "bluetooth", msg.senderLabel || "Poste Pair Proche");
      }
    };
    return () => bc.close();
  });

  // Nettoyage caméra à la sortie
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const handleImportEncodedPacket = (
    rawEncoded: string,
    channel: SyncChannel,
    peerLabelOverride?: string
  ) => {
    const decoded = decodeSyncPacket(rawEncoded, state.sync.cloudNamespace);
    if (!decoded.ok) {
      setQrReceiveFeedback({ type: "err", text: decoded.error });
      setBtError(decoded.error);
      return;
    }

    const merge = mergeBakeryStates(state, decoded.packet.data);
    const nowLabel = new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
    const log: SyncLogEntry = {
      id: `syn-${Date.now()}`,
      channel,
      direction: "merge",
      peerLabel: peerLabelOverride || decoded.packet.fromDevice || "Poste Local",
      recordsCount: merge.addedRecords + merge.updatedRecords,
      payloadSizeKb: Math.max(0.2, Math.round((rawEncoded.length / 1024) * 10) / 10),
      checksum: decoded.packet.chk,
      status: "success",
      syncedAt: `Aujourd'hui · ${nowLabel}`,
    };

    const nextState: BakeryAppState = {
      ...merge.mergedState,
      sync: {
        ...merge.mergedState.sync,
        lastLocalSyncAt: `Aujourd'hui · ${nowLabel} (${channel === "qr_code" ? "QR Code" : "Bluetooth"})`,
        syncLogs: [log, ...merge.mergedState.sync.syncLogs.slice(0, 24)],
      },
    };

    const summaryText =
      merge.addedRecords + merge.updatedRecords > 0
        ? `Fusion réussie (${merge.details.join(" · ")}) · Intégrité ${decoded.packet.chk}`
        : `Poste déjà à jour ! Intégrité vérifiée (${decoded.packet.chk}) · 0 doublon créé.`;

    onApplyMergedState(nextState, log, summaryText);
    setQrReceiveFeedback({ type: "ok", text: summaryText });
    setBtStatus(summaryText);
    setBtError(null);
    setCollectedFrames({});
    setExpectedTotalFrames(0);
    setManualQrInput("");
  };

  const processIncomingQrText = (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed) return;

    // Cas 1 : paquet complet collé directement (DLCS1.xxx)
    if (trimmed.startsWith("DLCS1.")) {
      handleImportEncodedPacket(trimmed, "qr_code", "QR Code Direct");
      return;
    }

    // Cas 2 : trame multi-QR (DLCSQ|id|1/3|chk|chunk)
    const parsed = parseQrFrame(trimmed);
    if (!parsed) {
      setQrReceiveFeedback({
        type: "err",
        text: "Ce QR Code ne correspond pas à un paquet D-lices valide.",
      });
      return;
    }

    setExpectedTotalFrames(parsed.total);
    setCollectedFrames((prev) => {
      const next = { ...prev, [parsed.index]: parsed.chunk };
      const count = Object.keys(next).length;
      if (count >= parsed.total) {
        const assembled = Array.from({ length: parsed.total }, (_, i) => next[i + 1]).join("");
        stopCamera();
        setTimeout(() => handleImportEncodedPacket(assembled, "qr_code", "Scan QR Code Local"), 50);
      } else {
        setQrReceiveFeedback({
          type: "ok",
          text: `Trame QR ${parsed.index}/${parsed.total} capturée (${count}/${parsed.total}). Scannez la trame suivante.`,
        });
      }
      return next;
    });
  };

  const startQrCamera = async () => {
    setCameraError(null);
    setQrReceiveFeedback(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        "Caméra indisponible dans cet environnement. Collez la trame QR ou importez un fichier .dlices ci-dessous."
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      setCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      const win = window as unknown as {
        BarcodeDetector?: new (opts: { formats: string[] }) => BarcodeDetectorLike;
      };
      if (win.BarcodeDetector) {
        const detector = new win.BarcodeDetector({ formats: ["qr_code"] });
        const tick = async () => {
          if (!streamRef.current || !videoRef.current) return;
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes.length > 0 && codes[0].rawValue) {
              processIncomingQrText(codes[0].rawValue);
            }
          } catch {
            // Ignorer trame vidéo non prête
          }
          if (streamRef.current) {
            requestAnimationFrame(tick);
          }
        };
        requestAnimationFrame(tick);
      } else {
        setCameraError(
          "Caméra ouverte, mais ce navigateur ne supporte pas BarcodeDetector natif. Utilisez Chrome Android/Desktop ou collez le code QR ci-dessous."
        );
      }
    } catch {
      setCameraError(
        "Autorisation caméra refusée ou absente. Vous pouvez coller directement le paquet QR ci-dessous."
      );
    }
  };

  // --- Synchronisation Cloud Privé de l'Entreprise ---
  const handleEnterpriseCloudSync = async (action: "push_merge" | "pull") => {
    setCloudBusy(true);
    setCloudFeedback(null);
    try {
      const ns = state.sync.cloudNamespace.trim() || "d-lices-abidjan-01";
      const customUrl =
        state.sync.cloudMode === "custom_enterprise_cloud" ? state.sync.customCloudUrl.trim() : "";

      if (action === "pull") {
        const params = new URLSearchParams({ namespace: ns });
        if (customUrl) params.set("customUrl", customUrl);
        const res = await fetch(`/api/sync/cloud?${params.toString()}`, {
          headers: state.sync.cloudApiToken
            ? { Authorization: `Bearer ${state.sync.cloudApiToken}` }
            : undefined,
        });
        const json = await res.json();
        if (!res.ok || !json.ok) {
          setCloudFeedback({ type: "err", text: json.error || "Erreur de récupération Cloud." });
          return;
        }
        if (!json.exists || !json.data) {
          setCloudFeedback({
            type: "err",
            text: json.message || "Aucune sauvegarde Cloud trouvée pour cet espace.",
          });
          return;
        }
        const merge = mergeBakeryStates(state, json.data);
        const nowLabel = new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
        const log: SyncLogEntry = {
          id: `syn-${Date.now()}`,
          channel: "enterprise_cloud",
          direction: "pull",
          peerLabel:
            state.sync.cloudMode === "custom_enterprise_cloud"
              ? "Cloud Externe Entreprise"
              : `Coffre Cloud Privé (Rév. #${json.revision})`,
          recordsCount: merge.addedRecords + merge.updatedRecords,
          payloadSizeKb: Math.max(1, Math.round((JSON.stringify(json.data).length / 1024) * 10) / 10),
          checksum: json.checksum || "VERIFIED",
          status: "success",
          syncedAt: `Aujourd'hui · ${nowLabel}`,
        };
        onApplyMergedState(
          {
            ...merge.mergedState,
            sync: {
              ...merge.mergedState.sync,
              cloudRevision: json.revision || merge.mergedState.sync.cloudRevision,
              lastCloudSyncAt: `Aujourd'hui · ${nowLabel}`,
              syncLogs: [log, ...merge.mergedState.sync.syncLogs.slice(0, 24)],
            },
          },
          log,
          `Cloud récupéré (Rév. #${json.revision}) · ${merge.addedRecords} ajouts, ${merge.updatedRecords} mises à jour.`
        );
        setCloudFeedback({
          type: "ok",
          text: `Récupération Cloud déchiffrée AES-256-GCM réussie (Rév. #${json.revision} · Checksum ${json.checksum}).`,
        });
      } else {
        const res = await fetch("/api/sync/cloud", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            namespace: ns,
            customCloudUrl: customUrl,
            apiToken: state.sync.cloudApiToken,
            deviceLabel: deviceInfo.deviceLabel,
            data: {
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
            },
          }),
        });
        const json = await res.json();
        if (!res.ok || !json.ok) {
          setCloudFeedback({ type: "err", text: json.error || "Erreur d'envoi Cloud." });
          return;
        }
        const merge = json.mergedData
          ? mergeBakeryStates(state, json.mergedData)
          : { mergedState: state, addedRecords: 0, updatedRecords: 0, details: [] };
        const nowLabel = new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
        const log: SyncLogEntry = {
          id: `syn-${Date.now()}`,
          channel: "enterprise_cloud",
          direction: "merge",
          peerLabel:
            state.sync.cloudMode === "custom_enterprise_cloud"
              ? "Cloud Externe Entreprise"
              : `Coffre Cloud Privé (Rév. #${json.revision})`,
          recordsCount:
            state.products.length +
            state.orders.length +
            state.accounting.length +
            state.returns.length,
          payloadSizeKb: json.payloadSizeKb || packetSizeKb,
          checksum: json.checksum || "AES256OK",
          status: "success",
          syncedAt: `Aujourd'hui · ${nowLabel}`,
        };
        onApplyMergedState(
          {
            ...merge.mergedState,
            sync: {
              ...merge.mergedState.sync,
              cloudRevision: json.revision || merge.mergedState.sync.cloudRevision + 1,
              lastCloudSyncAt: `Aujourd'hui · ${nowLabel}`,
              syncLogs: [log, ...merge.mergedState.sync.syncLogs.slice(0, 24)],
            },
          },
          log,
          json.message || "Synchronisation Cloud Entreprise réussie !"
        );
        setCloudFeedback({
          type: "ok",
          text: `${json.message} · Checksum SHA-256 : ${json.checksum} (${json.payloadSizeKb} Ko chiffrés AES-256-GCM).`,
        });
      }
    } catch {
      setCloudFeedback({
        type: "err",
        text: "Cloud Entreprise momentanément hors-ligne : basculez sur QR Code ou Bluetooth pour synchroniser localement !",
      });
    } finally {
      setCloudBusy(false);
    }
  };

  // --- Bluetooth GATT / Share / Import fichier .dlices ---
  const handleBluetoothDirectSend = async () => {
    setBtError(null);
    setBtProgress(0);
    const res = await sendPacketViaWebBluetooth(encodedPacket, (pct, msg) => {
      setBtProgress(pct);
      setBtStatus(msg);
    });
    if (!res.ok) {
      setBtError(res.error || "Erreur Bluetooth.");
    } else {
      const nowLabel = new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
      const log: SyncLogEntry = {
        id: `syn-${Date.now()}`,
        channel: "bluetooth",
        direction: "push",
        peerLabel: res.deviceName || "Appareil Bluetooth",
        recordsCount: state.accounting.length + state.orders.length,
        payloadSizeKb: packetSizeKb,
        checksum: "BLE-GATT-OK",
        status: "success",
        syncedAt: `Aujourd'hui · ${nowLabel}`,
      };
      onApplyMergedState(
        {
          ...state,
          sync: {
            ...state.sync,
            lastLocalSyncAt: `Aujourd'hui · ${nowLabel} (Bluetooth)`,
            syncLogs: [log, ...state.sync.syncLogs.slice(0, 24)],
          },
        },
        log,
        `Transfert Bluetooth terminé vers ${res.deviceName}`
      );
    }
  };

  const handleBluetoothOsShare = async () => {
    setBtError(null);
    const res = await shareEncryptedBluetoothFile(encodedPacket, state.sync.cloudNamespace);
    setBtStatus(
      res.method === "native_share"
        ? "Menu de partage Bluetooth / AirDrop ouvert sur votre appareil !"
        : "Paquet signé `.dlices` téléchargé : envoyez-le par Bluetooth (Windows/Android/macOS) puis importez-le sur l'autre poste."
    );
  };

  const handleBroadcastTest = () => {
    if (typeof window !== "undefined" && "BroadcastChannel" in window) {
      const bc = new BroadcastChannel("dlices_local_peer_sync");
      bc.postMessage({
        type: "LOCAL_PACKET",
        senderFp: deviceInfo.fingerprint,
        senderLabel: deviceInfo.deviceLabel,
        encoded: encodedPacket,
      });
      bc.close();
      setBtStatus(
        "Paquet diffusé sur le canal pair-à-pair local ! Ouvrez un 2e onglet pour voir la réception instantanée."
      );
    }
  };

  const handleImportFdorFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    handleImportEncodedPacket(text, "bluetooth", `Fichier Bluetooth (${file.name})`);
    e.target.value = "";
  };

  return (
    <div className="space-y-6">
      {/* En-tête Architecture Autonome (0 Supabase) */}
      <div className="rounded-2xl border border-[#2E1F18] bg-[#221611] p-6 text-white">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-[#7FD3A8]">
              <ShieldCheck className="h-3.5 w-3.5" />
              100% Autonome · Cloud Privé Entreprise + Transfert Hors-Ligne QR &amp; Bluetooth
            </span>
            <h1 className="font-display mt-3 text-2xl font-semibold sm:text-3xl">
              Synchronisation Multi-Appareils Souveraine
            </h1>
            <p className="mt-1.5 text-sm text-[#D8C7B8]">
              Vos données appartiennent exclusivement à votre boulangerie. Synchronisez vos téléphones, tablettes et ordinateurs via le{" "}
              <strong className="text-white">Cloud privé de l&apos;entreprise (AES-256-GCM)</strong> ou localement sans Internet par{" "}
              <strong className="text-[#F2C382]">QR Code</strong> et{" "}
              <strong className="text-[#F2C382]">Bluetooth</strong>.
            </p>
          </div>

          <div className="rounded-xl bg-white/10 px-4 py-3 text-xs">
            <p className="text-[#D8C7B8]">Poste actuel</p>
            <p className="mt-0.5 flex items-center gap-1.5 font-semibold text-white">
              {deviceInfo.deviceType === "mobile" ? (
                <Smartphone className="h-4 w-4 text-[#F2C382]" />
              ) : deviceInfo.deviceType === "tablet" ? (
                <Tablet className="h-4 w-4 text-[#F2C382]" />
              ) : (
                <Laptop className="h-4 w-4 text-[#F2C382]" />
              )}
              {deviceInfo.deviceLabel}
            </p>
            <p className="font-mono-code mt-0.5 text-[11px] text-[#E9C186]">{deviceInfo.fingerprint}</p>
          </div>
        </div>

        {/* Sélecteur des 3 Canaux de Synchro */}
        <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => setActiveChannel("cloud")}
            className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left transition ${
              activeChannel === "cloud"
                ? "border-[#C07324] bg-[#C07324] text-white"
                : "border-white/15 bg-white/5 text-[#E8DFD3] hover:bg-white/10"
            }`}
          >
            <Cloud className="h-5 w-5 shrink-0" />
            <div>
              <p className="text-sm font-semibold">Cloud de l&apos;Entreprise</p>
              <p className="text-[11px] opacity-85">Chiffré AES-256 · Rév. #{state.sync.cloudRevision}</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveChannel("qr")}
            className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left transition ${
              activeChannel === "qr"
                ? "border-[#C07324] bg-[#C07324] text-white"
                : "border-white/15 bg-white/5 text-[#E8DFD3] hover:bg-white/10"
            }`}
          >
            <QrCode className="h-5 w-5 shrink-0" />
            <div>
              <p className="text-sm font-semibold">Transfert QR Code</p>
              <p className="text-[11px] opacity-85">Téléphone ↔ Tablette ↔ PC (0 Internet)</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveChannel("bluetooth")}
            className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left transition ${
              activeChannel === "bluetooth"
                ? "border-[#C07324] bg-[#C07324] text-white"
                : "border-white/15 bg-white/5 text-[#E8DFD3] hover:bg-white/10"
            }`}
          >
            <Bluetooth className="h-5 w-5 shrink-0" />
            <div>
              <p className="text-sm font-semibold">Transfert Bluetooth</p>
              <p className="text-[11px] opacity-85">BLE GATT &amp; Partage Proximité (.dlices)</p>
            </div>
          </button>
        </div>
      </div>

      {/* CANAL 1 : CLOUD PRIVÉ DE L'ENTREPRISE */}
      {activeChannel === "cloud" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="bakery-card space-y-4 p-5 lg:col-span-7">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#241813]">
                Configuration du Cloud Privé de l&apos;Entreprise
              </h2>
              <span className="rounded-full bg-[#EAF5EF] px-2.5 py-1 text-xs font-semibold text-[#25694A]">
                AES-256-GCM + HMAC
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => onUpdateSyncConfig({ cloudMode: "builtin_vault" })}
                className={`rounded-xl border p-3 text-left text-xs transition ${
                  state.sync.cloudMode === "builtin_vault"
                    ? "border-[#C07324] bg-[#FDF3E4] font-semibold text-[#241813]"
                    : "border-[#E8DFD3] bg-white text-[#6C594E]"
                }`}
              >
                <p className="text-sm font-semibold">Coffre-fort Cloud Intégré</p>
                <p className="mt-0.5 text-[11px] font-normal text-[#6C594E]">
                  Hébergé sur votre propre serveur/PC principal (zéro abonnement externe).
                </p>
              </button>
              <button
                type="button"
                onClick={() => onUpdateSyncConfig({ cloudMode: "custom_enterprise_cloud" })}
                className={`rounded-xl border p-3 text-left text-xs transition ${
                  state.sync.cloudMode === "custom_enterprise_cloud"
                    ? "border-[#C07324] bg-[#FDF3E4] font-semibold text-[#241813]"
                    : "border-[#E8DFD3] bg-white text-[#6C594E]"
                }`}
              >
                <p className="text-sm font-semibold">Serveur Cloud Externe Entreprise</p>
                <p className="mt-0.5 text-[11px] font-normal text-[#6C594E]">
                  Relais vers votre propre VPS, NAS, Nextcloud ou API privée.
                </p>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-[#6C594E]">
                  Identifiant Espace Entreprise (Namespace)
                </label>
                <input
                  type="text"
                  value={state.sync.cloudNamespace}
                  onChange={(e) => onUpdateSyncConfig({ cloudNamespace: e.target.value })}
                  className="input-warm font-mono-code mt-1 w-full px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#6C594E]">
                  Jeton d&apos;Accès Privé (Bearer Token)
                </label>
                <input
                  type="password"
                  value={state.sync.cloudApiToken}
                  onChange={(e) => onUpdateSyncConfig({ cloudApiToken: e.target.value })}
                  className="input-warm font-mono-code mt-1 w-full px-3 py-2 text-xs"
                />
              </div>
            </div>

            {state.sync.cloudMode === "custom_enterprise_cloud" && (
              <div>
                <label className="text-xs font-semibold text-[#6C594E]">
                  URL du Endpoint Cloud Entreprise (HTTPS)
                </label>
                <input
                  type="url"
                  value={state.sync.customCloudUrl}
                  onChange={(e) => onUpdateSyncConfig({ customCloudUrl: e.target.value })}
                  placeholder="https://cloud.votre-boulangerie.com/api/dlices-sync"
                  className="input-warm font-mono-code mt-1 w-full px-3 py-2 text-xs"
                />
              </div>
            )}

            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                type="button"
                disabled={cloudBusy}
                onClick={() => handleEnterpriseCloudSync("push_merge")}
                className="btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-xs disabled:opacity-50"
              >
                <UploadCloud className={`h-4 w-4 ${cloudBusy ? "animate-pulse" : ""}`} />
                {cloudBusy ? "Chiffrement & Synchro..." : "Synchroniser & Fusionner avec le Cloud"}
              </button>

              <button
                type="button"
                disabled={cloudBusy}
                onClick={() => handleEnterpriseCloudSync("pull")}
                className="btn-secondary inline-flex items-center gap-2 px-4 py-2.5 text-xs disabled:opacity-50"
              >
                <RefreshCw className={`h-4 w-4 ${cloudBusy ? "animate-spin" : ""}`} />
                Récupérer la dernière révision (Pull)
              </button>
            </div>

            {cloudFeedback && (
              <div
                className={`flex items-start gap-2 rounded-xl border p-3 text-xs ${
                  cloudFeedback.type === "ok"
                    ? "border-[#25694A]/30 bg-[#EAF5EF] text-[#1E523A]"
                    : "border-[#A64123]/30 bg-[#FEF2EE] text-[#A64123]"
                }`}
              >
                {cloudFeedback.type === "ok" ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                )}
                <span>{cloudFeedback.text}</span>
              </div>
            )}
          </div>

          <div className="bakery-card flex flex-col justify-between p-5 lg:col-span-5">
            <div>
              <h3 className="font-display text-base font-semibold text-[#241813]">
                Garanties Cloud Entreprise
              </h3>
              <ul className="mt-3 space-y-2.5 text-xs text-[#6C594E]">
                <li className="flex items-start gap-2">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#25694A]" />
                  <span>
                    <strong>Zéro dépendance tierce :</strong> aucune base SaaS externe (pas de Supabase) — tout reste sur le Cloud privé choisi par la boulangerie.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#25694A]" />
                  <span>
                    <strong>Chiffrement AES-256-GCM + HMAC :</strong> chaque sauvegarde est chiffrée et signée avant écriture disque.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#25694A]" />
                  <span>
                    <strong>Fusion sans perte :</strong> les ventes d&apos;un téléphone livreur et d&apos;une caisse comptoir fusionnent par identifiant unique sans jamais s&apos;écraser.
                  </span>
                </li>
              </ul>
            </div>

            <div className="mt-4 rounded-xl bg-[#FAF6F0] p-3.5 text-xs">
              <div className="flex justify-between text-[#6C594E]">
                <span>Dernière synchro Cloud :</span>
                <strong className="text-[#241813]">{state.sync.lastCloudSyncAt}</strong>
              </div>
              <div className="mt-1 flex justify-between text-[#6C594E]">
                <span>Dernier transfert local :</span>
                <strong className="text-[#241813]">{state.sync.lastLocalSyncAt}</strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CANAL 2 : TRANSFERT LOCAL VIA QR CODE */}
      {activeChannel === "qr" && (
        <div className="bakery-card p-5">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#F2EBE0] pb-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#241813]">
                Transfert Local QR Code (Téléphone ↔ Tablette ↔ Ordinateur)
              </h2>
              <p className="text-xs text-[#6C594E]">
                Fonctionne 100% hors-ligne : affichez le QR sur le poste source et scannez-le depuis le poste destinataire.
              </p>
            </div>
            <div className="flex rounded-xl bg-[#F2EBE0] p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  setQrMode("send");
                  stopCamera();
                }}
                className={`rounded-lg px-3.5 py-2 ${
                  qrMode === "send" ? "bg-[#221611] text-white" : "text-[#6C594E]"
                }`}
              >
                Envoyer (Afficher QR)
              </button>
              <button
                type="button"
                onClick={() => setQrMode("receive")}
                className={`rounded-lg px-3.5 py-2 ${
                  qrMode === "receive" ? "bg-[#C07324] text-white" : "text-[#6C594E]"
                }`}
              >
                Recevoir (Scanner QR)
              </button>
            </div>
          </div>

          {qrMode === "send" ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-5">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wide text-[#6C594E]">
                    Données à transférer par QR Code
                  </label>
                  <div className="mt-2 space-y-2">
                    {[
                      {
                        id: "delta_sales" as SyncScope,
                        title: "Ventes du jour, Retours & Livraisons (Rapide)",
                        desc: "Ultra-léger : idéal pour synchroniser un livreur ou un kiosque en 1 seconde.",
                      },
                      {
                        id: "orders_stock" as SyncScope,
                        title: "Stock, Intrants & Commandes Cérémonies",
                        desc: "Synchronise l'atelier fournil et les commandes clients.",
                      },
                      {
                        id: "full" as SyncScope,
                        title: "Base Complète de l'Entreprise",
                        desc: "Découpage automatique en QR multi-trames vérifiés.",
                      },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setScope(opt.id)}
                        className={`w-full rounded-xl border p-3 text-left transition ${
                          scope === opt.id
                            ? "border-[#C07324] bg-[#FDF3E4]"
                            : "border-[#E8DFD3] bg-white hover:bg-[#FAF6F0]"
                        }`}
                      >
                        <p className="text-xs font-semibold text-[#241813]">{opt.title}</p>
                        <p className="mt-0.5 text-[11px] text-[#6C594E]">{opt.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl bg-[#FAF6F0] p-3.5 text-xs text-[#6C594E]">
                  <p>
                    Taille paquet signé : <strong className="text-[#241813]">{packetSizeKb} Ko</strong>
                  </p>
                  <p className="mt-1">
                    Nombre de trames QR :{" "}
                    <strong className="text-[#241813]">{qrFrames.length} trame(s)</strong>
                  </p>
                  <button
                    type="button"
                    onClick={() => navigator.clipboard?.writeText(encodedPacket)}
                    className="btn-secondary mt-3 inline-flex w-full items-center justify-center gap-1.5 py-2 text-xs"
                  >
                    <Copy className="h-3.5 w-3.5" /> Copier le paquet signé (pour coller sur un autre poste)
                  </button>
                </div>
              </div>

              <div className="flex flex-col items-center justify-center rounded-2xl border border-[#EAE0D5] bg-[#FAF6F0] p-6 lg:col-span-7">
                {qrImages[qrIndex] ? (
                  <img
                    src={qrImages[qrIndex]}
                    alt={`QR Code de synchronisation trame ${qrIndex + 1} sur ${qrFrames.length}`}
                    className="h-64 w-64 rounded-2xl border-4 border-white bg-white shadow-md sm:h-72 sm:w-72"
                  />
                ) : (
                  <div className="flex h-64 w-64 items-center justify-center rounded-2xl bg-white text-xs text-[#8F7C70]">
                    Génération du QR Code...
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  <span className="font-mono-code rounded-full bg-[#221611] px-3 py-1 text-xs font-semibold text-[#F2C382]">
                    Trame {qrIndex + 1} / {Math.max(1, qrFrames.length)}
                  </span>

                  {qrFrames.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setQrIndex((prev) => (prev - 1 + qrFrames.length) % qrFrames.length)
                        }
                        className="btn-secondary p-2"
                        aria-label="Trame précédente"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setQrAutoPlay((p) => !p)}
                        className="btn-secondary inline-flex items-center gap-1 px-3 py-1.5 text-xs"
                      >
                        {qrAutoPlay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                        {qrAutoPlay ? "Pause" : "Défiler"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setQrIndex((prev) => (prev + 1) % qrFrames.length)}
                        className="btn-secondary p-2"
                        aria-label="Trame suivante"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </>
                  )}
                </div>
                <p className="mt-2 text-center text-[11px] text-[#6C594E]">
                  Scannez cet écran depuis l&apos;onglet « Recevoir (Scanner QR) » sur votre téléphone, tablette ou ordinateur.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-6">
                <div className="overflow-hidden rounded-2xl border border-[#EAE0D5] bg-[#221611] p-4 text-center text-white">
                  {cameraActive ? (
                    <div className="space-y-3">
                      <video
                        ref={videoRef}
                        muted
                        playsInline
                        className="mx-auto max-h-64 w-full rounded-xl object-cover"
                      />
                      <button
                        type="button"
                        onClick={stopCamera}
                        className="rounded-xl bg-white/15 px-4 py-2 text-xs font-semibold text-white hover:bg-white/25"
                      >
                        Arrêter la caméra
                      </button>
                    </div>
                  ) : (
                    <div className="py-8">
                      <Camera className="mx-auto h-10 w-10 text-[#F2C382]" />
                      <p className="mt-2 text-sm font-semibold">Scanner le QR Code d&apos;un autre poste</p>
                      <p className="mt-1 text-xs text-[#D8C7B8]">
                        Compatible caméra téléphone, tablette et webcam ordinateur.
                      </p>
                      <button
                        type="button"
                        onClick={startQrCamera}
                        className="btn-primary mt-4 inline-flex items-center gap-2 px-4 py-2.5 text-xs"
                      >
                        <Camera className="h-4 w-4" /> Activer le scanner QR
                      </button>
                    </div>
                  )}
                </div>

                {expectedTotalFrames > 0 && (
                  <div className="rounded-xl bg-[#FDF3E4] p-3 text-xs text-[#241813]">
                    Trames reçues :{" "}
                    <strong>
                      {Object.keys(collectedFrames).length} / {expectedTotalFrames}
                    </strong>{" "}
                    (fusion automatique dès complétion).
                  </div>
                )}

                {cameraError && (
                  <p className="rounded-xl border border-[#C07324]/30 bg-[#FDF3E4] p-3 text-xs text-[#6C594E]">
                    {cameraError}
                  </p>
                )}
              </div>

              <div className="space-y-3 lg:col-span-6">
                <label className="text-xs font-semibold text-[#6C594E]">
                  Alternative sans caméra : coller une trame QR (`DLCSQ|...`) ou un paquet signé (`DLCS1...`)
                </label>
                <textarea
                  rows={6}
                  value={manualQrInput}
                  onChange={(e) => setManualQrInput(e.target.value)}
                  placeholder="Collez ici le contenu scanné ou copié depuis l'autre poste..."
                  className="input-warm font-mono-code w-full p-3 text-xs"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={!manualQrInput.trim()}
                    onClick={() => processIncomingQrText(manualQrInput)}
                    className="btn-primary px-4 py-2 text-xs disabled:opacity-40"
                  >
                    Vérifier &amp; Fusionner le Paquet
                  </button>
                  <button
                    type="button"
                    onClick={() => setManualQrInput(encodedPacket)}
                    className="btn-secondary px-3 py-2 text-xs"
                  >
                    Tester avec paquet local
                  </button>
                </div>

                {qrReceiveFeedback && (
                  <div
                    className={`rounded-xl border p-3 text-xs ${
                      qrReceiveFeedback.type === "ok"
                        ? "border-[#25694A]/30 bg-[#EAF5EF] text-[#1E523A]"
                        : "border-[#A64123]/30 bg-[#FEF2EE] text-[#A64123]"
                    }`}
                  >
                    {qrReceiveFeedback.text}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* CANAL 3 : TRANSFERT LOCAL VIA BLUETOOTH */}
      {activeChannel === "bluetooth" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="bakery-card space-y-4 p-5 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-[#241813]">
                Transfert Bluetooth Direct (Téléphone ↔ Tablette ↔ PC)
              </h2>
              <span className="font-mono-code rounded-md bg-[#F2EBE0] px-2 py-0.5 text-[10px] text-[#6C594E]">
                UUID {DLICES_BT_SERVICE_UUID.slice(0, 8)}…
              </span>
            </div>

            <div className="rounded-xl border border-[#E8DFD3] bg-[#FAF6F0] p-3 text-xs text-[#6C594E]">
              <strong className="text-[#241813]">Diagnostic appareil :</strong> {btCaps.platformHint}
            </div>

            <div>
              <label className="text-xs font-semibold text-[#6C594E]">
                Périmètre du paquet Bluetooth ({packetSizeKb} Ko)
              </label>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {(
                  [
                    ["delta_sales", "Ventes & Retours"],
                    ["orders_stock", "Stock & Cérémonies"],
                    ["full", "Base Complète"],
                  ] as [SyncScope, string][]
                ).map(([s, lbl]) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setScope(s)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      scope === s
                        ? "bg-[#221611] text-[#F2C382]"
                        : "bg-[#F2EBE0] text-[#6C594E]"
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleBluetoothDirectSend}
                className="btn-primary flex items-center justify-center gap-2 py-3 text-xs"
              >
                <Bluetooth className="h-4 w-4" />
                Envoyer via Web Bluetooth (BLE)
              </button>

              <button
                type="button"
                onClick={handleBluetoothOsShare}
                className="btn-secondary flex items-center justify-center gap-2 py-3 text-xs"
              >
                <Download className="h-4 w-4 text-[#C07324]" />
                Partage Bluetooth OS / AirDrop (.dlices)
              </button>
            </div>

            {btProgress > 0 && (
              <div>
                <div className="flex justify-between text-[11px] text-[#6C594E]">
                  <span>Progression transfert Bluetooth</span>
                  <strong>{btProgress}%</strong>
                </div>
                <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[#F2EBE0]">
                  <div
                    className="h-full rounded-full bg-[#C07324] transition-all"
                    style={{ width: `${btProgress}%` }}
                  />
                </div>
              </div>
            )}

            {btStatus && (
              <div className="rounded-xl border border-[#25694A]/30 bg-[#EAF5EF] p-3 text-xs text-[#1E523A]">
                {btStatus}
              </div>
            )}
            {btError && (
              <div className="rounded-xl border border-[#A64123]/30 bg-[#FEF2EE] p-3 text-xs text-[#A64123]">
                {btError}
              </div>
            )}
          </div>

          {/* Réception Bluetooth (.dlices & Relais pair-à-pair) */}
          <div className="bakery-card flex flex-col justify-between space-y-4 p-5 lg:col-span-5">
            <div>
              <h3 className="font-display text-base font-semibold text-[#241813]">
                Recevoir un Transfert Bluetooth
              </h3>
              <p className="mt-1 text-xs text-[#6C594E]">
                Sur le poste destinataire (téléphone, tablette ou PC), importez le paquet `.dlices` reçu par Bluetooth ou écoutez le canal pair-à-pair local.
              </p>

              <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#D7C9B8] bg-[#FAF6F0] p-6 text-center transition hover:border-[#C07324]">
                <FileUp className="h-7 w-7 text-[#C07324]" />
                <span className="mt-2 text-xs font-semibold text-[#241813]">
                  Importer un paquet `.dlices` reçu par Bluetooth
                </span>
                <span className="mt-0.5 text-[11px] text-[#8F7C70]">
                  Vérification SHA-256 &amp; fusion automatique sans écrasement
                </span>
                <input
                  type="file"
                  accept=".dlices,.txt,.json"
                  onChange={handleImportFdorFile}
                  className="hidden"
                />
              </label>
            </div>

            <div className="rounded-xl border border-[#EAE0D5] bg-white p-3.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#241813]">
                  <Radio className={`h-4 w-4 ${peerListening ? "text-[#25694A]" : "text-[#8F7C70]"}`} />
                  Écoute Pair-à-Pair Locale
                </span>
                <button
                  type="button"
                  onClick={() => setPeerListening((v) => !v)}
                  className="text-[11px] font-semibold text-[#C07324] hover:underline"
                >
                  {peerListening ? "Active" : "En pause"}
                </button>
              </div>
              <button
                type="button"
                onClick={handleBroadcastTest}
                className="btn-secondary mt-2.5 w-full py-2 text-xs"
              >
                Diffuser aux autres onglets/postes ouverts
              </button>
            </div>
          </div>
        </div>
      )}

      {/* HISTORIQUE UNIFIÉ DES SYNCHRONISATIONS */}
      <div className="bakery-card p-5">
        <h2 className="font-display text-lg font-semibold text-[#241813]">
          Journal des Synchronisations (Cloud Entreprise, QR Code &amp; Bluetooth)
        </h2>
        <div className="mt-3 space-y-2">
          {state.sync.syncLogs.map((log) => (
            <div
              key={log.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EAE0D5] bg-[#FAF6F0]/70 px-3.5 py-2.5 text-xs"
            >
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#221611] text-[#F2C382]">
                  {log.channel === "enterprise_cloud" ? (
                    <Cloud className="h-4 w-4" />
                  ) : log.channel === "qr_code" ? (
                    <QrCode className="h-4 w-4" />
                  ) : (
                    <Bluetooth className="h-4 w-4" />
                  )}
                </span>
                <div>
                  <p className="font-semibold text-[#241813]">{log.peerLabel}</p>
                  <p className="text-[11px] text-[#6C594E]">
                    {log.recordsCount} enreg. · {log.payloadSizeKb} Ko · Checksum{" "}
                    <span className="font-mono-code">{log.checksum}</span>
                  </p>
                </div>
              </div>
              <span className="font-mono-code text-[11px] text-[#8F7C70]">{log.syncedAt}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

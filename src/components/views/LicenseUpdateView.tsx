"use client";

import { useEffect, useState } from "react";
import {
  Building2,
  CheckCircle2,
  Copy,
  DownloadCloud,
  ExternalLink,
  KeyRound,
  Laptop,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Tablet,
  Trash2,
  Banknote,
} from "lucide-react";
import type {
  BakeryAppState,
  LicenseTierCode,
  PurchaseOrder,
  UpdateRecord,
} from "@/lib/types";
import { formatMoney, LICENSE_TIERS } from "@/lib/demo-store";
import { getDeviceFingerprint } from "@/lib/fingerprint";

interface LicenseUpdateViewProps {
  state: BakeryAppState;
  onRevokeDevice: (deviceId: string) => void;
  onActivateLicense: (payload: {
    tierCode: LicenseTierCode;
    maxDevices: number;
    keyMasked: string;
    fingerprint: string;
    deviceName: string;
    deviceType: "mobile" | "tablet" | "desktop";
  }) => void;
  onAddPurchaseOrder: (po: PurchaseOrder) => void;
  onApplyUpdateRecord: (
    record: UpdateRecord,
    featureFlags: Record<string, boolean>
  ) => void;
  onAudit: (
    eventType: string,
    severity: "info" | "warning" | "critical",
    actor: string,
    details: string
  ) => void;
}

export default function LicenseUpdateView({
  state,
  onRevokeDevice,
  onActivateLicense,
  onAddPurchaseOrder,
  onApplyUpdateRecord,
  onAudit,
}: LicenseUpdateViewProps) {
  const { currency } = state.organization;
  const [fpInfo, setFpInfo] = useState({
    fingerprint: "FP-9B41-7C20-A8E1",
    deviceType: "desktop" as "mobile" | "tablet" | "desktop",
    deviceLabel: "Poste Actuel",
  });

  const [activationKey, setActivationKey] = useState("");
  const [activationMsg, setActivationMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [activating, setActivating] = useState(false);

  const [buyTier, setBuyTier] = useState<LicenseTierCode>("enterprise");
  const [buyChannel, setBuyChannel] = useState<"maketou" | "direct_cash" | "direct_transfer">(
    "maketou"
  );
  const [buyerName, setBuyerName] = useState(state.organization.name);
  const [buyerPhone, setBuyerPhone] = useState(state.organization.phone);
  const [proofNote, setProofNote] = useState("");
  const [buying, setBuying] = useState(false);
  const [latestOrder, setLatestOrder] = useState<{
    referenceCode: string;
    maketouUrl?: string;
    issuedKey?: string;
    bankDetails?: { iban: string; holder: string; cashDeskPhone: string };
    paymentChannel: string;
  } | null>(null);

  const [updateCode, setUpdateCode] = useState("UPD-2026-V24-7F9A");
  const [updating, setUpdating] = useState(false);
  const [updateMsg, setUpdateMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    getDeviceFingerprint().then(setFpInfo);
  }, []);

  const activeDevices = state.license.devices.filter((d) => !d.isRevoked);

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activationKey.trim()) return;
    setActivating(true);
    setActivationMsg(null);
    try {
      const res = await fetch("/api/license/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          licenseKey: activationKey.trim(),
          deviceName: fpInfo.deviceLabel,
          deviceType: fpInfo.deviceType,
          fingerprint: fpInfo.fingerprint,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setActivationMsg({ type: "err", text: data.error || "Clé invalide." });
        onAudit(
          "INVALID_LICENSE_KEY_BLOCKED",
          "critical",
          "Activation Poste",
          data.error || "Tentative de clé non signée"
        );
      } else {
        onActivateLicense({
          tierCode: data.license.tierCode,
          maxDevices: data.license.maxDevices,
          keyMasked: data.license.keyMasked,
          fingerprint: fpInfo.fingerprint,
          deviceName: `${fpInfo.deviceLabel} (Actuel)`,
          deviceType: fpInfo.deviceType,
        });
        setActivationMsg({ type: "ok", text: data.message });
        setActivationKey("");
      }
    } catch {
      setActivationMsg({ type: "err", text: "Erreur réseau lors de l'activation." });
    } finally {
      setActivating(false);
    }
  };

  const handlePurchase = async (simulateInstant: boolean) => {
    setBuying(true);
    try {
      const res = await fetch("/api/license/purchase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tierCode: buyTier,
          paymentChannel: buyChannel,
          buyerName,
          buyerPhone,
          proofNote,
          simulateInstantConfirm: simulateInstant,
        }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setLatestOrder({
          referenceCode: data.order.referenceCode,
          maketouUrl: data.order.maketouUrl,
          issuedKey: data.order.issuedKey,
          bankDetails: data.order.bankDetails,
          paymentChannel: data.order.paymentChannel,
        });
        onAddPurchaseOrder({
          id: data.order.id,
          referenceCode: data.order.referenceCode,
          tierCode: data.order.tierCode,
          paymentChannel: data.order.paymentChannel,
          buyerName: data.order.buyerName,
          buyerPhone: data.order.buyerPhone,
          amountFcfa: data.order.amountFcfa,
          status: data.order.status,
          maketouUrl: data.order.maketouUrl,
          issuedKey: data.order.issuedKey,
          createdAt: data.order.createdAt,
        });
        if (data.order.issuedKey) {
          setActivationKey(data.order.issuedKey);
        }
      }
    } finally {
      setBuying(false);
    }
  };

  const handleApplyUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!updateCode.trim()) return;
    setUpdating(true);
    setUpdateMsg(null);
    try {
      const clientDataSummary = {
        productsCount: state.products.length,
        inputsCount: state.inputs.length,
        ordersCount: state.orders.length,
        accountingCount: state.accounting.length,
        distributorsCount: state.distributors.length,
        returnsCount: state.returns.length,
        totalSalesFcfa: state.accounting.reduce((s, a) => s + a.amount, 0),
      };

      const res = await fetch("/api/updates/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          updateCode: updateCode.trim(),
          currentVersion: state.organization.appVersion,
          clientDataSummary,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setUpdateMsg({ type: "err", text: data.error || "Code de mise à jour invalide." });
        onAudit("INVALID_UPDATE_CODE", "warning", "Module Mise à Jour", data.error || "Code refusé");
      } else {
        const u = data.update;
        onApplyUpdateRecord(
          {
            id: u.id,
            fromVersion: u.fromVersion,
            toVersion: u.toVersion,
            updateCode: u.updateCode,
            title: u.title,
            deltaSizeKb: u.deltaSizeKb,
            dataChecksumBefore: u.dataChecksumBefore,
            dataChecksumAfter: u.dataChecksumAfter,
            dataPreserved: u.dataPreserved,
            appliedAt: u.appliedAt,
            changelog: u.changelog,
          },
          u.featureFlags || {}
        );

        if (typeof navigator !== "undefined" && navigator.serviceWorker?.controller) {
          navigator.serviceWorker.controller.postMessage({
            type: "APPLY_DELTA_UPDATE",
            version: `v${u.toVersion}`,
          });
        }

        setUpdateMsg({
          type: "ok",
          text: `Mise à jour v${u.toVersion} appliquée (${u.deltaSizeKb} Ko) ! Intégrité données vérifiée : ${u.dataChecksumBefore} === ${u.dataChecksumAfter} (0 donnée client touchée).`,
        });
      }
    } catch {
      setUpdateMsg({ type: "err", text: "Erreur réseau durant la mise à jour." });
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#241813]">
            Licence Illimitée Multi-Postes, Achat &amp; Mises à Jour par Code
          </h1>
          <p className="text-sm text-[#6C594E]">
            Sécurité cryptographique anti-clonage (HMAC-SHA256 + empreinte matérielle), achat via Maketou ou paiement direct, et mise à jour delta ultra-légère préservant 100% de vos données.
          </p>
        </div>
        <a
          href="/admin-editeur"
          className="btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs"
        >
          <ShieldCheck className="h-3.5 w-3.5 text-[#C07324]" />
          Console Éditeur
        </a>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="bakery-card p-5 xl:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF5EF] px-3 py-1 text-xs font-semibold text-[#25694A]">
                <ShieldCheck className="h-3.5 w-3.5" />
                Clé d&apos;Installation Active · Durée Illimitée (À vie)
              </span>
              <h2 className="font-display mt-2 text-xl font-semibold text-[#241813]">
                Niveau {state.license.tierCode.toUpperCase()} — {activeDevices.length} /{" "}
                {state.license.maxDevices} postes utilisés
              </h2>
              <p className="font-mono-code mt-1 text-xs text-[#6C594E]">
                Clé : {state.license.keyMasked} · Réf. {state.license.paymentReference}
              </p>
            </div>
            <div className="rounded-xl bg-[#FAF6F0] px-3.5 py-2 text-right text-xs">
              <p className="text-[#8F7C70]">Empreinte de ce poste</p>
              <p className="font-mono-code font-semibold text-[#241813]">{fpInfo.fingerprint}</p>
            </div>
          </div>

          <div className="mt-4">
            <div className="flex justify-between text-xs text-[#6C594E]">
              <span>Occupation des postes autorisés</span>
              <strong>
                {activeDevices.length} sur {state.license.maxDevices}
              </strong>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#F2EBE0]">
              <div
                className="h-full rounded-full bg-[#C07324] transition-all"
                style={{
                  width: `${Math.min(100, Math.round((activeDevices.length / state.license.maxDevices) * 100))}%`,
                }}
              />
            </div>
          </div>

          <div className="mt-5 space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#6C594E]">
              Postes liés cryptographiquement à cette clé
            </p>
            {state.license.devices.map((dev) => (
              <div
                key={dev.id}
                className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
                  dev.isRevoked
                    ? "border-[#E8DFD3] bg-[#FAF6F0] opacity-55"
                    : "border-[#E8DFD3] bg-white"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FDF3E4] text-[#C07324]">
                    {dev.deviceType === "mobile" ? (
                      <Smartphone className="h-4 w-4" />
                    ) : dev.deviceType === "tablet" ? (
                      <Tablet className="h-4 w-4" />
                    ) : (
                      <Laptop className="h-4 w-4" />
                    )}
                  </div>
                  <div>
                    <p className="font-semibold text-[#241813]">
                      {dev.deviceName}
                      {dev.isCurrentDevice && (
                        <span className="ml-2 rounded bg-[#EAF5EF] px-1.5 py-0.5 text-[10px] text-[#25694A]">
                          Ce poste
                        </span>
                      )}
                    </p>
                    <p className="font-mono-code text-[11px] text-[#8F7C70]">
                      {dev.fingerprintShort} · {dev.lastIp} · {dev.lastHeartbeatAt}
                    </p>
                  </div>
                </div>

                {dev.isRevoked ? (
                  <span className="rounded-full bg-[#FEF2EE] px-2.5 py-0.5 font-semibold text-[#A64123]">
                    Révoqué / Bloqué
                  </span>
                ) : (
                  !dev.isCurrentDevice && (
                    <button
                      type="button"
                      onClick={() => onRevokeDevice(dev.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#FEF2EE] px-2.5 py-1.5 font-semibold text-[#A64123] hover:bg-[#FDE2DA]"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Libérer / Révoquer
                    </button>
                  )
                )}
              </div>
            ))}
          </div>

          <form onSubmit={handleActivate} className="mt-5 border-t border-[#F2EBE0] pt-4">
            <label className="text-xs font-semibold text-[#6C594E]">
              Activer une nouvelle clé d&apos;installation signée
            </label>
            <div className="mt-1.5 flex flex-wrap gap-2">
              <input
                type="text"
                value={activationKey}
                onChange={(e) => setActivationKey(e.target.value)}
                placeholder="DLCS-EN15-XXXX-XXXX-XXXXXX"
                className="input-warm font-mono-code flex-1 min-w-[220px] px-3 py-2 text-xs uppercase"
              />
              <button
                type="submit"
                disabled={activating || !activationKey.trim()}
                className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs disabled:opacity-50"
              >
                <KeyRound className="h-3.5 w-3.5" />
                {activating ? "Vérification..." : "Vérifier & Activer"}
              </button>
            </div>
            {activationMsg && (
              <p
                className={`mt-2 flex items-center gap-1.5 text-xs font-medium ${
                  activationMsg.type === "ok" ? "text-[#25694A]" : "text-[#A64123]"
                }`}
              >
                {activationMsg.type === "ok" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <ShieldAlert className="h-4 w-4 shrink-0" />
                )}
                {activationMsg.text}
              </p>
            )}
          </form>
        </div>

        <div className="bakery-card flex flex-col justify-between p-5 xl:col-span-5">
          <div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#221611] px-3 py-1 text-xs font-semibold text-[#F2C382]">
                <DownloadCloud className="h-3.5 w-3.5" />
                Mise à Jour Delta Ultra-Légère
              </span>
              <span className="font-mono-code text-xs font-semibold text-[#6C594E]">
                Actuelle : v{state.organization.appVersion}
              </span>
            </div>

            <h2 className="font-display mt-3 text-xl font-semibold text-[#241813]">
              Installer par Simple Code de Mise à Jour
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#6C594E]">
              Saisissez le code officiel fourni : mise à jour incrémentale (&lt; 60 Ko) vérifiée par checksum SHA-256 avant/après garantissant que{" "}
              <strong className="text-[#241813]">vos données client ne sont jamais touchées</strong>.
            </p>

            <form onSubmit={handleApplyUpdate} className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-semibold text-[#6C594E]">
                  Code officiel de mise à jour
                </label>
                <input
                  type="text"
                  value={updateCode}
                  onChange={(e) => setUpdateCode(e.target.value)}
                  className="input-warm font-mono-code mt-1 w-full px-3 py-2.5 text-sm uppercase tracking-wider"
                />
                <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px] text-[#8F7C70]">
                  <span>Codes prêts :</span>
                  {["UPD-2026-V24-7F9A", "UPD-2026-V25-9C3E"].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setUpdateCode(c)}
                      className="font-mono-code rounded bg-[#F2EBE0] px-1.5 py-0.5 text-[#241813] hover:bg-[#E8DFD3]"
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={updating || !updateCode.trim()}
                className="btn-primary flex w-full items-center justify-center gap-2 py-2.5 text-xs"
              >
                <RefreshCw className={`h-4 w-4 ${updating ? "animate-spin" : ""}`} />
                {updating ? "Vérification signature & intégrité..." : "Appliquer la Mise à Jour Sans Risque"}
              </button>
            </form>

            {updateMsg && (
              <div
                className={`mt-3 rounded-xl border p-3 text-xs ${
                  updateMsg.type === "ok"
                    ? "border-[#25694A]/30 bg-[#EAF5EF] text-[#1E523A]"
                    : "border-[#A64123]/30 bg-[#FEF2EE] text-[#A64123]"
                }`}
              >
                {updateMsg.text}
              </div>
            )}
          </div>

          <div className="mt-5 border-t border-[#F2EBE0] pt-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#6C594E]">
              Historique &amp; Preuves d&apos;Intégrité
            </p>
            <div className="max-h-48 space-y-2 overflow-y-auto pr-1">
              {state.updateHistory.map((rec) => (
                <div
                  key={rec.id}
                  className="rounded-xl border border-[#EAE0D5] bg-[#FAF6F0]/80 p-3 text-xs"
                >
                  <div className="flex items-center justify-between font-semibold text-[#241813]">
                    <span>
                      v{rec.fromVersion} → v{rec.toVersion} ({rec.deltaSizeKb} Ko)
                    </span>
                    <span className="font-mono-code text-[10px] text-[#25694A]">
                      {rec.dataPreserved ? "100% Données intactes" : "Vérification"}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[#6C594E]">{rec.title}</p>
                  <p className="font-mono-code mt-1 text-[10px] text-[#8F7C70]">
                    SHA-256 : {rec.dataChecksumBefore} ≡ {rec.dataChecksumAfter} · {rec.appliedAt}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="bakery-card p-6">
        <div className="mb-5">
          <h2 className="font-display text-xl font-semibold text-[#241813]">
            Acheter ou Étendre une Clé d&apos;Installation Illimitée
          </h2>
          <p className="text-xs text-[#6C594E]">
            Paiement unique à vie — choisissez votre capacité multi-postes et réglez via <strong>Maketou</strong> ou <strong>Paiement Direct (Caisse / Virement)</strong>.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {LICENSE_TIERS.map((tier) => {
            const selected = buyTier === tier.code;
            return (
              <button
                key={tier.code}
                type="button"
                onClick={() => setBuyTier(tier.code)}
                className={`relative flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                  selected
                    ? "border-[#C07324] bg-[#FDF3E4] ring-2 ring-[#C07324]/30"
                    : "border-[#E8DFD3] bg-white hover:bg-[#FAF6F0]"
                }`}
              >
                {tier.badge && (
                  <span className="absolute right-3 top-3 rounded-full bg-[#221611] px-2 py-0.5 text-[10px] font-semibold text-[#F2C382]">
                    {tier.badge}
                  </span>
                )}
                <div>
                  <p className="font-display text-base font-bold text-[#241813]">{tier.label}</p>
                  <p className="text-xs font-semibold text-[#C07324]">
                    Jusqu&apos;à {tier.maxDevices} postes · Illimitée
                  </p>
                  <p className="font-display mt-3 text-2xl font-bold text-[#241813]">
                    {formatMoney(tier.priceFcfa, currency)}
                  </p>
                </div>
                <ul className="mt-3 space-y-1 text-[11px] text-[#6C594E]">
                  {tier.features.map((f, i) => (
                    <li key={i}>• {f}</li>
                  ))}
                </ul>
              </button>
            );
          })}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 rounded-2xl border border-[#EAE0D5] bg-[#FAF6F0]/70 p-5 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#6C594E]">
              Canal de règlement de la clé d&apos;installation
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => setBuyChannel("maketou")}
                className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-semibold ${
                  buyChannel === "maketou"
                    ? "border-[#C07324] bg-white text-[#241813] shadow-xs"
                    : "border-[#E8DFD3] text-[#6C594E]"
                }`}
              >
                <ShoppingBag className="h-4 w-4 text-[#C07324]" />
                Maketou (Auto)
              </button>
              <button
                type="button"
                onClick={() => setBuyChannel("direct_cash")}
                className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-semibold ${
                  buyChannel === "direct_cash"
                    ? "border-[#C07324] bg-white text-[#241813] shadow-xs"
                    : "border-[#E8DFD3] text-[#6C594E]"
                }`}
              >
                <Banknote className="h-4 w-4 text-[#25694A]" />
                Direct Caisse
              </button>
              <button
                type="button"
                onClick={() => setBuyChannel("direct_transfer")}
                className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-semibold ${
                  buyChannel === "direct_transfer"
                    ? "border-[#C07324] bg-white text-[#241813] shadow-xs"
                    : "border-[#E8DFD3] text-[#6C594E]"
                }`}
              >
                <Building2 className="h-4 w-4 text-[#221611]" />
                Virement Direct
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-[#6C594E]">Bénéficiaire / Boulangerie</label>
                <input
                  type="text"
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  className="input-warm mt-1 w-full px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#6C594E]">Téléphone WhatsApp</label>
                <input
                  type="text"
                  value={buyerPhone}
                  onChange={(e) => setBuyerPhone(e.target.value)}
                  className="input-warm mt-1 w-full px-3 py-2 text-xs"
                />
              </div>
            </div>

            {buyChannel !== "maketou" && (
              <div>
                <label className="text-xs font-semibold text-[#6C594E]">
                  Référence bordereau / reçu caisse (optionnel)
                </label>
                <input
                  type="text"
                  value={proofNote}
                  onChange={(e) => setProofNote(e.target.value)}
                  className="input-warm mt-1 w-full px-3 py-2 text-xs"
                />
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                disabled={buying}
                onClick={() => handlePurchase(false)}
                className="btn-secondary px-4 py-2.5 text-xs"
              >
                {buyChannel === "maketou"
                  ? "Générer le lien Maketou"
                  : "Enregistrer demande paiement direct"}
              </button>
              <button
                type="button"
                disabled={buying}
                onClick={() => handlePurchase(true)}
                className="btn-primary px-4 py-2.5 text-xs"
              >
                Simuler Paiement Validé &amp; Émettre la Clé Signée
              </button>
            </div>
          </div>

          <div className="flex flex-col justify-center rounded-xl border border-[#E8DFD3] bg-white p-4 text-xs lg:col-span-5">
            {latestOrder ? (
              <div className="space-y-2.5">
                <p className="font-semibold text-[#25694A]">
                  Commande {latestOrder.referenceCode} créée !
                </p>
                {latestOrder.maketouUrl && (
                  <a
                    href={latestOrder.maketouUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-[#C07324] underline"
                  >
                    Ouvrir le paiement sécurisé Maketou <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                {latestOrder.paymentChannel !== "maketou" && latestOrder.bankDetails && (
                  <div className="rounded-lg bg-[#FAF6F0] p-2.5 text-[11px] text-[#6C594E]">
                    <p>
                      <strong>Titulaire :</strong> {latestOrder.bankDetails.holder}
                    </p>
                    <p className="font-mono-code">
                      <strong>IBAN :</strong> {latestOrder.bankDetails.iban}
                    </p>
                    <p>
                      <strong>Caisse directe :</strong> {latestOrder.bankDetails.cashDeskPhone}
                    </p>
                  </div>
                )}
                {latestOrder.issuedKey && (
                  <div className="rounded-xl border border-[#25694A]/30 bg-[#EAF5EF] p-3">
                    <p className="font-semibold text-[#1E523A]">
                      Clé illimitée émise (pré-remplie ci-dessus) :
                    </p>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <code className="font-mono-code text-xs font-bold text-[#241813]">
                        {latestOrder.issuedKey}
                      </code>
                      <button
                        type="button"
                        onClick={() => navigator.clipboard?.writeText(latestOrder.issuedKey || "")}
                        className="rounded bg-white p-1 text-[#241813] shadow-xs"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2 text-[#6C594E]">
                <p className="font-semibold text-[#241813]">Sécurité cryptographique &amp; Support :</p>
                <p>• Clés signées en <strong>HMAC-SHA256</strong> côté serveur (anti-clonage).</p>
                <p>• <strong>Maketou</strong> : lien de paiement direct (sans webhook), validation en 1 clic dans la Console Éditeur &amp; envoi WhatsApp.</p>
                <p>• <strong>Paiement direct (Caisse / Virement)</strong> : référence générée et activation immédiate après validation.</p>
                <div className="mt-2 rounded-xl border border-[#EAE0D5] bg-[#FAF6F0] p-2.5 text-[11px]">
                  <p className="font-semibold text-[#241813]">Support Officiel Demba Solution</p>
                  <p className="mt-0.5">
                    Email :{" "}
                    <a href="mailto:support@dembasolution.com" className="font-medium text-[#C07324] underline">
                      support@dembasolution.com
                    </a>
                  </p>
                  <p>
                    Tél / WhatsApp :{" "}
                    <a
                      href="https://wa.me/221708484298"
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-[#25694A] underline"
                    >
                      +221 70 848 42 98
                    </a>
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

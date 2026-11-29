"use client";

import { useState } from "react";
import {
  CheckCircle2,
  MapPin,
  MessageCircle,
  PenTool,
  Plus,
  Printer,
  Store,
  Truck,
  Wallet,
} from "lucide-react";
import type { BakeryAppState, DeliveryRun, Distributor, PaymentMethod } from "@/lib/types";
import { formatMoney } from "@/lib/demo-store";
import { buildWhatsAppUrl, type ThermalReceiptData } from "@/lib/receipts";
import SignaturePadModal from "../SignaturePadModal";
import ThermalReceiptModal from "../ThermalReceiptModal";

interface DistributorsDeliveriesViewProps {
  state: BakeryAppState;
  onAddDistributor: (dist: Omit<Distributor, "id">) => void;
  onCollectDistributorPayment: (distId: string, amount: number, method: PaymentMethod) => void;
  onAddDelivery: (run: Omit<DeliveryRun, "id" | "deliveryCode">) => void;
  onAdvanceDeliveryStatus: (deliveryId: string, nextStatus: DeliveryRun["status"]) => void;
  onSignDelivery: (
    deliveryId: string,
    payload: { signatureDataUrl: string; signedBy: string; amountCollected: number }
  ) => void;
}

export default function DistributorsDeliveriesView({
  state,
  onAddDistributor,
  onCollectDistributorPayment,
  onAddDelivery,
  onAdvanceDeliveryStatus,
  onSignDelivery,
}: DistributorsDeliveriesViewProps) {
  const { currency } = state.organization;
  const [section, setSection] = useState<"distributors" | "deliveries">("distributors");
  const [showForm, setShowForm] = useState(false);

  const [signingDelivery, setSigningDelivery] = useState<DeliveryRun | null>(null);
  const [receiptModalData, setReceiptModalData] = useState<ThermalReceiptData | null>(null);

  const [dName, setDName] = useState("");
  const [dType, setDType] = useState<Distributor["pointType"]>("kiosque");
  const [dManager, setDManager] = useState("");
  const [dPhone, setDPhone] = useState("");
  const [dZone, setDZone] = useState("");
  const [dQuota, setDQuota] = useState("200");

  const [lDest, setLDest] = useState("");
  const [lDriver, setLDriver] = useState("Moussa Coulibaly");
  const [lItems, setLItems] = useState("200 Baguettes Tradition, 30 Croissants");
  const [lValue, setLValue] = useState("46500");

  const buildDeliveryReceipt = (run: DeliveryRun): ThermalReceiptData => {
    const dist = state.distributors.find((d) => d.id === run.distributorId);
    return {
      docType: "delivery_note",
      reference: run.deliveryCode,
      organizationName: state.organization.name,
      organizationAddress: state.organization.address,
      organizationPhone: state.organization.phone,
      dateTime: `Départ ${run.dispatchedAt} · ${new Date().toLocaleDateString("fr-FR")}`,
      actorName: `Livreur : ${run.driverName}`,
      customerName: run.destinationLabel,
      customerPhone: dist?.phone || run.driverPhone,
      items: [{ name: run.itemsSummary, qty: 1, unitPrice: run.totalValue }],
      totalAmount: run.totalValue,
      paidAmount: run.amountCollected,
      balanceDue: Math.max(0, run.totalValue - run.amountCollected),
      signatureDataUrl: run.signatureDataUrl,
      signedBy: run.signedBy,
      signedAt: run.signedAt,
      currency,
    };
  };

  const handleCreateDistributor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dName.trim()) return;
    onAddDistributor({
      name: dName.trim(),
      pointType: dType,
      managerName: dManager.trim() || "Gérant Point de Vente",
      phone: dPhone.trim() || "+225 07 00 00 00",
      zone: dZone.trim() || "Quartier Centre",
      dailyQuota: Number(dQuota) || 150,
      deliveredToday: 0,
      returnedToday: 0,
      creditLimit: 200000,
      balanceDue: 0,
      commissionRate: 12,
      isActive: true,
    });
    setDName("");
    setDManager("");
    setDZone("");
    setShowForm(false);
  };

  const handleCreateDelivery = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lDest.trim()) return;
    onAddDelivery({
      destinationLabel: lDest.trim(),
      driverName: lDriver.trim() || "Livreur",
      driverPhone: "+225 07 23 19 80 11",
      itemsSummary: lItems.trim(),
      totalValue: Number(lValue) || 0,
      amountCollected: 0,
      status: "preparing",
      dispatchedAt: new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }),
    });
    setLDest("");
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#241813]">
            Distributeurs (Kiosques &amp; Boutiques) &amp; Livraisons
          </h1>
          <p className="text-sm text-[#6C594E]">
            Suivi des quotas, créances kiosques, bons de livraison thermiques 58/80mm et preuve par signature tactile mobile.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl bg-[#F2EBE0] p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setSection("distributors");
                setShowForm(false);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 transition ${
                section === "distributors" ? "bg-[#221611] text-white" : "text-[#6C594E]"
              }`}
            >
              <Store className="h-3.5 w-3.5" />
              Kiosques &amp; Boutiques ({state.distributors.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setSection("deliveries");
                setShowForm(false);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 transition ${
                section === "deliveries" ? "bg-[#221611] text-white" : "text-[#6C594E]"
              }`}
            >
              <Truck className="h-3.5 w-3.5" />
              Tournées &amp; Livraisons ({state.deliveries.length})
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs"
          >
            <Plus className="h-4 w-4" />
            {section === "distributors" ? "Nouveau Kiosque / Boutique" : "Nouvelle Livraison"}
          </button>
        </div>
      </div>

      {showForm && section === "distributors" && (
        <form onSubmit={handleCreateDistributor} className="bakery-card grid grid-cols-1 gap-4 p-5 sm:grid-cols-3">
          <div>
            <label className="text-xs font-semibold text-[#6C594E]">Nom du kiosque ou boutique</label>
            <input
              type="text"
              required
              value={dName}
              onChange={(e) => setDName(e.target.value)}
              className="input-warm mt-1 w-full px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#6C594E]">Type</label>
            <select
              value={dType}
              onChange={(e) => setDType(e.target.value as Distributor["pointType"])}
              className="input-warm mt-1 w-full px-3 py-2 text-sm"
            >
              <option value="kiosque">Kiosque à pain</option>
              <option value="boutique">Boutique Dépôt</option>
              <option value="superette">Supérette</option>
              <option value="hotel_restaurant">Hôtel / Restaurant</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-[#6C594E]">Zone / Quartier</label>
            <input
              type="text"
              required
              value={dZone}
              onChange={(e) => setDZone(e.target.value)}
              className="input-warm mt-1 w-full px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#6C594E]">Responsable</label>
            <input
              type="text"
              value={dManager}
              onChange={(e) => setDManager(e.target.value)}
              className="input-warm mt-1 w-full px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#6C594E]">Téléphone</label>
            <input
              type="text"
              value={dPhone}
              onChange={(e) => setDPhone(e.target.value)}
              className="input-warm mt-1 w-full px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#6C594E]">Quota journalier</label>
            <input
              type="number"
              value={dQuota}
              onChange={(e) => setDQuota(e.target.value)}
              className="input-warm mt-1 w-full px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 sm:col-span-3">
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary px-4 py-2 text-xs">
              Annuler
            </button>
            <button type="submit" className="btn-primary px-5 py-2 text-xs">
              Ajouter
            </button>
          </div>
        </form>
      )}

      {showForm && section === "deliveries" && (
        <form onSubmit={handleCreateDelivery} className="bakery-card grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
          <div>
            <label className="text-xs font-semibold text-[#6C594E]">Destination</label>
            <input
              type="text"
              required
              value={lDest}
              onChange={(e) => setLDest(e.target.value)}
              className="input-warm mt-1 w-full px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#6C594E]">Livreur assigné</label>
            <input
              type="text"
              required
              value={lDriver}
              onChange={(e) => setLDriver(e.target.value)}
              className="input-warm mt-1 w-full px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#6C594E]">Contenu tournée</label>
            <input
              type="text"
              required
              value={lItems}
              onChange={(e) => setLItems(e.target.value)}
              className="input-warm mt-1 w-full px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#6C594E]">Valeur totale (FCFA)</label>
            <input
              type="number"
              required
              value={lValue}
              onChange={(e) => setLValue(e.target.value)}
              className="input-warm mt-1 w-full px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary px-4 py-2 text-xs">
              Annuler
            </button>
            <button type="submit" className="btn-primary px-5 py-2 text-xs">
              Créer le bon
            </button>
          </div>
        </form>
      )}

      {section === "distributors" ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {state.distributors.map((dist) => (
            <div key={dist.id} className="bakery-card flex flex-col justify-between p-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-[#FDF3E4] px-2.5 py-0.5 text-[11px] font-semibold uppercase text-[#C07324]">
                    {dist.pointType.replace("_", " ")}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-[#6C594E]">
                    <MapPin className="h-3.5 w-3.5" /> {dist.zone}
                  </span>
                </div>
                <h3 className="mt-2 font-display text-lg font-semibold text-[#241813]">{dist.name}</h3>
                <p className="text-xs text-[#6C594E]">
                  {dist.managerName} · {dist.phone}
                </p>

                <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-[#FAF6F0] p-3 text-center">
                  <div>
                    <p className="text-[10px] uppercase text-[#8F7C70]">Quota</p>
                    <p className="font-bold text-[#241813]">{dist.dailyQuota}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-[#8F7C70]">Livré</p>
                    <p className="font-bold text-[#25694A]">{dist.deliveredToday}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-[#8F7C70]">Retours</p>
                    <p className="font-bold text-[#A64123]">{dist.returnedToday}</p>
                  </div>
                </div>
              </div>

              <div className="mt-4 border-t border-[#F2EBE0] pt-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#6C594E]">Créance en cours :</span>
                  <strong className={dist.balanceDue > 0 ? "text-[#A64123]" : "text-[#25694A]"}>
                    {dist.balanceDue > 0 ? formatMoney(dist.balanceDue, currency) : "Aucune (Soldé)"}
                  </strong>
                </div>
                {dist.balanceDue > 0 && (
                  <button
                    type="button"
                    onClick={() => onCollectDistributorPayment(dist.id, dist.balanceDue, "mtn_momo")}
                    className="btn-primary mt-3 flex w-full items-center justify-center gap-1.5 py-2 text-xs"
                  >
                    <Wallet className="h-3.5 w-3.5" />
                    Encaisser {formatMoney(dist.balanceDue, currency)}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {state.deliveries.map((run) => {
            const noteReceipt = buildDeliveryReceipt(run);
            return (
              <div key={run.id} className="bakery-card p-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="min-w-[240px] flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-code rounded bg-[#F2EBE0] px-2 py-0.5 text-xs font-semibold text-[#241813]">
                        {run.deliveryCode}
                      </span>
                      <span className="text-xs text-[#6C594E]">Départ {run.dispatchedAt}</span>
                      {run.signedBy && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF5EF] px-2 py-0.5 text-[10px] font-semibold text-[#25694A]">
                          <CheckCircle2 className="h-3 w-3" /> Signé par {run.signedBy}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1 font-semibold text-[#241813]">{run.destinationLabel}</h3>
                    <p className="text-xs text-[#6C594E]">
                      Livreur : <strong>{run.driverName}</strong> · {run.itemsSummary}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="mr-1 text-right">
                      <p className="text-sm font-bold text-[#241813]">
                        {formatMoney(run.totalValue, currency)}
                      </p>
                      <p className="text-xs text-[#25694A]">
                        Encaissé : {formatMoney(run.amountCollected, currency)}
                      </p>
                    </div>

                    {run.status === "preparing" && (
                      <button
                        type="button"
                        onClick={() => onAdvanceDeliveryStatus(run.id, "on_route")}
                        className="btn-secondary px-3 py-2 text-xs"
                      >
                        Lancer tournée
                      </button>
                    )}

                    {run.status === "on_route" && (
                      <button
                        type="button"
                        onClick={() => setSigningDelivery(run)}
                        className="btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs"
                      >
                        <PenTool className="h-3.5 w-3.5" /> Signer &amp; Livrer
                      </button>
                    )}

                    {run.status === "delivered" && !run.signatureDataUrl && (
                      <button
                        type="button"
                        onClick={() => setSigningDelivery(run)}
                        className="btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 text-xs"
                      >
                        <PenTool className="h-3.5 w-3.5" /> Ajouter signature
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setReceiptModalData(noteReceipt)}
                      className="btn-secondary inline-flex items-center gap-1 px-2.5 py-2 text-xs"
                      title="Imprimer bon de livraison thermique 58/80mm"
                    >
                      <Printer className="h-3.5 w-3.5" /> Bon 58/80mm
                    </button>

                    <a
                      href={buildWhatsAppUrl(noteReceipt)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-[#EAF5EF] px-2.5 py-2 text-xs font-semibold text-[#25694A] hover:bg-[#D9EFE3]"
                    >
                      <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                    </a>
                  </div>
                </div>

                {run.signatureDataUrl && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#EAE0D5] bg-[#FAF6F0]/70 px-3.5 py-2 text-xs">
                    <div>
                      <p className="font-semibold text-[#241813]">Preuve de livraison numérique signée</p>
                      <p className="text-[11px] text-[#6C594E]">
                        Réceptionné par <strong>{run.signedBy}</strong> à {run.signedAt}
                      </p>
                    </div>
                    <img
                      src={run.signatureDataUrl}
                      alt={`Signature ${run.signedBy}`}
                      className="h-12 rounded border border-[#E8DFD3] bg-white px-2"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <SignaturePadModal
        open={Boolean(signingDelivery)}
        title={`Signature Bon ${signingDelivery?.deliveryCode || ""}`}
        subtitle={signingDelivery?.destinationLabel}
        defaultSignerName={
          state.distributors.find((d) => d.id === signingDelivery?.distributorId)?.managerName ||
          signingDelivery?.destinationLabel ||
          ""
        }
        defaultAmountCollected={signingDelivery?.totalValue || 0}
        onClose={() => setSigningDelivery(null)}
        onConfirm={(payload) => {
          if (signingDelivery) {
            onSignDelivery(signingDelivery.id, payload);
            setSigningDelivery(null);
          }
        }}
      />

      <ThermalReceiptModal
        data={receiptModalData}
        onClose={() => setReceiptModalData(null)}
      />
    </div>
  );
}

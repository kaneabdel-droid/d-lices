"use client";

import { useState } from "react";
import { Cake, Calendar, CheckCircle2, Clock, MessageCircle, Plus, Printer, Users } from "lucide-react";
import type { BakeryAppState, CustomerOrder, PaymentMethod } from "@/lib/types";
import { formatMoney, PAYMENT_LABELS } from "@/lib/demo-store";
import { buildWhatsAppUrl, type ThermalReceiptData } from "@/lib/receipts";
import ThermalReceiptModal from "../ThermalReceiptModal";

interface OrdersCeremoniesViewProps {
  state: BakeryAppState;
  currentUserName: string;
  onAddOrder: (order: Omit<CustomerOrder, "id" | "orderNumber" | "createdAt">) => void;
  onUpdateStatus: (orderId: string, status: CustomerOrder["status"]) => void;
  onCollectBalance: (orderId: string, method: PaymentMethod) => void;
}

const STATUS_BADGE: Record<CustomerOrder["status"], { label: string; cls: string }> = {
  pending: { label: "En attente", cls: "bg-[#F2EBE0] text-[#6C594E]" },
  in_oven: { label: "En préparation / Fournil", cls: "bg-[#FDF3E4] text-[#C07324]" },
  ready: { label: "Prête à livrer", cls: "bg-[#EAF5EF] text-[#25694A]" },
  delivered: { label: "Livrée & Clôturée", cls: "bg-[#221611] text-[#F2C382]" },
  cancelled: { label: "Annulée", cls: "bg-[#FEF2EE] text-[#A64123]" },
};

export default function OrdersCeremoniesView({
  state,
  currentUserName,
  onAddOrder,
  onUpdateStatus,
  onCollectBalance,
}: OrdersCeremoniesViewProps) {
  const { currency } = state.organization;
  const [filter, setFilter] = useState<"all" | "ceremony" | "standard">("all");
  const [showForm, setShowForm] = useState(false);
  const [receiptModalData, setReceiptModalData] = useState<ThermalReceiptData | null>(null);

  const [orderType, setOrderType] = useState<"ceremony" | "standard">("ceremony");
  const [ceremonyType, setCeremonyType] = useState<CustomerOrder["ceremonyType"]>("mariage");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [eventDate, setEventDate] = useState("2026-12-05");
  const [guestCount, setGuestCount] = useState("100");
  const [description, setDescription] = useState("");
  const [totalAmount, setTotalAmount] = useState("120000");
  const [depositPaid, setDepositPaid] = useState("60000");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("wave");

  const filtered = state.orders.filter((o) => filter === "all" || o.orderType === filter);

  const buildOrderReceipt = (ord: CustomerOrder): ThermalReceiptData => ({
    docType: "ceremony_quote",
    reference: ord.orderNumber,
    organizationName: state.organization.name,
    organizationAddress: state.organization.address,
    organizationPhone: state.organization.phone,
    dateTime: `Événement : ${ord.eventDate}`,
    actorName: currentUserName,
    customerName: ord.customerName,
    customerPhone: ord.customerPhone,
    items: ord.items.map((it) => ({
      name: it.name,
      qty: it.qty,
      unitPrice: it.unitPrice,
    })),
    totalAmount: ord.totalAmount,
    paidAmount: ord.depositPaid,
    balanceDue: Math.max(0, ord.totalAmount - ord.depositPaid),
    paymentMethod: ord.paymentMethod,
    notes: `${ord.ceremonyType ? `Cérémonie ${ord.ceremonyType} (${ord.guestCount || "—"} inv.) · ` : ""}${ord.customNotes || ""}`,
    currency,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) return;
    const total = Number(totalAmount) || 0;
    const deposit = Math.min(total, Number(depositPaid) || 0);
    onAddOrder({
      orderType,
      ceremonyType: orderType === "ceremony" ? ceremonyType : undefined,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim() || "+225 07 00 00 00",
      eventDate,
      guestCount: orderType === "ceremony" ? Number(guestCount) || 50 : undefined,
      customNotes: description.trim() || "Commande personnalisée",
      items: [
        {
          productId: "custom",
          name: description.trim() || "Commande Cérémonie Sur Mesure",
          qty: 1,
          unitPrice: total,
        },
      ],
      totalAmount: total,
      depositPaid: deposit,
      status: "pending",
      paymentMethod,
    });
    setCustomerName("");
    setCustomerPhone("");
    setDescription("");
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl border border-[#E8DFD3] bg-[#221611] text-white">
        <div className="grid grid-cols-1 md:grid-cols-12">
          <div className="p-6 md:col-span-7">
            <h1 className="font-display text-2xl font-semibold">
              Commandes Clients &amp; Atelier Cérémonies
            </h1>
            <p className="mt-1.5 text-sm text-[#D8C7B8]">
              Mariages, baptêmes, anniversaires, séminaires : gérez vos devis, acomptes Mobile Money / Cash, tickets thermiques 58/80mm et confirmations WhatsApp en 1 clic.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowForm((v) => !v)}
                className="btn-primary inline-flex items-center gap-1.5 px-4 py-2.5 text-xs"
              >
                <Plus className="h-4 w-4" />
                Nouvelle Commande / Cérémonie
              </button>
              <div className="flex rounded-xl bg-white/10 p-1 text-xs font-semibold">
                {(["all", "ceremony", "standard"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFilter(f)}
                    className={`rounded-lg px-3 py-1.5 transition ${
                      filter === f ? "bg-[#C07324] text-white" : "text-[#E8DFD3] hover:text-white"
                    }`}
                  >
                    {f === "all" ? "Toutes" : f === "ceremony" ? "Cérémonies" : "Classiques"}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="relative hidden md:col-span-5 md:block">
            <img
              src="/images/ceremony-cake.jpg"
              alt="Gâteau de cérémonie mariage trois étages artisanal"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#221611] via-[#221611]/30 to-transparent" />
          </div>
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bakery-card grid grid-cols-1 gap-4 p-5 sm:grid-cols-3">
          <div>
            <label className="text-xs font-semibold text-[#6C594E]">Type de commande</label>
            <select
              value={orderType}
              onChange={(e) => setOrderType(e.target.value as "ceremony" | "standard")}
              className="input-warm mt-1 w-full px-3 py-2 text-sm"
            >
              <option value="ceremony">Cérémonie / Événement</option>
              <option value="standard">Commande Client Classique</option>
            </select>
          </div>
          {orderType === "ceremony" && (
            <div>
              <label className="text-xs font-semibold text-[#6C594E]">Type de cérémonie</label>
              <select
                value={ceremonyType}
                onChange={(e) => setCeremonyType(e.target.value as CustomerOrder["ceremonyType"])}
                className="input-warm mt-1 w-full px-3 py-2 text-sm"
              >
                <option value="mariage">Mariage</option>
                <option value="bapteme">Baptême</option>
                <option value="anniversaire">Anniversaire</option>
                <option value="entreprise">Événement Entreprise</option>
                <option value="autre">Autre cérémonie</option>
              </select>
            </div>
          )}
          <div>
            <label className="text-xs font-semibold text-[#6C594E]">Date livraison / événement</label>
            <input
              type="date"
              required
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              className="input-warm mt-1 w-full px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#6C594E]">Nom du client / Famille</label>
            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="input-warm mt-1 w-full px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#6C594E]">Téléphone WhatsApp</label>
            <input
              type="text"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              className="input-warm mt-1 w-full px-3 py-2 text-sm"
            />
          </div>
          {orderType === "ceremony" && (
            <div>
              <label className="text-xs font-semibold text-[#6C594E]">Nombre d&apos;invités</label>
              <input
                type="number"
                value={guestCount}
                onChange={(e) => setGuestCount(e.target.value)}
                className="input-warm mt-1 w-full px-3 py-2 text-sm"
              />
            </div>
          )}
          <div className="sm:col-span-3">
            <label className="text-xs font-semibold text-[#6C594E]">Détails du gâteau / buffet</label>
            <input
              type="text"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="input-warm mt-1 w-full px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#6C594E]">Montant Total (FCFA)</label>
            <input
              type="number"
              required
              value={totalAmount}
              onChange={(e) => setTotalAmount(e.target.value)}
              className="input-warm mt-1 w-full px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#6C594E]">Acompte versé (FCFA)</label>
            <input
              type="number"
              value={depositPaid}
              onChange={(e) => setDepositPaid(e.target.value)}
              className="input-warm mt-1 w-full px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#6C594E]">Mode règlement acompte</label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              className="input-warm mt-1 w-full px-3 py-2 text-sm"
            >
              <option value="wave">Wave Mobile</option>
              <option value="orange_money">Orange Money</option>
              <option value="mtn_momo">MTN MoMo</option>
              <option value="cash">Espèces (Cash)</option>
              <option value="virement">Virement Bancaire</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 sm:col-span-3">
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary px-4 py-2 text-xs">
              Annuler
            </button>
            <button type="submit" className="btn-primary px-5 py-2 text-xs">
              Enregistrer la commande
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {filtered.map((ord) => {
          const balance = Math.max(0, ord.totalAmount - ord.depositPaid);
          const badge = STATUS_BADGE[ord.status];
          const ordReceipt = buildOrderReceipt(ord);
          return (
            <div key={ord.id} className="bakery-card flex flex-col justify-between p-5">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-code text-xs font-semibold text-[#8F7C70]">
                      {ord.orderNumber}
                    </span>
                    {ord.orderType === "ceremony" && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-[#221611] px-2 py-0.5 text-[11px] font-semibold uppercase text-[#E9C186]">
                        <Cake className="h-3 w-3" /> {ord.ceremonyType}
                      </span>
                    )}
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${badge.cls}`}>
                    {badge.label}
                  </span>
                </div>

                <h3 className="mt-2 font-display text-lg font-semibold text-[#241813]">
                  {ord.customerName}
                </h3>
                <p className="text-xs text-[#6C594E]">{ord.customerPhone}</p>

                <div className="mt-3 flex flex-wrap gap-3 text-xs text-[#6C594E]">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-[#C07324]" /> {ord.eventDate}
                  </span>
                  {ord.guestCount && (
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-[#C07324]" /> {ord.guestCount} invités
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-[#C07324]" /> {PAYMENT_LABELS[ord.paymentMethod]}
                  </span>
                </div>

                {ord.customNotes && (
                  <p className="mt-3 rounded-xl bg-[#FAF6F0] p-3 text-xs leading-relaxed text-[#241813]">
                    {ord.customNotes}
                  </p>
                )}
              </div>

              <div className="mt-4 border-t border-[#F2EBE0] pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span>
                    Total : <strong className="text-[#241813]">{formatMoney(ord.totalAmount, currency)}</strong>
                  </span>
                  <span>
                    Acompte : <strong className="text-[#25694A]">{formatMoney(ord.depositPaid, currency)}</strong>
                  </span>
                  <span>
                    Solde :{" "}
                    <strong className={balance > 0 ? "text-[#A64123]" : "text-[#25694A]"}>
                      {balance > 0 ? formatMoney(balance, currency) : "Soldé"}
                    </strong>
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {ord.status === "pending" && (
                      <button
                        type="button"
                        onClick={() => onUpdateStatus(ord.id, "in_oven")}
                        className="btn-secondary px-3 py-1.5 text-xs"
                      >
                        Passer au fournil
                      </button>
                    )}
                    {ord.status === "in_oven" && (
                      <button
                        type="button"
                        onClick={() => onUpdateStatus(ord.id, "ready")}
                        className="btn-secondary px-3 py-1.5 text-xs"
                      >
                        Marquer prête
                      </button>
                    )}
                    {ord.status === "ready" && (
                      <button
                        type="button"
                        onClick={() => onUpdateStatus(ord.id, "delivered")}
                        className="btn-primary inline-flex items-center gap-1 px-3 py-1.5 text-xs"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Livrer
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setReceiptModalData(ordReceipt)}
                      className="btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 text-xs"
                      title="Imprimer reçu / devis 58-80mm"
                    >
                      <Printer className="h-3.5 w-3.5" /> Reçu 58/80mm
                    </button>

                    <a
                      href={buildWhatsAppUrl(ordReceipt)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-[#EAF5EF] px-2.5 py-1.5 text-xs font-semibold text-[#25694A] hover:bg-[#D9EFE3]"
                    >
                      <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                    </a>
                  </div>

                  {balance > 0 && (
                    <button
                      type="button"
                      onClick={() => onCollectBalance(ord.id, "wave")}
                      className="rounded-lg bg-[#FDF3E4] px-3 py-1.5 text-xs font-semibold text-[#C07324] hover:bg-[#FCE6C5]"
                    >
                      Encaisser solde ({formatMoney(balance, currency)})
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <ThermalReceiptModal
        data={receiptModalData}
        onClose={() => setReceiptModalData(null)}
      />
    </div>
  );
}

"use client";

import { useState } from "react";
import {
  CheckCircle2,
  MessageCircle,
  Minus,
  Plus,
  Printer,
  Search,
  ShoppingCart,
  Smartphone,
  Trash2,
  Banknote,
  Building2,
} from "lucide-react";
import type { BakeryAppState, PaymentMethod, Product } from "@/lib/types";
import { formatMoney, PAYMENT_LABELS } from "@/lib/demo-store";
import { buildWhatsAppUrl, type ThermalReceiptData } from "@/lib/receipts";
import ThermalReceiptModal from "../ThermalReceiptModal";

interface PosViewProps {
  state: BakeryAppState;
  currentUserName: string;
  onCompleteSale: (payload: {
    items: { product: Product; qty: number; unitPrice: number }[];
    total: number;
    paymentMethod: PaymentMethod;
    pricingMode: "retail" | "distributor";
    customerNote: string;
    mobileReference: string;
  }) => void;
}

const CATEGORIES = [
  { id: "all", label: "Tout" },
  { id: "boulangerie", label: "Boulangerie" },
  { id: "viennoiserie", label: "Viennoiserie" },
  { id: "patisserie", label: "Pâtisserie" },
  { id: "pack_offre", label: "Offres & Packs" },
  { id: "service", label: "Services" },
];

const POS_PAYMENT_METHODS: { id: PaymentMethod; label: string; badge: string }[] = [
  { id: "cash", label: "Espèces", badge: "Cash" },
  { id: "wave", label: "Wave", badge: "Mobile" },
  { id: "orange_money", label: "Orange Money", badge: "Mobile" },
  { id: "mtn_momo", label: "MTN MoMo", badge: "Mobile" },
  { id: "moov_money", label: "Moov Money", badge: "Mobile" },
  { id: "virement", label: "Virement", badge: "Banque" },
  { id: "mixte", label: "Mixte", badge: "Cash+Mob" },
];

export default function PosView({ state, currentUserName, onCompleteSale }: PosViewProps) {
  const { currency } = state.organization;
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [pricingMode, setPricingMode] = useState<"retail" | "distributor">("retail");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [cashReceived, setCashReceived] = useState("");
  const [mobileRef, setMobileRef] = useState("");
  const [customerNote, setCustomerNote] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [lastReceipt, setLastReceipt] = useState<ThermalReceiptData | null>(null);
  const [receiptModalData, setReceiptModalData] = useState<ThermalReceiptData | null>(null);

  const filteredProducts = state.products.filter((p) => {
    const matchCat = category === "all" || p.category === category;
    const matchQuery =
      p.name.toLowerCase().includes(query.toLowerCase()) ||
      p.sku.toLowerCase().includes(query.toLowerCase());
    return matchCat && matchQuery;
  });

  const cartItems = Object.entries(cart)
    .map(([id, qty]) => {
      const product = state.products.find((p) => p.id === id);
      if (!product || qty <= 0) return null;
      const unitPrice = pricingMode === "distributor" ? product.distributorPrice : product.retailPrice;
      return { product, qty, unitPrice };
    })
    .filter(Boolean) as { product: Product; qty: number; unitPrice: number }[];

  const total = cartItems.reduce((sum, item) => sum + item.qty * item.unitPrice, 0);
  const receivedVal = Number(cashReceived) || 0;
  const changeDue = paymentMethod === "cash" && receivedVal > total ? receivedVal - total : 0;

  const updateQty = (productId: string, delta: number) => {
    setCart((prev) => {
      const next = (prev[productId] || 0) + delta;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      }
      return { ...prev, [productId]: next };
    });
  };

  const handleCheckout = () => {
    if (cartItems.length === 0) return;
    const ref = `REC-${Date.now().toString().slice(-6)}`;
    const nowStr = new Date().toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" });

    onCompleteSale({
      items: cartItems,
      total,
      paymentMethod,
      pricingMode,
      customerNote,
      mobileReference: mobileRef,
    });

    const receipt: ThermalReceiptData = {
      docType: "pos_receipt",
      reference: ref,
      organizationName: state.organization.name,
      organizationAddress: state.organization.address,
      organizationPhone: state.organization.phone,
      dateTime: nowStr,
      actorName: currentUserName,
      customerName: customerNote.trim() || undefined,
      customerPhone: customerPhone.trim() || undefined,
      items: cartItems.map((i) => ({
        name: i.product.name,
        qty: i.qty,
        unitPrice: i.unitPrice,
      })),
      totalAmount: total,
      paidAmount: paymentMethod === "cash" && receivedVal > 0 ? receivedVal : total,
      changeDue,
      paymentMethod,
      paymentRef: mobileRef.trim() || undefined,
      currency,
    };

    setLastReceipt(receipt);
    setCart({});
    setCashReceived("");
    setMobileRef("");
    setCustomerNote("");
    setCustomerPhone("");
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      <div className="space-y-4 xl:col-span-7">
        <div className="bakery-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8F7C70]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Rechercher pain, pâtisserie, pack, code SKU..."
                className="input-warm w-full py-2 pl-9 pr-3 text-sm"
              />
            </div>

            <div className="flex rounded-xl bg-[#F2EBE0] p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setPricingMode("retail")}
                className={`rounded-lg px-3 py-1.5 transition ${
                  pricingMode === "retail"
                    ? "bg-[#221611] text-white"
                    : "text-[#6C594E] hover:text-[#241813]"
                }`}
              >
                Tarif Détail
              </button>
              <button
                type="button"
                onClick={() => setPricingMode("distributor")}
                className={`rounded-lg px-3 py-1.5 transition ${
                  pricingMode === "distributor"
                    ? "bg-[#C07324] text-white"
                    : "text-[#6C594E] hover:text-[#241813]"
                }`}
              >
                Tarif Kiosque / Gros
              </button>
            </div>
          </div>

          <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  category === cat.id
                    ? "bg-[#221611] text-[#F2C382]"
                    : "bg-[#FAF6F0] text-[#6C594E] hover:bg-[#F2EBE0]"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProducts.map((product) => {
            const qtyInCart = cart[product.id] || 0;
            const price = pricingMode === "distributor" ? product.distributorPrice : product.retailPrice;
            const lowStock = product.stockQty <= product.minStockAlert;
            return (
              <button
                key={product.id}
                type="button"
                onClick={() => updateQty(product.id, 1)}
                className={`bakery-card bakery-card-interactive relative flex flex-col justify-between p-4 text-left ${
                  qtyInCart > 0 ? "ring-2 ring-[#C07324]" : ""
                }`}
              >
                {qtyInCart > 0 && (
                  <span className="absolute right-3 top-3 flex h-6 min-w-6 items-center justify-center rounded-full bg-[#C07324] px-1.5 text-xs font-bold text-white">
                    {qtyInCart}
                  </span>
                )}
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono-code text-[10px] text-[#8F7C70]">{product.sku}</span>
                    {product.isPromo && (
                      <span className="rounded bg-[#FDF3E4] px-1.5 py-0.5 text-[10px] font-semibold text-[#C07324]">
                        {product.promoLabel || "Offre"}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1 pr-6 text-sm font-semibold text-[#241813]">{product.name}</h3>
                </div>

                <div className="mt-4 flex items-end justify-between">
                  <p className="font-display text-base font-bold text-[#C07324]">
                    {formatMoney(price, currency)}
                  </p>
                  <span className={`text-[11px] font-medium ${lowStock ? "text-[#A64123]" : "text-[#6C594E]"}`}>
                    Stock : {product.stockQty}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="xl:col-span-5">
        <div className="bakery-card sticky top-4 flex flex-col p-5">
          <div className="mb-4 flex items-center justify-between border-b border-[#EAE0D5] pb-3">
            <div className="flex items-center gap-2">
              <ShoppingCart className="h-5 w-5 text-[#C07324]" />
              <h2 className="font-display text-lg font-semibold text-[#241813]">Ticket de Caisse</h2>
            </div>
            {cartItems.length > 0 && (
              <button
                type="button"
                onClick={() => setCart({})}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#A64123] hover:underline"
              >
                <Trash2 className="h-3.5 w-3.5" /> Vider
              </button>
            )}
          </div>

          {cartItems.length === 0 ? (
            <div className="rounded-xl bg-[#FAF6F0] px-4 py-8 text-center text-sm text-[#6C594E]">
              Touchez un produit à gauche pour composer la vente.
            </div>
          ) : (
            <div className="max-h-60 space-y-2.5 overflow-y-auto pr-1">
              {cartItems.map(({ product, qty, unitPrice }) => (
                <div
                  key={product.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#EAE0D5] bg-[#FAF6F0]/60 px-3 py-2"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[#241813]">{product.name}</p>
                    <p className="text-xs text-[#6C594E]">
                      {formatMoney(unitPrice, currency)} × {qty}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateQty(product.id, -1)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#D7C9B8] bg-white hover:bg-[#F2EBE0]"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-6 text-center text-sm font-bold">{qty}</span>
                    <button
                      type="button"
                      onClick={() => updateQty(product.id, 1)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#D7C9B8] bg-white hover:bg-[#F2EBE0]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-4 border-t border-[#EAE0D5] pt-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#6C594E]">
              Mode d&apos;encaissement (Mobile Money &amp; Cash)
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {POS_PAYMENT_METHODS.map((pm) => {
                const active = paymentMethod === pm.id;
                return (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => setPaymentMethod(pm.id)}
                    className={`flex flex-col items-start rounded-xl border px-3 py-2 text-left transition ${
                      active
                        ? "border-[#C07324] bg-[#FDF3E4] text-[#241813]"
                        : "border-[#E8DFD3] bg-white text-[#6C594E] hover:bg-[#FAF6F0]"
                    }`}
                  >
                    <span className="flex items-center gap-1 text-xs font-semibold">
                      {pm.id === "cash" ? (
                        <Banknote className="h-3.5 w-3.5 text-[#25694A]" />
                      ) : pm.id === "virement" ? (
                        <Building2 className="h-3.5 w-3.5 text-[#221611]" />
                      ) : (
                        <Smartphone className="h-3.5 w-3.5 text-[#C07324]" />
                      )}
                      {pm.label}
                    </span>
                    <span className="text-[10px] text-[#8F7C70]">{pm.badge}</span>
                  </button>
                );
              })}
            </div>

            {paymentMethod === "cash" ? (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-medium text-[#6C594E]">Montant reçu (FCFA)</label>
                  <input
                    type="number"
                    min="0"
                    value={cashReceived}
                    onChange={(e) => setCashReceived(e.target.value)}
                    placeholder={String(total || 0)}
                    className="input-warm mt-1 w-full px-3 py-2 text-sm"
                  />
                </div>
                <div className="rounded-xl bg-[#FAF6F0] px-3 py-2">
                  <span className="text-[11px] text-[#6C594E]">Monnaie à rendre</span>
                  <p className="font-mono-code mt-0.5 text-sm font-bold text-[#25694A]">
                    {formatMoney(changeDue, currency)}
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-3">
                <label className="text-[11px] font-medium text-[#6C594E]">
                  Référence transaction ({PAYMENT_LABELS[paymentMethod]})
                </label>
                <input
                  type="text"
                  value={mobileRef}
                  onChange={(e) => setMobileRef(e.target.value)}
                  placeholder="Ex: WAV-98231 / OM-7721..."
                  className="input-warm font-mono-code mt-1 w-full px-3 py-2 text-sm"
                />
              </div>
            )}

            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                type="text"
                value={customerNote}
                onChange={(e) => setCustomerNote(e.target.value)}
                placeholder="Nom client (optionnel)"
                className="input-warm w-full px-3 py-2 text-xs"
              />
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="WhatsApp client (ex: +225...)"
                className="input-warm w-full px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="mt-4 rounded-xl bg-[#221611] p-4 text-white">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#D8C7B8]">Total à encaisser</span>
              <span className="font-display text-2xl font-bold text-[#F2C382]">
                {formatMoney(total, currency)}
              </span>
            </div>
            <button
              type="button"
              disabled={cartItems.length === 0}
              onClick={handleCheckout}
              className="btn-primary mt-3 flex w-full items-center justify-center gap-2 py-3 text-sm disabled:opacity-40"
            >
              <CheckCircle2 className="h-4 w-4" />
              Valider &amp; Encaisser ({PAYMENT_LABELS[paymentMethod]})
            </button>
          </div>

          {lastReceipt && (
            <div className="mt-3 rounded-xl border border-[#25694A]/30 bg-[#EAF5EF] p-3.5 text-xs text-[#1E523A]">
              <div className="flex items-center justify-between gap-2 font-semibold">
                <span>Reçu {lastReceipt.reference} enregistré !</span>
                <span>{formatMoney(lastReceipt.totalAmount, currency)}</span>
              </div>
              <p className="mt-1 opacity-90">
                Stock et comptabilité mis à jour ({lastReceipt.paymentMethod ? PAYMENT_LABELS[lastReceipt.paymentMethod] : ""}).
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setReceiptModalData(lastReceipt)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#221611] px-3 py-1.5 text-[11px] font-semibold text-[#F2C382] hover:bg-[#2E1F18]"
                >
                  <Printer className="h-3.5 w-3.5" /> Ticket Thermique 58/80mm
                </button>
                <a
                  href={buildWhatsAppUrl(lastReceipt)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#25694A] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#1D543B]"
                >
                  <MessageCircle className="h-3.5 w-3.5" /> Envoyer WhatsApp
                </a>
              </div>
            </div>
          )}
        </div>
      </div>

      <ThermalReceiptModal
        data={receiptModalData}
        onClose={() => setReceiptModalData(null)}
      />
    </div>
  );
}

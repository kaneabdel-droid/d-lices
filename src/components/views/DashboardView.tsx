"use client";

import {
  AlertTriangle,
  ArrowUpRight,
  Bluetooth,
  Cake,
  Cloud,
  Coins,
  Package,
  QrCode,
  Recycle,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Store,
  Truck,
} from "lucide-react";
import type { BakeryAppState, NavTab } from "@/lib/types";
import { formatMoney, PAYMENT_LABELS } from "@/lib/demo-store";

interface DashboardViewProps {
  state: BakeryAppState;
  onNavigate: (tab: NavTab) => void;
}

const WEEKLY_SERIES = [
  { day: "Lun", sales: 385, expenses: 190 },
  { day: "Mar", sales: 410, expenses: 215 },
  { day: "Mer", sales: 465, expenses: 205 },
  { day: "Jeu", sales: 440, expenses: 230 },
  { day: "Ven", sales: 525, expenses: 240 },
  { day: "Sam", sales: 640, expenses: 290 },
  { day: "Dim", sales: 518, expenses: 196 },
];

export default function DashboardView({ state, onNavigate }: DashboardViewProps) {
  const { currency } = state.organization;

  const totalIncome = state.accounting
    .filter((a) => a.entryType === "income")
    .reduce((sum, a) => sum + a.amount, 0);
  const totalExpenses = state.accounting
    .filter((a) => a.entryType === "expense")
    .reduce((sum, a) => sum + a.amount, 0);
  const netResult = totalIncome - totalExpenses;

  const mobileMoneyTotal = state.accounting
    .filter(
      (a) =>
        a.entryType === "income" &&
        ["wave", "orange_money", "mtn_momo", "moov_money"].includes(a.paymentMethod)
    )
    .reduce((sum, a) => sum + a.amount, 0);

  const cashTotal = state.accounting
    .filter((a) => a.entryType === "income" && a.paymentMethod === "cash")
    .reduce((sum, a) => sum + a.amount, 0);

  const lowInputs = state.inputs.filter((i) => i.stockQty <= i.minThreshold);
  const lowProducts = state.products.filter((p) => p.stockQty <= p.minStockAlert);
  const upcomingCeremonies = state.orders.filter(
    (o) => o.orderType === "ceremony" && o.status !== "delivered" && o.status !== "cancelled"
  );
  const activeDeliveries = state.deliveries.filter(
    (d) => d.status === "preparing" || d.status === "on_route"
  );
  const bulkRecovered = state.returns.reduce((s, r) => s + r.resaleRevenue, 0);
  const activeSeats = state.license.devices.filter((d) => !d.isRevoked).length;

  const maxBar = Math.max(...WEEKLY_SERIES.map((d) => d.sales));

  return (
    <div className="space-y-6">
      {/* Bannière Éditoriale Réaliste Boulangerie */}
      <section className="relative overflow-hidden rounded-2xl border border-[#2E1F18] bg-[#221611] text-white shadow-lg">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="relative z-10 flex flex-col justify-between p-6 sm:p-7 lg:col-span-7">
            <div>
              <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-medium text-[#E9C186]">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#7FD3A8]" />
                  Licence {state.license.tierCode.toUpperCase()} Illimitée · {activeSeats}/{state.license.maxDevices} postes
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] text-[#F2EBE0]">
                  <Cloud className="h-3 w-3 text-[#7FD3A8]" /> Cloud Entreprise + QR/BT
                </span>
              </div>
              <h1 className="font-display text-2xl font-semibold leading-tight text-white sm:text-3xl">
                {state.organization.name}
              </h1>
              <p className="mt-1.5 max-w-xl text-sm text-[#D8C7B8]">
                {state.organization.slogan} — Pilotage autonome du fournil, caisse Mobile Money &amp; Cash, synchronisation Cloud privé et transfert local QR &amp; Bluetooth.
              </p>
            </div>

            <div className="mt-5 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate("pos")}
                className="btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-sm"
              >
                <ShoppingBag className="h-4 w-4" />
                Ouvrir la Caisse (POS)
              </button>
              <button
                type="button"
                onClick={() => onNavigate("production")}
                className="inline-flex items-center gap-2 rounded-xl border border-[#C07324]/50 bg-[#C07324]/20 px-4 py-2.5 text-sm font-semibold text-[#F2C382] transition hover:bg-[#C07324]/30"
              >
                <Package className="h-4 w-4" />
                Fournées &amp; Recettes ({state.productionBatches.length})
              </button>
              <button
                type="button"
                onClick={() => onNavigate("sync")}
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/15"
              >
                <QrCode className="h-4 w-4 text-[#E9C186]" />
                <Bluetooth className="h-4 w-4 text-[#7FD3A8]" />
                Synchro Cloud / QR / BT
              </button>
              <button
                type="button"
                onClick={() => onNavigate("orders")}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-transparent px-3.5 py-2.5 text-sm font-medium text-[#E8DFD3] transition hover:bg-white/10"
              >
                <Cake className="h-4 w-4 text-[#E9C186]" />
                Cérémonies ({upcomingCeremonies.length})
              </button>
            </div>
          </div>

          <div className="relative hidden min-h-[220px] lg:col-span-5 lg:block">
            <img
              src="/images/bakery-hero.jpg"
              alt="Comptoir artisanal boulangerie et pâtisserie D-lices"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#221611] via-[#221611]/30 to-transparent" />
          </div>
        </div>
      </section>

      {/* 4 Indicateurs Clés */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="bakery-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#6C594E]">
              Recettes Cumulées
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FDF3E4] text-[#C07324]">
              <Coins className="h-4 w-4" />
            </span>
          </div>
          <p className="font-display mt-3 text-2xl font-bold text-[#241813]">
            {formatMoney(totalIncome, currency)}
          </p>
          <p className="mt-1.5 text-xs font-medium text-[#25694A]">
            Solde net : {formatMoney(netResult, currency)}
          </p>
        </div>

        <div className="bakery-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#6C594E]">
              Mobile Money vs Cash
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF5EF] text-[#25694A]">
              <Smartphone className="h-4 w-4" />
            </span>
          </div>
          <p className="font-display mt-3 text-2xl font-bold text-[#241813]">
            {formatMoney(mobileMoneyTotal, currency)}
          </p>
          <p className="mt-1.5 text-xs text-[#6C594E]">
            Cash en caisse : <strong className="text-[#241813]">{formatMoney(cashTotal, currency)}</strong>
          </p>
        </div>

        <div className="bakery-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#6C594E]">
              Kiosques &amp; Livraisons
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F2EBE0] text-[#221611]">
              <Truck className="h-4 w-4" />
            </span>
          </div>
          <p className="font-display mt-3 text-2xl font-bold text-[#241813]">
            {state.distributors.length} points · {activeDeliveries.length} tournées
          </p>
          <p className="mt-1.5 text-xs text-[#6C594E]">
            Créances kiosques :{" "}
            <strong className="text-[#A64123]">
              {formatMoney(
                state.distributors.reduce((s, d) => s + d.balanceDue, 0),
                currency
              )}
            </strong>
          </p>
        </div>

        <div className="bakery-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#6C594E]">
              Récupération Retours (Sacs)
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF5EF] text-[#25694A]">
              <Recycle className="h-4 w-4" />
            </span>
          </div>
          <p className="font-display mt-3 text-2xl font-bold text-[#241813]">
            {formatMoney(bulkRecovered, currency)}
          </p>
          <p className="mt-1.5 text-xs text-[#6C594E]">
            {state.returns.reduce((s, r) => s + r.sackCount, 0)} sacs valorisés (pain sec &amp; chapelure)
          </p>
        </div>
      </section>

      {/* Graphique Ultra-Léger SVG + Alertes Intrants / Stock */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="bakery-card p-5 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#241813]">
                Activité Hebdomadaire (Ventes vs Dépenses)
              </h2>
              <p className="text-xs text-[#6C594E]">En milliers de FCFA · Rendu SVG natif ultra-léger</p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5 text-[#241813]">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#C07324]" /> Ventes
              </span>
              <span className="flex items-center gap-1.5 text-[#6C594E]">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#221611]" /> Dépenses
              </span>
            </div>
          </div>

          <div className="w-full overflow-x-auto">
            <svg viewBox="0 0 560 205" className="h-52 w-full min-w-[380px]">
              {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
                const y = 170 - ratio * 145;
                return (
                  <g key={idx}>
                    <line
                      x1="36"
                      x2="545"
                      y1={y}
                      y2={y}
                      stroke="#EAE0D5"
                      strokeDasharray={idx === 0 ? "0" : "3 3"}
                    />
                    <text x="30" y={y + 4} textAnchor="end" fontSize="10" fill="#8F7C70">
                      {Math.round(maxBar * ratio)}k
                    </text>
                  </g>
                );
              })}

              {WEEKLY_SERIES.map((item, idx) => {
                const groupX = 56 + idx * 70;
                const salesH = (item.sales / maxBar) * 145;
                const expH = (item.expenses / maxBar) * 145;
                return (
                  <g key={item.day}>
                    <rect x={groupX} y={170 - salesH} width="20" height={salesH} rx="5" fill="#C07324" />
                    <rect
                      x={groupX + 24}
                      y={170 - expH}
                      width="16"
                      height={expH}
                      rx="5"
                      fill="#221611"
                      opacity="0.82"
                    />
                    <text
                      x={groupX + 20}
                      y="190"
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="600"
                      fill="#6C594E"
                    >
                      {item.day}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        <div className="bakery-card flex flex-col justify-between p-5 lg:col-span-5">
          <div>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#241813]">
                  Alertes Stock &amp; Intrants
                </h2>
                <p className="text-xs text-[#6C594E]">
                  {lowInputs.length} intrants &amp; {lowProducts.length} produits sous le seuil
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("inventory")}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#C07324] hover:underline"
              >
                Gérer <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="space-y-2.5">
              {lowInputs.map((inp) => (
                <div
                  key={inp.id}
                  className="flex items-center justify-between rounded-xl border border-[#A64123]/25 bg-[#FEF6F3] px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-[#A64123]" />
                    <div>
                      <p className="text-sm font-semibold text-[#241813]">{inp.name}</p>
                      <p className="text-xs text-[#6C594E]">Fournisseur : {inp.supplierName}</p>
                    </div>
                  </div>
                  <span className="font-mono-code rounded-lg bg-[#A64123] px-2.5 py-1 text-xs font-semibold text-white">
                    {inp.stockQty} / {inp.minThreshold} {inp.unit}
                  </span>
                </div>
              ))}

              {lowProducts.map((prod) => (
                <div
                  key={prod.id}
                  className="flex items-center justify-between rounded-xl border border-[#C07324]/30 bg-[#FDF3E4] px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <Package className="h-4 w-4 shrink-0 text-[#C07324]" />
                    <div>
                      <p className="text-sm font-semibold text-[#241813]">{prod.name}</p>
                      <p className="text-xs text-[#6C594E]">Produit fini · Alerte fournée</p>
                    </div>
                  </div>
                  <span className="font-mono-code rounded-lg bg-[#C07324] px-2.5 py-1 text-xs font-semibold text-white">
                    {prod.stockQty} restants
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between rounded-xl bg-[#FAF6F0] px-3.5 py-2.5 text-xs text-[#6C594E]">
            <span>Dernier encaissement :</span>
            <span className="font-semibold text-[#241813]">
              {state.accounting[0]
                ? `${formatMoney(state.accounting[0].amount, currency)} (${PAYMENT_LABELS[state.accounting[0].paymentMethod]})`
                : "—"}
            </span>
          </div>
        </div>
      </section>

      {/* Cérémonies & Distributeurs */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="bakery-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#241813]">
              Agenda Cérémonies &amp; Commandes Spéciales
            </h2>
            <button
              type="button"
              onClick={() => onNavigate("orders")}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#C07324] hover:underline"
            >
              Tout voir <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="space-y-3">
            {upcomingCeremonies.map((ord) => {
              const balance = Math.max(0, ord.totalAmount - ord.depositPaid);
              return (
                <div
                  key={ord.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E8DFD3] bg-[#FAF6F0]/60 p-3.5"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-[#221611] px-2 py-0.5 text-[11px] font-semibold uppercase text-[#E9C186]">
                        {ord.ceremonyType || "Cérémonie"}
                      </span>
                      <span className="text-sm font-semibold text-[#241813]">{ord.customerName}</span>
                    </div>
                    <p className="mt-1 text-xs text-[#6C594E]">
                      Événement le <strong>{ord.eventDate}</strong> · {ord.guestCount || "—"} invités
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-[#241813]">
                      {formatMoney(ord.totalAmount, currency)}
                    </p>
                    <p className="text-xs text-[#A64123]">Reste : {formatMoney(balance, currency)}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bakery-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#241813]">
              Réseau Distributeurs (Kiosques &amp; Boutiques)
            </h2>
            <button
              type="button"
              onClick={() => onNavigate("distributors")}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#C07324] hover:underline"
            >
              Gérer <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="space-y-3">
            {state.distributors.map((dist) => (
              <div
                key={dist.id}
                className="flex items-center justify-between rounded-xl border border-[#E8DFD3] bg-white p-3.5"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FDF3E4] text-[#C07324]">
                    <Store className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#241813]">{dist.name}</p>
                    <p className="text-xs text-[#6C594E]">
                      Livré : {dist.deliveredToday}/{dist.dailyQuota} · Retours : {dist.returnedToday}
                    </p>
                  </div>
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                    dist.balanceDue > 0
                      ? "bg-[#FEF2EE] text-[#A64123]"
                      : "bg-[#EAF5EF] text-[#25694A]"
                  }`}
                >
                  {dist.balanceDue > 0 ? formatMoney(dist.balanceDue, currency) : "Soldé"}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

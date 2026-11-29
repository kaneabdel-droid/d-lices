"use client";

import { useState } from "react";
import { Banknote, PackageCheck, Plus, Recycle, Scale } from "lucide-react";
import type { BakeryAppState, BulkReturnBatch, PaymentMethod } from "@/lib/types";
import { formatMoney, PAYMENT_LABELS } from "@/lib/demo-store";

interface ReturnsBulkViewProps {
  state: BakeryAppState;
  onAddReturnBatch: (batch: Omit<BulkReturnBatch, "id" | "recordedAt">) => void;
  onSellBulkBatch: (batchId: string, buyerName: string, method: PaymentMethod) => void;
}

const BULK_CATEGORY_LABEL: Record<BulkReturnBatch["bulkCategory"], string> = {
  pain_sec_sac: "Pain sec en sac (Vrac)",
  chapelure_vrac: "Chapelure artisanale en sac",
  alimentation_betail: "Alimentation bétail / élevage (Sac)",
  patisserie_veille: "Lots pâtisserie de la veille",
};

export default function ReturnsBulkView({
  state,
  onAddReturnBatch,
  onSellBulkBatch,
}: ReturnsBulkViewProps) {
  const { currency } = state.organization;
  const [showForm, setShowForm] = useState(false);

  const [sourceType, setSourceType] = useState<BulkReturnBatch["sourceType"]>("kiosque");
  const [sourceName, setSourceName] = useState("");
  const [returnedUnits, setReturnedUnits] = useState("40");
  const [originalValue, setOriginalValue] = useState("8000");
  const [bulkCategory, setBulkCategory] = useState<BulkReturnBatch["bulkCategory"]>("pain_sec_sac");
  const [sackCount, setSackCount] = useState("2");
  const [weightKg, setWeightKg] = useState("28");
  const [pricePerSack, setPricePerSack] = useState("2500");

  const [sellBuyer, setSellBuyer] = useState<Record<string, string>>({});
  const [sellMethod, setSellMethod] = useState<Record<string, PaymentMethod>>({});

  const totalOriginalLoss = state.returns.reduce((s, r) => s + r.originalValue, 0);
  const totalRecovered = state.returns.reduce((s, r) => s + r.resaleRevenue, 0);
  const recoveryRate = totalOriginalLoss > 0 ? Math.round((totalRecovered / totalOriginalLoss) * 100) : 0;
  const sacksInStock = state.returns
    .filter((r) => r.status === "in_stock")
    .reduce((s, r) => s + r.sackCount, 0);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    onAddReturnBatch({
      sourceType,
      sourceName: sourceName.trim() || "Kiosque / Comptoir",
      returnedUnits: Number(returnedUnits) || 0,
      originalValue: Number(originalValue) || 0,
      bulkCategory,
      sackCount: Number(sackCount) || 1,
      weightKg: Number(weightKg) || 15,
      pricePerSack: Number(pricePerSack) || 2000,
      resaleRevenue: 0,
      status: "in_stock",
    });
    setSourceName("");
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#241813]">
            Retours Invendus &amp; Revente en Vrac par Sac
          </h1>
          <p className="text-sm text-[#6C594E]">
            Transformez vos retours de kiosques, boutiques et comptoir en revenus récupérés (sacs de pain sec, chapelure, élevage).
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="btn-primary inline-flex items-center gap-1.5 px-4 py-2.5 text-xs"
        >
          <Plus className="h-4 w-4" /> Enregistrer un retour / sac vrac
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="bakery-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase text-[#6C594E]">Valeur Retours Bruts</span>
            <Recycle className="h-4 w-4 text-[#A64123]" />
          </div>
          <p className="font-display mt-2 text-2xl font-bold text-[#241813]">
            {formatMoney(totalOriginalLoss, currency)}
          </p>
          <p className="mt-1 text-xs text-[#6C594E]">
            {state.returns.reduce((s, r) => s + r.returnedUnits, 0)} pièces invendues tracées
          </p>
        </div>

        <div className="bakery-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase text-[#6C594E]">Recettes Revente en Sac</span>
            <Banknote className="h-4 w-4 text-[#25694A]" />
          </div>
          <p className="font-display mt-2 text-2xl font-bold text-[#25694A]">
            {formatMoney(totalRecovered, currency)}
          </p>
          <p className="mt-1 text-xs text-[#6C594E]">
            Taux de récupération financière : <strong>{recoveryRate}%</strong>
          </p>
        </div>

        <div className="bakery-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase text-[#6C594E]">Sacs Vrac Disponibles</span>
            <Scale className="h-4 w-4 text-[#C07324]" />
          </div>
          <p className="font-display mt-2 text-2xl font-bold text-[#241813]">{sacksInStock} sacs</p>
          <p className="mt-1 text-xs text-[#6C594E]">Prêts à être vendus en gros / vrac</p>
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="bakery-card grid grid-cols-1 gap-4 p-5 sm:grid-cols-4">
          <div>
            <label className="text-xs font-semibold text-[#6C594E]">Origine</label>
            <select
              value={sourceType}
              onChange={(e) => setSourceType(e.target.value as BulkReturnBatch["sourceType"])}
              className="input-warm mt-1 w-full px-3 py-2 text-sm"
            >
              <option value="kiosque">Kiosque</option>
              <option value="boutique">Boutique Dépôt</option>
              <option value="caisse">Comptoir Principal</option>
              <option value="livraison">Tournée Livraison</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-semibold text-[#6C594E]">Source</label>
            <input
              type="text"
              required
              value={sourceName}
              onChange={(e) => setSourceName(e.target.value)}
              className="input-warm mt-1 w-full px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#6C594E]">Destination Vrac</label>
            <select
              value={bulkCategory}
              onChange={(e) => setBulkCategory(e.target.value as BulkReturnBatch["bulkCategory"])}
              className="input-warm mt-1 w-full px-3 py-2 text-sm"
            >
              <option value="pain_sec_sac">Pain sec en sac</option>
              <option value="chapelure_vrac">Chapelure en sac</option>
              <option value="alimentation_betail">Alimentation bétail</option>
              <option value="patisserie_veille">Lots pâtisserie veille</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-[#6C594E]">Pièces retournées</label>
            <input
              type="number"
              value={returnedUnits}
              onChange={(e) => setReturnedUnits(e.target.value)}
              className="input-warm mt-1 w-full px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#6C594E]">Valeur initiale</label>
            <input
              type="number"
              value={originalValue}
              onChange={(e) => setOriginalValue(e.target.value)}
              className="input-warm mt-1 w-full px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#6C594E]">Sacs &amp; Poids (kg)</label>
            <div className="mt-1 grid grid-cols-2 gap-2">
              <input
                type="number"
                value={sackCount}
                onChange={(e) => setSackCount(e.target.value)}
                className="input-warm w-full px-2.5 py-2 text-sm"
              />
              <input
                type="number"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className="input-warm w-full px-2.5 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-[#6C594E]">Prix / sac</label>
            <input
              type="number"
              value={pricePerSack}
              onChange={(e) => setPricePerSack(e.target.value)}
              className="input-warm mt-1 w-full px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 sm:col-span-4">
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary px-4 py-2 text-xs">
              Annuler
            </button>
            <button type="submit" className="btn-primary px-5 py-2 text-xs">
              Conditionner en sac vrac
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {state.returns.map((batch) => {
          const potentialRevenue = batch.sackCount * batch.pricePerSack;
          return (
            <div key={batch.id} className="bakery-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-md bg-[#F2EBE0] px-2.5 py-0.5 text-xs font-semibold text-[#241813]">
                  {BULK_CATEGORY_LABEL[batch.bulkCategory]}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    batch.status === "sold"
                      ? "bg-[#EAF5EF] text-[#25694A]"
                      : "bg-[#FDF3E4] text-[#C07324]"
                  }`}
                >
                  {batch.status === "sold" ? "Vendu & Encaissé" : "En stock vrac"}
                </span>
              </div>

              <h3 className="mt-2 font-semibold text-[#241813]">{batch.sourceName}</h3>
              <p className="text-xs text-[#6C594E]">
                {batch.returnedUnits} invendus ({formatMoney(batch.originalValue, currency)}) →{" "}
                <strong>
                  {batch.sackCount} sacs ({batch.weightKg} kg)
                </strong>{" "}
                à {formatMoney(batch.pricePerSack, currency)} / sac
              </p>

              {batch.status === "sold" ? (
                <div className="mt-4 flex items-center justify-between rounded-xl bg-[#EAF5EF] px-3.5 py-2.5 text-xs text-[#1E523A]">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <PackageCheck className="h-4 w-4" />
                    Acheteur : <strong>{batch.buyerName}</strong>
                    {batch.paymentMethod ? ` (${PAYMENT_LABELS[batch.paymentMethod]})` : ""}
                  </span>
                  <strong className="font-mono-code text-sm">
                    +{formatMoney(batch.resaleRevenue, currency)}
                  </strong>
                </div>
              ) : (
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#F2EBE0] pt-3">
                  <input
                    type="text"
                    value={sellBuyer[batch.id] || ""}
                    onChange={(e) => setSellBuyer((p) => ({ ...p, [batch.id]: e.target.value }))}
                    placeholder="Nom acheteur (éleveur, maquis...)"
                    className="input-warm flex-1 min-w-[160px] px-3 py-1.5 text-xs"
                  />
                  <select
                    value={sellMethod[batch.id] || "cash"}
                    onChange={(e) =>
                      setSellMethod((p) => ({ ...p, [batch.id]: e.target.value as PaymentMethod }))
                    }
                    className="input-warm px-2.5 py-1.5 text-xs"
                  >
                    <option value="cash">Cash</option>
                    <option value="wave">Wave</option>
                    <option value="orange_money">Orange Money</option>
                    <option value="mtn_momo">MTN MoMo</option>
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      onSellBulkBatch(
                        batch.id,
                        sellBuyer[batch.id]?.trim() || "Client Vrac Comptoir",
                        sellMethod[batch.id] || "cash"
                      )
                    }
                    className="btn-primary px-3.5 py-1.5 text-xs"
                  >
                    Vendre ({formatMoney(potentialRevenue, currency)})
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

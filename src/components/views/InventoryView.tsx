"use client";

import { useState } from "react";
import { AlertTriangle, Package, Plus, Wheat, Minus } from "lucide-react";
import type { BakeryAppState, Product, RawInput } from "@/lib/types";
import { formatMoney } from "@/lib/demo-store";

interface InventoryViewProps {
  state: BakeryAppState;
  onAdjustProductStock: (id: string, delta: number) => void;
  onAddProduct: (product: Omit<Product, "id">) => void;
  onAdjustInputStock: (id: string, delta: number) => void;
  onAddInput: (input: Omit<RawInput, "id">) => void;
}

export default function InventoryView({
  state,
  onAdjustProductStock,
  onAddProduct,
  onAdjustInputStock,
  onAddInput,
}: InventoryViewProps) {
  const { currency } = state.organization;
  const [subTab, setSubTab] = useState<"products" | "inputs">("products");
  const [showAddForm, setShowAddForm] = useState(false);

  const [pName, setPName] = useState("");
  const [pCat, setPCat] = useState<Product["category"]>("boulangerie");
  const [pRetail, setPRetail] = useState("500");
  const [pDist, setPDist] = useState("400");
  const [pCost, setPCost] = useState("220");
  const [pStock, setPStock] = useState("50");
  const [pPromo, setPPromo] = useState("");

  const [iName, setIName] = useState("");
  const [iCat, setICat] = useState<RawInput["category"]>("farine");
  const [iUnit, setIUnit] = useState("kg");
  const [iStock, setIStock] = useState("25");
  const [iMin, setIMin] = useState("15");
  const [iCost, setICost] = useState("1200");
  const [iSupplier, setISupplier] = useState("");

  const handleCreateProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim()) return;
    onAddProduct({
      sku: `${pCat.slice(0, 3).toUpperCase()}-${String(state.products.length + 1).padStart(3, "0")}`,
      name: pName.trim(),
      category: pCat,
      unit: pCat === "pack_offre" ? "pack" : pCat === "service" ? "prestation" : "pièce",
      retailPrice: Number(pRetail) || 0,
      distributorPrice: Number(pDist) || 0,
      costPrice: Number(pCost) || 0,
      stockQty: Number(pStock) || 0,
      minStockAlert: 10,
      isPromo: Boolean(pPromo.trim()),
      promoLabel: pPromo.trim() || undefined,
    });
    setPName("");
    setPPromo("");
    setShowAddForm(false);
  };

  const handleCreateInput = (e: React.FormEvent) => {
    e.preventDefault();
    if (!iName.trim()) return;
    onAddInput({
      name: iName.trim(),
      category: iCat,
      unit: iUnit.trim() || "kg",
      stockQty: Number(iStock) || 0,
      minThreshold: Number(iMin) || 10,
      unitCost: Number(iCost) || 0,
      supplierName: iSupplier.trim() || "Fournisseur Local",
      lastRestockDate: new Date().toISOString().slice(0, 10),
    });
    setIName("");
    setISupplier("");
    setShowAddForm(false);
  };

  const totalInputValuation = state.inputs.reduce((s, i) => s + i.stockQty * i.unitCost, 0);

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl border border-[#E8DFD3] bg-[#221611] text-white">
        <div className="grid grid-cols-1 md:grid-cols-12">
          <div className="p-6 md:col-span-7">
            <h1 className="font-display text-2xl font-semibold">
              Stock, Offres Produits &amp; Intrants du Fournil
            </h1>
            <p className="mt-1.5 text-sm text-[#D8C7B8]">
              Pilotez en temps réel vos fournées, offres packs, services traiteur, sacs de farine, levure, beurre et emballages avec alertes automatiques.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <div className="flex rounded-xl bg-white/10 p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setSubTab("products");
                    setShowAddForm(false);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 transition ${
                    subTab === "products" ? "bg-[#C07324] text-white" : "text-[#E8DFD3] hover:text-white"
                  }`}
                >
                  <Package className="h-3.5 w-3.5" />
                  Produits &amp; Offres ({state.products.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSubTab("inputs");
                    setShowAddForm(false);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 transition ${
                    subTab === "inputs" ? "bg-[#C07324] text-white" : "text-[#E8DFD3] hover:text-white"
                  }`}
                >
                  <Wheat className="h-3.5 w-3.5" />
                  Intrants &amp; Matières ({state.inputs.length})
                </button>
              </div>
              <button
                type="button"
                onClick={() => setShowAddForm((v) => !v)}
                className="btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                {subTab === "products" ? "Nouveau Produit / Offre" : "Nouvel Intrant"}
              </button>
            </div>
          </div>
          <div className="relative hidden md:col-span-5 md:block">
            <img
              src="/images/bakery-inputs.jpg"
              alt="Sacs de farine, beurre, oeufs et intrants boulangerie"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#221611] via-[#221611]/35 to-transparent" />
          </div>
        </div>
      </div>

      {showAddForm && subTab === "products" && (
        <form onSubmit={handleCreateProduct} className="bakery-card grid grid-cols-1 gap-4 p-5 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="text-xs font-semibold text-[#6C594E]">Nom du produit, pack ou service</label>
            <input
              type="text"
              required
              value={pName}
              onChange={(e) => setPName(e.target.value)}
              placeholder="Ex: Brioche Mousseline / Pack Pause Café 10 pers."
              className="input-warm mt-1 w-full px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#6C594E]">Catégorie</label>
            <select
              value={pCat}
              onChange={(e) => setPCat(e.target.value as Product["category"])}
              className="input-warm mt-1 w-full px-3 py-2 text-sm"
            >
              <option value="boulangerie">Boulangerie</option>
              <option value="viennoiserie">Viennoiserie</option>
              <option value="patisserie">Pâtisserie</option>
              <option value="pack_offre">Pack / Offre Promo</option>
              <option value="service">Service / Traiteur</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-[#6C594E]">Prix Détail (FCFA)</label>
            <input
              type="number"
              required
              value={pRetail}
              onChange={(e) => setPRetail(e.target.value)}
              className="input-warm mt-1 w-full px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#6C594E]">Prix Kiosque / Distributeur</label>
            <input
              type="number"
              required
              value={pDist}
              onChange={(e) => setPDist(e.target.value)}
              className="input-warm mt-1 w-full px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#6C594E]">Coût de revient / Stock initial</label>
            <div className="mt-1 grid grid-cols-2 gap-2">
              <input
                type="number"
                value={pCost}
                onChange={(e) => setPCost(e.target.value)}
                placeholder="Coût"
                className="input-warm w-full px-2.5 py-2 text-sm"
              />
              <input
                type="number"
                value={pStock}
                onChange={(e) => setPStock(e.target.value)}
                placeholder="Stock"
                className="input-warm w-full px-2.5 py-2 text-sm"
              />
            </div>
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-semibold text-[#6C594E]">Badge Offre / Promo (optionnel)</label>
            <input
              type="text"
              value={pPromo}
              onChange={(e) => setPPromo(e.target.value)}
              placeholder="Ex: Offre Matin -10%"
              className="input-warm mt-1 w-full px-3 py-2 text-sm"
            />
          </div>
          <div className="flex items-end justify-end gap-2">
            <button type="button" onClick={() => setShowAddForm(false)} className="btn-secondary px-4 py-2 text-xs">
              Annuler
            </button>
            <button type="submit" className="btn-primary px-4 py-2 text-xs">
              Enregistrer
            </button>
          </div>
        </form>
      )}

      {showAddForm && subTab === "inputs" && (
        <form onSubmit={handleCreateInput} className="bakery-card grid grid-cols-1 gap-4 p-5 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="text-xs font-semibold text-[#6C594E]">Nom de l&apos;intrant</label>
            <input
              type="text"
              required
              value={iName}
              onChange={(e) => setIName(e.target.value)}
              placeholder="Ex: Farine T65 Tradition (Sac 50 kg)"
              className="input-warm mt-1 w-full px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#6C594E]">Famille</label>
            <select
              value={iCat}
              onChange={(e) => setICat(e.target.value as RawInput["category"])}
              className="input-warm mt-1 w-full px-3 py-2 text-sm"
            >
              <option value="farine">Farine</option>
              <option value="matiere_grasse">Beurre / Huile</option>
              <option value="sucre_levure">Sucre / Levure / Sel</option>
              <option value="oeufs_lait">Œufs &amp; Produits laitiers</option>
              <option value="emballage">Emballages / Boîtes</option>
              <option value="autre">Autre intrant</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-[#6C594E]">Stock &amp; Unité</label>
            <div className="mt-1 grid grid-cols-2 gap-2">
              <input
                type="number"
                value={iStock}
                onChange={(e) => setIStock(e.target.value)}
                className="input-warm w-full px-2.5 py-2 text-sm"
              />
              <input
                type="text"
                value={iUnit}
                onChange={(e) => setIUnit(e.target.value)}
                className="input-warm w-full px-2.5 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-[#6C594E]">Seuil Alerte &amp; Coût Unitaire</label>
            <div className="mt-1 grid grid-cols-2 gap-2">
              <input
                type="number"
                value={iMin}
                onChange={(e) => setIMin(e.target.value)}
                className="input-warm w-full px-2.5 py-2 text-sm"
              />
              <input
                type="number"
                value={iCost}
                onChange={(e) => setICost(e.target.value)}
                className="input-warm w-full px-2.5 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-[#6C594E]">Fournisseur</label>
            <input
              type="text"
              value={iSupplier}
              onChange={(e) => setISupplier(e.target.value)}
              className="input-warm mt-1 w-full px-3 py-2 text-sm"
            />
          </div>
          <div className="flex items-end justify-end gap-2 sm:col-span-3">
            <button type="button" onClick={() => setShowAddForm(false)} className="btn-secondary px-4 py-2 text-xs">
              Annuler
            </button>
            <button type="submit" className="btn-primary px-4 py-2 text-xs">
              Ajouter l&apos;intrant
            </button>
          </div>
        </form>
      )}

      {subTab === "products" ? (
        <div className="bakery-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#EAE0D5] bg-[#FAF6F0] text-xs uppercase text-[#6C594E]">
                <tr>
                  <th className="px-4 py-3">Produit / Offre</th>
                  <th className="px-4 py-3">Tarif Détail</th>
                  <th className="px-4 py-3">Tarif Kiosque</th>
                  <th className="px-4 py-3">Marge Unit.</th>
                  <th className="px-4 py-3">Stock Actuel</th>
                  <th className="px-4 py-3 text-right">Ajuster Fournée</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2EBE0]">
                {state.products.map((p) => {
                  const margin = p.retailPrice - p.costPrice;
                  const low = p.stockQty <= p.minStockAlert;
                  return (
                    <tr key={p.id} className="hover:bg-[#FAF6F0]/60">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#241813]">{p.name}</span>
                          {p.isPromo && (
                            <span className="rounded bg-[#FDF3E4] px-2 py-0.5 text-[10px] font-semibold text-[#C07324]">
                              {p.promoLabel}
                            </span>
                          )}
                        </div>
                        <span className="font-mono-code text-[11px] text-[#8F7C70]">
                          {p.sku} · {p.category.replace("_", " ")}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#241813]">
                        {formatMoney(p.retailPrice, currency)}
                      </td>
                      <td className="px-4 py-3 text-[#6C594E]">
                        {formatMoney(p.distributorPrice, currency)}
                      </td>
                      <td className="px-4 py-3 font-medium text-[#25694A]">
                        +{formatMoney(margin, currency)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                            low ? "bg-[#FEF2EE] text-[#A64123]" : "bg-[#EAF5EF] text-[#25694A]"
                          }`}
                        >
                          {low && <AlertTriangle className="h-3 w-3" />}
                          {p.stockQty} {p.unit}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onAdjustProductStock(p.id, -5)}
                            className="btn-secondary flex h-8 w-8 items-center justify-center p-0"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onAdjustProductStock(p.id, 10)}
                            className="btn-primary inline-flex h-8 items-center gap-1 px-2.5 text-xs"
                          >
                            <Plus className="h-3.5 w-3.5" /> +10
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E8DFD3] bg-[#FDF3E4] px-4 py-3 text-sm">
            <span className="font-medium text-[#6C594E]">
              Valorisation totale du magasin d&apos;intrants :
            </span>
            <strong className="font-display text-lg text-[#241813]">
              {formatMoney(totalInputValuation, currency)}
            </strong>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {state.inputs.map((inp) => {
              const critical = inp.stockQty <= inp.minThreshold;
              return (
                <div key={inp.id} className="bakery-card flex flex-col justify-between p-4">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-[#241813]">{inp.name}</h3>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          critical ? "bg-[#FEF2EE] text-[#A64123]" : "bg-[#EAF5EF] text-[#25694A]"
                        }`}
                      >
                        {critical ? "À commander" : "OK"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#6C594E]">
                      Fournisseur : <strong>{inp.supplierName}</strong>
                    </p>
                    <p className="mt-1 text-xs text-[#8F7C70]">
                      Coût unitaire : {formatMoney(inp.unitCost, currency)} / {inp.unit}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[#F2EBE0] pt-3">
                    <div>
                      <span className="font-display text-xl font-bold text-[#241813]">{inp.stockQty}</span>{" "}
                      <span className="text-xs text-[#6C594E]">
                        {inp.unit} (seuil {inp.minThreshold})
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onAdjustInputStock(inp.id, -1)}
                        className="btn-secondary flex h-8 w-8 items-center justify-center"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onAdjustInputStock(inp.id, 5)}
                        className="btn-primary inline-flex h-8 items-center gap-1 px-2.5 text-xs"
                      >
                        <Plus className="h-3.5 w-3.5" /> +5
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

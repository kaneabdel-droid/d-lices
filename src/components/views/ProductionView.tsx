"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChefHat,
  Clock,
  Flame,
  Plus,
  Scale,
  ShoppingBasket,
  Thermometer,
  Trash2,
  TrendingUp,
  Wheat,
} from "lucide-react";
import type { BakeryAppState, Recipe, RecipeIngredient } from "@/lib/types";
import { formatMoney } from "@/lib/demo-store";
import { calculateRecipeEconomics, forecastInputPurchases } from "@/lib/production-engine";

interface ProductionViewProps {
  state: BakeryAppState;
  onExecuteBatch: (payload: {
    recipe: Recipe;
    multiplier: number;
    actualProducedQty: number;
    defectQty: number;
    totalInputCost: number;
    realUnitCost: number;
    deductions: { inputId: string; qty: number }[];
  }) => void;
  onAddRecipe: (recipe: Omit<Recipe, "id">) => void;
  onQuickRestockInput: (inputId: string, qty: number, estimatedCost: number) => void;
}

export default function ProductionView({
  state,
  onExecuteBatch,
  onAddRecipe,
  onQuickRestockInput,
}: ProductionViewProps) {
  const { currency } = state.organization;
  const [subTab, setSubTab] = useState<"bake" | "recipes" | "journal">("bake");

  // --- État Lancer une Fournée ---
  const [selectedRecipeId, setSelectedRecipeId] = useState<string>(state.recipes[0]?.id || "");
  const [multiplier, setMultiplier] = useState<number>(1);
  const [customActualQty, setCustomActualQty] = useState<string>("");
  const [defectQty, setDefectQty] = useState<string>("0");

  // --- État Nouvelle Fiche Recette ---
  const [showAddRecipe, setShowAddRecipe] = useState(false);
  const [rProductId, setRProductId] = useState(state.products[0]?.id || "");
  const [rName, setRName] = useState("");
  const [rYield, setRYield] = useState("120");
  const [rFlourSacks, setRFlourSacks] = useState("0.5");
  const [rMinutes, setRMinutes] = useState("20");
  const [rTemp, setRTemp] = useState("220");
  const [rNotes, setRNotes] = useState("");
  const [rIngredients, setRIngredients] = useState<RecipeIngredient[]>([
    { inputId: state.inputs[0]?.id || "inp-1", qtyPerBatch: 0.5 },
    { inputId: state.inputs[2]?.id || "inp-3", qtyPerBatch: 0.6 },
  ]);

  const selectedRecipe =
    state.recipes.find((r) => r.id === selectedRecipeId) || state.recipes[0];
  const selectedProduct = state.products.find((p) => p.id === selectedRecipe?.productId);

  const liveEcon = useMemo(() => {
    if (!selectedRecipe) return null;
    return calculateRecipeEconomics(selectedRecipe, state.inputs, selectedProduct, multiplier);
  }, [selectedRecipe, state.inputs, selectedProduct, multiplier]);

  const expectedQty = selectedRecipe ? Math.round(selectedRecipe.batchYieldQty * multiplier) : 0;
  const effectiveActualQty =
    customActualQty.trim() !== "" ? Math.max(1, Number(customActualQty) || 0) : expectedQty;
  const effectiveDefects = Math.max(0, Number(defectQty) || 0);

  const liveRealUnitCost =
    liveEcon && effectiveActualQty > 0 ? liveEcon.totalBatchCost / effectiveActualQty : 0;
  const liveFlourSacks = selectedRecipe
    ? Math.round(selectedRecipe.flourSacksPerBatch * multiplier * 100) / 100
    : 0;
  const liveYieldPer50kg =
    liveFlourSacks > 0 ? Math.round(effectiveActualQty / liveFlourSacks) : null;

  // --- KPIs Globaux Production ---
  const totalProducedToday = state.productionBatches.reduce((s, b) => s + b.actualProducedQty, 0);
  const totalDefectsToday = state.productionBatches.reduce((s, b) => s + b.defectQty, 0);
  const totalFlourSacksToday =
    Math.round(state.productionBatches.reduce((s, b) => s + b.flourSacksUsed, 0) * 100) / 100;
  const totalInputCostToday = state.productionBatches.reduce((s, b) => s + b.totalInputCost, 0);

  // Rendement moyen réel des baguettes par sac de 50 kg
  const baguetteBatches = state.productionBatches.filter(
    (b) => b.productId === "prd-1" && b.flourSacksUsed > 0
  );
  const avgBaguettePerSack =
    baguetteBatches.length > 0
      ? Math.round(
          baguetteBatches.reduce((s, b) => s + b.actualProducedQty, 0) /
            baguetteBatches.reduce((s, b) => s + b.flourSacksUsed, 0)
        )
      : 240;

  const purchaseForecast = useMemo(
    () => forecastInputPurchases(state.inputs, state.recipes, state.orders),
    [state.inputs, state.recipes, state.orders]
  );

  const handleLaunchBatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRecipe || !liveEcon) return;
    onExecuteBatch({
      recipe: selectedRecipe,
      multiplier,
      actualProducedQty: effectiveActualQty,
      defectQty: effectiveDefects,
      totalInputCost: Math.round(liveEcon.totalBatchCost),
      realUnitCost: Math.round(liveRealUnitCost),
      deductions: liveEcon.requirements.map((r) => ({
        inputId: r.inputId,
        qty: r.requiredQty,
      })),
    });
    setCustomActualQty("");
    setDefectQty("0");
  };

  const handleSaveRecipe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rName.trim() || !rProductId || rIngredients.length === 0) return;
    onAddRecipe({
      productId: rProductId,
      name: rName.trim(),
      batchYieldQty: Math.max(1, Number(rYield) || 50),
      flourSacksPerBatch: Math.max(0, Number(rFlourSacks) || 0),
      bakingMinutes: Math.max(1, Number(rMinutes) || 20),
      ovenTempC: Math.max(80, Number(rTemp) || 200),
      ingredients: rIngredients.filter((ing) => ing.qtyPerBatch > 0),
      notes: rNotes.trim() || undefined,
    });
    setRName("");
    setRNotes("");
    setShowAddRecipe(false);
  };

  return (
    <div className="space-y-6">
      {/* Bannière Atelier Production & Fournil */}
      <section className="rounded-2xl border border-[#2E1F18] bg-[#221611] p-6 text-white">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-[#F2C382]">
              <Flame className="h-3.5 w-3.5 text-[#E58A3C]" />
              Atelier Fournil · Déduction Automatique des Intrants &amp; Rendement Sac 50 kg
            </span>
            <h1 className="font-display mt-3 text-2xl font-semibold sm:text-3xl">
              Production, Fiches Recettes &amp; Coût de Revient Réel
            </h1>
            <p className="mt-1.5 text-sm text-[#D8C7B8]">
              À chaque fournée lancée, D-lices déduit automatiquement la farine, le beurre, la levure, les œufs et les emballages du stock, crédite vos produits finis et mesure votre rendement réel par sac de 50 kg.
            </p>
          </div>

          <div className="flex flex-wrap rounded-xl bg-white/10 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setSubTab("bake")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 transition ${
                subTab === "bake" ? "bg-[#C07324] text-white" : "text-[#E8DFD3] hover:text-white"
              }`}
            >
              <Flame className="h-3.5 w-3.5" /> Lancer Fournée
            </button>
            <button
              type="button"
              onClick={() => setSubTab("recipes")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 transition ${
                subTab === "recipes" ? "bg-[#C07324] text-white" : "text-[#E8DFD3] hover:text-white"
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" /> Fiches Recettes ({state.recipes.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab("journal")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 transition ${
                subTab === "journal" ? "bg-[#C07324] text-white" : "text-[#E8DFD3] hover:text-white"
              }`}
            >
              <Scale className="h-3.5 w-3.5" /> Fournées &amp; Achats ({state.productionBatches.length})
            </button>
          </div>
        </div>
      </section>

      {/* 4 KPIs Production & Rendement */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="bakery-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#6C594E]">
              Pièces Sorties du Four
            </span>
            <ChefHat className="h-4 w-4 text-[#C07324]" />
          </div>
          <p className="font-display mt-2 text-2xl font-bold text-[#241813]">
            {totalProducedToday} pièces
          </p>
          <p className="mt-1 text-xs text-[#6C594E]">
            {state.productionBatches.length} fournées ·{" "}
            <span className={totalDefectsToday > 5 ? "text-[#A64123] font-semibold" : ""}>
              {totalDefectsToday} ratés cuisson
            </span>
          </p>
        </div>

        <div className="bakery-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#6C594E]">
              Rendement / Sac 50 kg
            </span>
            <Wheat className="h-4 w-4 text-[#25694A]" />
          </div>
          <p className="font-display mt-2 text-2xl font-bold text-[#25694A]">
            {avgBaguettePerSack} bag. / sac
          </p>
          <p className="mt-1 text-xs text-[#6C594E]">
            Objectif 240 · Total farine jour : <strong>{totalFlourSacksToday} sacs</strong>
          </p>
        </div>

        <div className="bakery-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#6C594E]">
              Coût Intrants Fournées
            </span>
            <TrendingUp className="h-4 w-4 text-[#221611]" />
          </div>
          <p className="font-display mt-2 text-2xl font-bold text-[#241813]">
            {formatMoney(totalInputCostToday, currency)}
          </p>
          <p className="mt-1 text-xs text-[#6C594E]">Calculé au coût réel des stocks</p>
        </div>

        <div className="bakery-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#6C594E]">
              Achats Intrants Prévus
            </span>
            <ShoppingBasket className="h-4 w-4 text-[#A64123]" />
          </div>
          <p className="font-display mt-2 text-2xl font-bold text-[#A64123]">
            {purchaseForecast.length} alertes
          </p>
          <p className="mt-1 text-xs text-[#6C594E]">
            Budget estimé :{" "}
            <strong>
              {formatMoney(
                purchaseForecast.reduce((s, f) => s + f.estimatedCost, 0),
                currency
              )}
            </strong>
          </p>
        </div>
      </section>

      {/* ONGLET 1 : LANCER UNE FOURNÉE AVEC DÉDUCTION AUTO DES INTRANTS */}
      {subTab === "bake" && selectedRecipe && liveEcon && (
        <form onSubmit={handleLaunchBatch} className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="bakery-card space-y-5 p-5 xl:col-span-7">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#241813]">
                1. Paramétrer la Fournée
              </h2>
              <p className="text-xs text-[#6C594E]">
                Sélectionnez la recette et la taille de fournée (en nombre de lots ou sacs de farine).
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {state.recipes.map((rec) => {
                const active = rec.id === selectedRecipe.id;
                const prod = state.products.find((p) => p.id === rec.productId);
                return (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => {
                      setSelectedRecipeId(rec.id);
                      setCustomActualQty("");
                    }}
                    className={`rounded-xl border p-3.5 text-left transition ${
                      active
                        ? "border-[#C07324] bg-[#FDF3E4] ring-2 ring-[#C07324]/25"
                        : "border-[#E8DFD3] bg-white hover:bg-[#FAF6F0]"
                    }`}
                  >
                    <p className="text-sm font-semibold text-[#241813]">{rec.name}</p>
                    <p className="mt-1 text-xs text-[#6C594E]">
                      Produit : <strong>{prod?.name || "—"}</strong>
                    </p>
                    <div className="mt-2 flex items-center gap-3 text-[11px] text-[#8F7C70]">
                      <span className="inline-flex items-center gap-1">
                        <Scale className="h-3 w-3 text-[#C07324]" /> {rec.batchYieldQty} pcs
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Thermometer className="h-3 w-3 text-[#A64123]" /> {rec.ovenTempC}°C
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" /> {rec.bakingMinutes} min
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#EAE0D5] bg-[#FAF6F0]/80 p-4 sm:grid-cols-3">
              <div>
                <label className="text-xs font-semibold text-[#6C594E]">
                  Multiplicateur / Nombre de lots
                </label>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {[0.5, 1, 2, 3].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        setMultiplier(m);
                        setCustomActualQty("");
                      }}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                        multiplier === m
                          ? "bg-[#221611] text-[#F2C382]"
                          : "border border-[#D7C9B8] bg-white text-[#241813]"
                      }`}
                    >
                      ×{m}
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  step="0.25"
                  min="0.25"
                  value={multiplier}
                  onChange={(e) => {
                    setMultiplier(Math.max(0.25, Number(e.target.value) || 0.25));
                    setCustomActualQty("");
                  }}
                  className="input-warm mt-2 w-full px-3 py-1.5 text-xs"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#6C594E]">
                  Quantité réellement produite
                </label>
                <input
                  type="number"
                  min="1"
                  value={customActualQty}
                  onChange={(e) => setCustomActualQty(e.target.value)}
                  placeholder={`Théorique : ${expectedQty}`}
                  className="input-warm mt-1.5 w-full px-3 py-2 text-sm font-semibold"
                />
                <p className="mt-1 text-[11px] text-[#8F7C70]">
                  Laissez vide pour {expectedQty} pièces (objectif)
                </p>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#6C594E]">
                  Pertes / Ratés cuisson
                </label>
                <input
                  type="number"
                  min="0"
                  value={defectQty}
                  onChange={(e) => setDefectQty(e.target.value)}
                  className="input-warm mt-1.5 w-full px-3 py-2 text-sm"
                />
                <p className="mt-1 text-[11px] text-[#8F7C70]">Traçabilité qualité fournil</p>
              </div>
            </div>

            {/* Tableau des Intrants déduits automatiquement */}
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-[#6C594E]">
                Intrants déduits automatiquement du magasin
              </h3>
              <div className="mt-2 overflow-x-auto rounded-xl border border-[#EAE0D5]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF6F0] text-[#6C594E]">
                    <tr>
                      <th className="px-3 py-2.5">Intrant</th>
                      <th className="px-3 py-2.5">Conso. Fournée</th>
                      <th className="px-3 py-2.5">Stock Dispo</th>
                      <th className="px-3 py-2.5">Coût</th>
                      <th className="px-3 py-2.5 text-right">Statut</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2EBE0] bg-white">
                    {liveEcon.requirements.map((req) => (
                      <tr key={req.inputId}>
                        <td className="px-3 py-2.5 font-semibold text-[#241813]">{req.inputName}</td>
                        <td className="px-3 py-2.5 font-mono-code font-semibold text-[#C07324]">
                          -{req.requiredQty} {req.unit}
                        </td>
                        <td className="px-3 py-2.5 text-[#6C594E]">
                          {req.availableQty} {req.unit}
                        </td>
                        <td className="px-3 py-2.5 font-mono-code">
                          {formatMoney(req.lineCost, currency)}
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          {req.isShortage ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF2EE] px-2 py-0.5 font-semibold text-[#A64123]">
                              <AlertTriangle className="h-3 w-3" /> Manque {req.shortageQty}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF5EF] px-2 py-0.5 font-semibold text-[#25694A]">
                              <CheckCircle2 className="h-3 w-3" /> Disponible
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Panneau Résumé Rentabilité & Validation Fournée */}
          <div className="xl:col-span-5">
            <div className="bakery-card sticky top-4 space-y-4 p-5">
              <h2 className="font-display text-lg font-semibold text-[#241813]">
                2. Bilan Coût de Revient &amp; Rendement
              </h2>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-[#FAF6F0] p-3.5">
                  <p className="text-[11px] text-[#6C594E]">Coût Total Intrants</p>
                  <p className="font-display mt-1 text-lg font-bold text-[#241813]">
                    {formatMoney(liveEcon.totalBatchCost, currency)}
                  </p>
                </div>
                <div className="rounded-xl bg-[#FDF3E4] p-3.5">
                  <p className="text-[11px] text-[#6C594E]">Coût de Revient / Pièce</p>
                  <p className="font-display mt-1 text-lg font-bold text-[#C07324]">
                    {formatMoney(liveRealUnitCost, currency)}
                  </p>
                </div>
              </div>

              {liveYieldPer50kg && (
                <div className="rounded-xl border border-[#25694A]/25 bg-[#EAF5EF] p-3.5 text-xs text-[#1E523A]">
                  <div className="flex items-center justify-between font-semibold">
                    <span>Rendement estimé par sac de 50 kg :</span>
                    <span className="font-display text-base">{liveYieldPer50kg} pièces / sac</span>
                  </div>
                  <p className="mt-0.5 opacity-90">
                    Farine consommée : {liveFlourSacks} sac(s) de 50 kg ({Math.round(liveFlourSacks * 50)} kg)
                  </p>
                </div>
              )}

              {selectedProduct && (
                <div className="space-y-2 rounded-xl border border-[#EAE0D5] bg-white p-4 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#6C594E]">Prix vente Détail :</span>
                    <strong className="text-[#241813]">
                      {formatMoney(selectedProduct.retailPrice, currency)} (Marge :{" "}
                      <span className="text-[#25694A]">
                        +{formatMoney(selectedProduct.retailPrice - liveRealUnitCost, currency)}
                      </span>
                      )
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6C594E]">Prix vente Kiosque / Gros :</span>
                    <strong className="text-[#241813]">
                      {formatMoney(selectedProduct.distributorPrice, currency)} (Marge :{" "}
                      <span className="text-[#25694A]">
                        +{formatMoney(selectedProduct.distributorPrice - liveRealUnitCost, currency)}
                      </span>
                      )
                    </strong>
                  </div>
                  <div className="flex justify-between border-t border-[#F2EBE0] pt-2">
                    <span className="text-[#6C594E]">Chiffre d&apos;affaires potentiel fournée :</span>
                    <strong className="font-display text-sm text-[#25694A]">
                      {formatMoney(selectedProduct.retailPrice * effectiveActualQty, currency)}
                    </strong>
                  </div>
                </div>
              )}

              {liveEcon.hasShortage && (
                <div className="flex items-start gap-2 rounded-xl border border-[#A64123]/30 bg-[#FEF2EE] p-3 text-xs text-[#A64123]">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    Stock insuffisant sur un ou plusieurs intrants. Vous pouvez quand même valider (le stock passera à 0) ou réapprovisionner d&apos;abord depuis l&apos;onglet Achats.
                  </span>
                </div>
              )}

              <button
                type="submit"
                className="btn-primary flex w-full items-center justify-center gap-2 py-3 text-sm"
              >
                <Flame className="h-4 w-4" />
                Valider la Fournée (+{effectiveActualQty} pcs &amp; Déduire Intrants)
              </button>
            </div>
          </div>
        </form>
      )}

      {/* ONGLET 2 : FICHES RECETTES & RENTABILITÉ */}
      {subTab === "recipes" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#241813]">
                Fiches Techniques &amp; Rentabilité par Produit
              </h2>
              <p className="text-xs text-[#6C594E]">
                Les coûts de revient et marges se recalculent automatiquement dès qu&apos;un prix fournisseur évolue.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddRecipe((v) => !v)}
              className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs"
            >
              <Plus className="h-4 w-4" /> Nouvelle Fiche Recette
            </button>
          </div>

          {showAddRecipe && (
            <form onSubmit={handleSaveRecipe} className="bakery-card space-y-4 p-5">
              <h3 className="font-display text-base font-semibold text-[#241813]">
                Créer une Fiche Recette liée aux Intrants
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="text-xs font-semibold text-[#6C594E]">Produit fini associé</label>
                  <select
                    value={rProductId}
                    onChange={(e) => setRProductId(e.target.value)}
                    className="input-warm mt-1 w-full px-3 py-2 text-xs"
                  >
                    {state.products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-[#6C594E]">Nom de la fiche recette</label>
                  <input
                    type="text"
                    required
                    value={rName}
                    onChange={(e) => setRName(e.target.value)}
                    placeholder="Ex: Brioche Tressée (Base 1/2 Sac 25 kg)"
                    className="input-warm mt-1 w-full px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#6C594E]">Rendement par fournée (pcs)</label>
                  <input
                    type="number"
                    required
                    value={rYield}
                    onChange={(e) => setRYield(e.target.value)}
                    className="input-warm mt-1 w-full px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#6C594E]">Sacs farine 50 kg / fournée</label>
                  <input
                    type="number"
                    step="0.05"
                    value={rFlourSacks}
                    onChange={(e) => setRFlourSacks(e.target.value)}
                    className="input-warm mt-1 w-full px-3 py-2 text-xs"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs font-semibold text-[#6C594E]">Temp. (°C)</label>
                    <input
                      type="number"
                      value={rTemp}
                      onChange={(e) => setRTemp(e.target.value)}
                      className="input-warm mt-1 w-full px-2.5 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#6C594E]">Durée (min)</label>
                    <input
                      type="number"
                      value={rMinutes}
                      onChange={(e) => setRMinutes(e.target.value)}
                      className="input-warm mt-1 w-full px-2.5 py-2 text-xs"
                    />
                  </div>
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase text-[#6C594E]">
                    Composition en Intrants (par fournée)
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setRIngredients((prev) => [
                        ...prev,
                        { inputId: state.inputs[0]?.id || "inp-1", qtyPerBatch: 1 },
                      ])
                    }
                    className="text-xs font-semibold text-[#C07324] hover:underline"
                  >
                    + Ajouter un intrant
                  </button>
                </div>
                <div className="space-y-2">
                  {rIngredients.map((ing, idx) => (
                    <div key={idx} className="flex flex-wrap items-center gap-2">
                      <select
                        value={ing.inputId}
                        onChange={(e) =>
                          setRIngredients((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, inputId: e.target.value } : row
                            )
                          )
                        }
                        className="input-warm flex-1 min-w-[180px] px-3 py-1.5 text-xs"
                      >
                        {state.inputs.map((inp) => (
                          <option key={inp.id} value={inp.id}>
                            {inp.name} ({inp.unit})
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        step="0.05"
                        min="0.01"
                        value={ing.qtyPerBatch}
                        onChange={(e) =>
                          setRIngredients((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, qtyPerBatch: Number(e.target.value) || 0 } : row
                            )
                          )
                        }
                        className="input-warm w-28 px-3 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => setRIngredients((prev) => prev.filter((_, i) => i !== idx))}
                        className="rounded-lg p-1.5 text-[#A64123] hover:bg-[#FEF2EE]"
                        aria-label="Supprimer ingrédient"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <input
                type="text"
                value={rNotes}
                onChange={(e) => setRNotes(e.target.value)}
                placeholder="Notes techniques fournil (hydratation, pointage, dorure...)"
                className="input-warm w-full px-3 py-2 text-xs"
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddRecipe(false)}
                  className="btn-secondary px-4 py-2 text-xs"
                >
                  Annuler
                </button>
                <button type="submit" className="btn-primary px-5 py-2 text-xs">
                  Enregistrer la Recette
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {state.recipes.map((rec) => {
              const prod = state.products.find((p) => p.id === rec.productId);
              const econ = calculateRecipeEconomics(rec, state.inputs, prod, 1);
              return (
                <div key={rec.id} className="bakery-card flex flex-col justify-between p-5">
                  <div>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display text-lg font-semibold text-[#241813]">
                          {rec.name}
                        </h3>
                        <p className="text-xs text-[#6C594E]">
                          Produit lié : <strong>{prod?.name}</strong> · {rec.ovenTempC}°C /{" "}
                          {rec.bakingMinutes} min
                        </p>
                      </div>
                      {econ.yieldPer50kgSack && (
                        <span className="rounded-full bg-[#FDF3E4] px-2.5 py-1 text-xs font-semibold text-[#C07324]">
                          {econ.yieldPer50kgSack} pcs / sac 50 kg
                        </span>
                      )}
                    </div>

                    <div className="mt-3 space-y-1.5 rounded-xl bg-[#FAF6F0] p-3 text-xs">
                      {econ.requirements.map((req) => (
                        <div key={req.inputId} className="flex items-center justify-between">
                          <span className="text-[#241813]">
                            {req.inputName} · <strong>{req.requiredQty} {req.unit}</strong>
                          </span>
                          <span className="font-mono-code text-[#6C594E]">
                            {formatMoney(req.lineCost, currency)}
                          </span>
                        </div>
                      ))}
                    </div>

                    {rec.notes && <p className="mt-2.5 text-xs italic text-[#8F7C70]">{rec.notes}</p>}
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 border-t border-[#F2EBE0] pt-3 text-center text-xs">
                    <div>
                      <p className="text-[10px] uppercase text-[#8F7C70]">Coût réel / pc</p>
                      <p className="font-mono-code font-bold text-[#241813]">
                        {formatMoney(econ.unitCost, currency)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-[#8F7C70]">Marge Détail</p>
                      <p className="font-mono-code font-bold text-[#25694A]">
                        {econ.retailMarginPct}%
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-[#8F7C70]">Marge Kiosque</p>
                      <p className="font-mono-code font-bold text-[#C07324]">
                        {econ.distributorMarginPct}%
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ONGLET 3 : JOURNAL DES FOURNÉES & PRÉVISION ACHATS INTRANTS */}
      {subTab === "journal" && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="bakery-card overflow-hidden xl:col-span-7">
            <div className="border-b border-[#EAE0D5] px-5 py-4">
              <h2 className="font-display text-lg font-semibold text-[#241813]">
                Historique des Fournées &amp; Rendement Sac 50 kg
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF6F0] uppercase text-[#6C594E]">
                  <tr>
                    <th className="px-4 py-3">Fournée</th>
                    <th className="px-4 py-3">Produit</th>
                    <th className="px-4 py-3">Sortie / Objectif</th>
                    <th className="px-4 py-3">Rendement / Sac 50 kg</th>
                    <th className="px-4 py-3 text-right">Coût Réel</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2EBE0]">
                  {state.productionBatches.map((b) => {
                    const diff = b.actualProducedQty - b.expectedQty;
                    return (
                      <tr key={b.id} className="hover:bg-[#FAF6F0]/60">
                        <td className="px-4 py-3">
                          <p className="font-mono-code font-semibold text-[#241813]">{b.batchCode}</p>
                          <p className="text-[11px] text-[#8F7C70]">{b.bakedAt}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#241813]">{b.productName}</p>
                          <p className="text-[11px] text-[#6C594E]">{b.bakerName}</p>
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-bold text-[#241813]">{b.actualProducedQty}</span>{" "}
                          <span className="text-[#8F7C70]">/ {b.expectedQty}</span>
                          <span
                            className={`ml-1.5 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                              diff >= 0
                                ? "bg-[#EAF5EF] text-[#25694A]"
                                : "bg-[#FEF2EE] text-[#A64123]"
                            }`}
                          >
                            {diff >= 0 ? `+${diff}` : diff}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono-code font-semibold text-[#25694A]">
                          {b.yieldPer50kgSack ? `${b.yieldPer50kgSack} pcs/sac` : "—"}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <p className="font-mono-code font-semibold text-[#241813]">
                            {formatMoney(b.totalInputCost, currency)}
                          </p>
                          <p className="text-[11px] text-[#8F7C70]">
                            {formatMoney(b.realUnitCost, currency)} / pc
                          </p>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bakery-card p-5 xl:col-span-5">
            <h2 className="font-display text-lg font-semibold text-[#241813]">
              Prévision Achats Intrants (Stock + Cérémonies)
            </h2>
            <p className="mt-1 text-xs text-[#6C594E]">
              Recommandations automatiques calculées selon vos seuils minimums et commandes à venir.
            </p>

            <div className="mt-4 space-y-3">
              {purchaseForecast.length === 0 ? (
                <p className="rounded-xl bg-[#EAF5EF] p-4 text-xs text-[#25694A]">
                  Tous les intrants couvrent largement la production et les cérémonies programmées.
                </p>
              ) : (
                purchaseForecast.map((item) => (
                  <div
                    key={item.inputId}
                    className="rounded-xl border border-[#EAE0D5] bg-[#FAF6F0]/70 p-3.5 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-[#241813]">{item.inputName}</p>
                        <p className="text-[#6C594E]">
                          Stock : <strong>{item.currentStock}</strong> {item.unit} (seuil{" "}
                          {item.minThreshold}) · Fournisseur : {item.supplierName}
                        </p>
                      </div>
                      <span className="font-mono-code shrink-0 rounded-md bg-[#FDF3E4] px-2 py-0.5 font-bold text-[#C07324]">
                        +{item.recommendedOrderQty} {item.unit}
                      </span>
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-[#EAE0D5] pt-2.5">
                      <span className="font-semibold text-[#241813]">
                        Coût estimé : {formatMoney(item.estimatedCost, currency)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onQuickRestockInput(
                            item.inputId,
                            item.recommendedOrderQty,
                            item.estimatedCost
                          )
                        }
                        className="btn-primary px-3 py-1.5 text-[11px]"
                      >
                        Réapprovisionner (+{item.recommendedOrderQty})
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

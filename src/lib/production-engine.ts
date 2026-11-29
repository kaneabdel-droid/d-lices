import type { CustomerOrder, Product, RawInput, Recipe } from "./types";

export interface IngredientRequirement {
  inputId: string;
  inputName: string;
  unit: string;
  requiredQty: number;
  availableQty: number;
  unitCost: number;
  lineCost: number;
  isShortage: boolean;
  shortageQty: number;
}

export interface RecipeEconomics {
  totalBatchCost: number;
  unitCost: number;
  retailPrice: number;
  distributorPrice: number;
  retailMargin: number;
  retailMarginPct: number;
  distributorMargin: number;
  distributorMarginPct: number;
  yieldPer50kgSack: number | null;
  requirements: IngredientRequirement[];
  hasShortage: boolean;
}

/**
 * Calcule en temps réel le coût de revient, les marges (détail & kiosque),
 * le rendement par sac de 50 kg et la disponibilité des intrants pour une fournée.
 */
export function calculateRecipeEconomics(
  recipe: Recipe,
  inputs: RawInput[],
  product: Product | undefined,
  multiplier = 1
): RecipeEconomics {
  const safeMult = Math.max(0.25, multiplier);
  const requirements: IngredientRequirement[] = recipe.ingredients.map((ing) => {
    const inp = inputs.find((i) => i.id === ing.inputId);
    const requiredQty = Math.round(ing.qtyPerBatch * safeMult * 100) / 100;
    const availableQty = inp ? inp.stockQty : 0;
    const unitCost = inp ? inp.unitCost : 0;
    const lineCost = requiredQty * unitCost;
    const shortageQty = Math.max(0, Math.round((requiredQty - availableQty) * 100) / 100);
    return {
      inputId: ing.inputId,
      inputName: inp ? inp.name : "Intrant inconnu",
      unit: inp ? inp.unit : "u",
      requiredQty,
      availableQty,
      unitCost,
      lineCost,
      isShortage: shortageQty > 0,
      shortageQty,
    };
  });

  const totalBatchCost = requirements.reduce((sum, r) => sum + r.lineCost, 0);
  const expectedYield = Math.max(1, Math.round(recipe.batchYieldQty * safeMult));
  const unitCost = totalBatchCost / expectedYield;

  const retailPrice = product?.retailPrice || 0;
  const distributorPrice = product?.distributorPrice || 0;
  const retailMargin = retailPrice - unitCost;
  const distributorMargin = distributorPrice - unitCost;
  const retailMarginPct = retailPrice > 0 ? Math.round((retailMargin / retailPrice) * 100) : 0;
  const distributorMarginPct =
    distributorPrice > 0 ? Math.round((distributorMargin / distributorPrice) * 100) : 0;

  const yieldPer50kgSack =
    recipe.flourSacksPerBatch > 0
      ? Math.round(recipe.batchYieldQty / recipe.flourSacksPerBatch)
      : null;

  return {
    totalBatchCost,
    unitCost,
    retailPrice,
    distributorPrice,
    retailMargin,
    retailMarginPct,
    distributorMargin,
    distributorMarginPct,
    yieldPer50kgSack,
    requirements,
    hasShortage: requirements.some((r) => r.isShortage),
  };
}

export interface PurchaseForecastItem {
  inputId: string;
  inputName: string;
  unit: string;
  currentStock: number;
  minThreshold: number;
  projectedNeed: number;
  recommendedOrderQty: number;
  estimatedCost: number;
  supplierName: string;
}

/**
 * Prévoit les achats d'intrants (sacs de farine 50 kg, beurre, levure, œufs)
 * en combinant les seuils critiques et les commandes/cérémonies en attente.
 */
export function forecastInputPurchases(
  inputs: RawInput[],
  recipes: Recipe[],
  orders: CustomerOrder[]
): PurchaseForecastItem[] {
  const activeOrders = orders.filter((o) => o.status === "pending" || o.status === "in_oven");
  const needByInput: Record<string, number> = {};

  for (const ord of activeOrders) {
    for (const item of ord.items) {
      const rec = recipes.find((r) => r.productId === item.productId);
      if (rec && rec.batchYieldQty > 0) {
        const ratio = item.qty / rec.batchYieldQty;
        for (const ing of rec.ingredients) {
          needByInput[ing.inputId] = (needByInput[ing.inputId] || 0) + ing.qtyPerBatch * ratio;
        }
      }
    }
  }

  return inputs
    .map((inp) => {
      const orderNeed = Math.round((needByInput[inp.id] || 0) * 10) / 10;
      const targetBuffer = inp.minThreshold * 1.4 + orderNeed;
      const recommendedOrderQty =
        inp.stockQty < targetBuffer ? Math.ceil(targetBuffer - inp.stockQty) : 0;
      return {
        inputId: inp.id,
        inputName: inp.name,
        unit: inp.unit,
        currentStock: inp.stockQty,
        minThreshold: inp.minThreshold,
        projectedNeed: orderNeed,
        recommendedOrderQty,
        estimatedCost: recommendedOrderQty * inp.unitCost,
        supplierName: inp.supplierName,
      };
    })
    .filter((f) => f.recommendedOrderQty > 0)
    .sort((a, b) => b.estimatedCost - a.estimatedCost);
}

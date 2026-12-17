import type {
  BakeryAppState,
  CustomAccountItem,
  DoubleEntryJournalItem,
  PaymentMethod,
} from "@/lib/types";
import { getReferentielPays, type CodePays } from "./referentielsPays";
import {
  genererEtatsFinanciersSyscohada,
  type EtatsFinanciersSyscohada,
  type ExerciceComptable,
  type LigneBalance,
} from "./syscohada";

export interface ComptePlan {
  numero: string;
  libelle: string;
  classe: number;
  codeSyscohada: string;
  type: "actif" | "passif" | "charge" | "produit";
}

/**
 * Plan comptable Boulangerie / Pâtisserie multi-référentiels :
 * - SN / CEMAC : SYSCOHADA Révisé (OHADA)
 * - MA : Plan Comptable Général Marocain (CGNC / PCGM)
 * - MR : Plan Comptable Général Mauritanien (PCGM)
 * - GM : Gambie (GRA / Companies Act / GAAP)
 * - GH : Ghana (GRA / IFRS for SMEs)
 * - NG : Nigeria (IFRS / CAMA / FIRS)
 */
const PLAN_SYSCOHADA: ComptePlan[] = [
  { numero: "101100", libelle: "Capital social / Apports exploitant", classe: 1, codeSyscohada: "101", type: "passif" },
  { numero: "121000", libelle: "Report à nouveau créditeur", classe: 1, codeSyscohada: "121", type: "passif" },
  { numero: "162000", libelle: "Emprunts & dettes bancaires (Fours / Équipements)", classe: 1, codeSyscohada: "162", type: "passif" },
  { numero: "231000", libelle: "Aménagements fournil & boutique", classe: 2, codeSyscohada: "231", type: "actif" },
  { numero: "241100", libelle: "Matériel de boulangerie (Fours, pétrins, laminoirs)", classe: 2, codeSyscohada: "241", type: "actif" },
  { numero: "245000", libelle: "Matériel de transport & livraisons", classe: 2, codeSyscohada: "245", type: "actif" },
  { numero: "284100", libelle: "Amortissements matériel de boulangerie", classe: 2, codeSyscohada: "2841", type: "actif" },
  { numero: "321000", libelle: "Stocks matières premières (Farine, beurre, sucre, levure)", classe: 3, codeSyscohada: "321", type: "actif" },
  { numero: "361000", libelle: "Stocks produits finis (Pains, pâtisseries, viennoiseries)", classe: 3, codeSyscohada: "361", type: "actif" },
  { numero: "401100", libelle: "Fournisseurs de matières premières & emballages", classe: 4, codeSyscohada: "401", type: "passif" },
  { numero: "411100", libelle: "Clients & distributeurs (Kiosques, boutiques, hôtels)", classe: 4, codeSyscohada: "411", type: "actif" },
  { numero: "419100", libelle: "Clients — Avances & acomptes cérémonies reçus", classe: 4, codeSyscohada: "419", type: "passif" },
  { numero: "421100", libelle: "Personnel — Avances & acomptes sur salaires", classe: 4, codeSyscohada: "421", type: "actif" },
  { numero: "422000", libelle: "Personnel — Rémunérations dues", classe: 4, codeSyscohada: "422", type: "passif" },
  { numero: "443100", libelle: "État — TVA facturée", classe: 4, codeSyscohada: "443", type: "passif" },
  { numero: "445200", libelle: "État — TVA récupérable sur achats", classe: 4, codeSyscohada: "445", type: "actif" },
  { numero: "521100", libelle: "Banques locales (Compte courant / TPE)", classe: 5, codeSyscohada: "521", type: "actif" },
  { numero: "522000", libelle: "Comptes Mobile Money (Wave, Orange Money, MTN, Moov)", classe: 5, codeSyscohada: "521", type: "actif" },
  { numero: "571100", libelle: "Caisse principale boutique / comptoir", classe: 5, codeSyscohada: "571", type: "actif" },
  { numero: "601100", libelle: "Achats de marchandises & revente", classe: 6, codeSyscohada: "601", type: "charge" },
  { numero: "602100", libelle: "Achats matières premières (Farine, œufs, beurre, chocolat)", classe: 6, codeSyscohada: "602", type: "charge" },
  { numero: "605100", libelle: "Énergie fournil (Eau, électricité, gaz, gasoil groupe)", classe: 6, codeSyscohada: "605", type: "charge" },
  { numero: "605400", libelle: "Emballages, boîtes pâtisserie & sachets", classe: 6, codeSyscohada: "605", type: "charge" },
  { numero: "612000", libelle: "Transports sur ventes & tournées livreurs", classe: 6, codeSyscohada: "612", type: "charge" },
  { numero: "622200", libelle: "Loyers & charges locatives boutique/fournil", classe: 6, codeSyscohada: "622", type: "charge" },
  { numero: "624100", libelle: "Entretien & réparations fours et équipements", classe: 6, codeSyscohada: "624", type: "charge" },
  { numero: "631000", libelle: "Frais bancaires & commissions opérateurs", classe: 6, codeSyscohada: "631", type: "charge" },
  { numero: "658000", libelle: "Autres charges diverses d'exploitation", classe: 6, codeSyscohada: "658", type: "charge" },
  { numero: "661100", libelle: "Salaires, appointements & primes fournil/nuit", classe: 6, codeSyscohada: "661", type: "charge" },
  { numero: "681300", libelle: "Dotations aux amortissements d'exploitation", classe: 6, codeSyscohada: "681", type: "charge" },
  { numero: "701100", libelle: "Ventes de pains & viennoiseries (Comptoir POS)", classe: 7, codeSyscohada: "701", type: "produit" },
  { numero: "702100", libelle: "Ventes pâtisseries, gâteaux & commandes cérémonies", classe: 7, codeSyscohada: "702", type: "produit" },
  { numero: "702200", libelle: "Ventes gros aux distributeurs, kiosques & hôtels", classe: 7, codeSyscohada: "702", type: "produit" },
  { numero: "707800", libelle: "Ventes produits annexes (Pain sec, chapelure vrac)", classe: 7, codeSyscohada: "707", type: "produit" },
];

const PLAN_MAROC_CGNC: ComptePlan[] = [
  { numero: "111100", libelle: "Capital social (CGNC)", classe: 1, codeSyscohada: "101", type: "passif" },
  { numero: "116100", libelle: "Report à nouveau (solde créditeur)", classe: 1, codeSyscohada: "121", type: "passif" },
  { numero: "148100", libelle: "Emprunts auprès des établissements de crédit", classe: 1, codeSyscohada: "162", type: "passif" },
  { numero: "233200", libelle: "Matériel et outillage (Fours, pétrins)", classe: 2, codeSyscohada: "241", type: "actif" },
  { numero: "234000", libelle: "Matériel de transport", classe: 2, codeSyscohada: "245", type: "actif" },
  { numero: "283320", libelle: "Amortissements du matériel et outillage", classe: 2, codeSyscohada: "2841", type: "actif" },
  { numero: "312100", libelle: "Matières premières (Farine, beurre, sucre)", classe: 3, codeSyscohada: "321", type: "actif" },
  { numero: "315100", libelle: "Produits finis (Boulangerie & Pâtisserie)", classe: 3, codeSyscohada: "361", type: "actif" },
  { numero: "342100", libelle: "Clients & distributeurs", classe: 3, codeSyscohada: "411", type: "actif" },
  { numero: "343100", libelle: "Avances et acomptes au personnel", classe: 3, codeSyscohada: "421", type: "actif" },
  { numero: "345520", libelle: "État — TVA récupérable sur charges", classe: 3, codeSyscohada: "445", type: "actif" },
  { numero: "441100", libelle: "Fournisseurs d'exploitation", classe: 4, codeSyscohada: "401", type: "passif" },
  { numero: "442100", libelle: "Clients — Avances et acomptes reçus", classe: 4, codeSyscohada: "419", type: "passif" },
  { numero: "443200", libelle: "Rémunérations dues au personnel", classe: 4, codeSyscohada: "422", type: "passif" },
  { numero: "445500", libelle: "État — TVA facturée", classe: 4, codeSyscohada: "443", type: "passif" },
  { numero: "514100", libelle: "Banques (soldes débiteurs)", classe: 5, codeSyscohada: "521", type: "actif" },
  { numero: "514600", libelle: "Comptes de paiement mobile / électronique", classe: 5, codeSyscohada: "521", type: "actif" },
  { numero: "516100", libelle: "Caisses (Comptoir boulangerie)", classe: 5, codeSyscohada: "571", type: "actif" },
  { numero: "611100", libelle: "Achats de marchandises", classe: 6, codeSyscohada: "601", type: "charge" },
  { numero: "612100", libelle: "Achats de matières premières (Farine, intrants)", classe: 6, codeSyscohada: "602", type: "charge" },
  { numero: "612510", libelle: "Achats de fournitures non stockables (Eau, électricité, gaz)", classe: 6, codeSyscohada: "605", type: "charge" },
  { numero: "613100", libelle: "Locations et charges locatives", classe: 6, codeSyscohada: "622", type: "charge" },
  { numero: "613300", libelle: "Entretien et réparations", classe: 6, codeSyscohada: "624", type: "charge" },
  { numero: "614200", libelle: "Transports & livraisons", classe: 6, codeSyscohada: "612", type: "charge" },
  { numero: "614700", libelle: "Services bancaires", classe: 6, codeSyscohada: "631", type: "charge" },
  { numero: "617100", libelle: "Rémunérations du personnel", classe: 6, codeSyscohada: "661", type: "charge" },
  { numero: "618800", libelle: "Autres charges d'exploitation", classe: 6, codeSyscohada: "658", type: "charge" },
  { numero: "619300", libelle: "Dotations d'exploitation aux amortissements", classe: 6, codeSyscohada: "681", type: "charge" },
  { numero: "711100", libelle: "Ventes de marchandises au Maroc", classe: 7, codeSyscohada: "701", type: "produit" },
  { numero: "712110", libelle: "Ventes de produits finis (Boulangerie / Pâtisserie)", classe: 7, codeSyscohada: "702", type: "produit" },
  { numero: "712700", libelle: "Ventes de produits accessoires (Vrac / Chapelure)", classe: 7, codeSyscohada: "707", type: "produit" },
];

const PLAN_MAURITANIE_PCGM: ComptePlan[] = [
  { numero: "101000", libelle: "Capital social (PCGM Mauritanie)", classe: 1, codeSyscohada: "101", type: "passif" },
  { numero: "120000", libelle: "Report à nouveau", classe: 1, codeSyscohada: "121", type: "passif" },
  { numero: "161000", libelle: "Emprunts bancaires & financements", classe: 1, codeSyscohada: "162", type: "passif" },
  { numero: "215000", libelle: "Installations techniques & matériel fournil", classe: 2, codeSyscohada: "241", type: "actif" },
  { numero: "218200", libelle: "Matériel de transport & livraison", classe: 2, codeSyscohada: "245", type: "actif" },
  { numero: "281500", libelle: "Amortissements matériel de boulangerie", classe: 2, codeSyscohada: "2841", type: "actif" },
  { numero: "310000", libelle: "Stocks matières premières (Farine, intrants)", classe: 3, codeSyscohada: "321", type: "actif" },
  { numero: "355000", libelle: "Stocks produits finis (Pains & pâtisseries)", classe: 3, codeSyscohada: "361", type: "actif" },
  { numero: "401000", libelle: "Fournisseurs d'exploitation", classe: 4, codeSyscohada: "401", type: "passif" },
  { numero: "411000", libelle: "Clients & distributeurs", classe: 4, codeSyscohada: "411", type: "actif" },
  { numero: "419100", libelle: "Avances & acomptes clients", classe: 4, codeSyscohada: "419", type: "passif" },
  { numero: "425000", libelle: "Personnel — Avances & acomptes", classe: 4, codeSyscohada: "421", type: "actif" },
  { numero: "445600", libelle: "TVA déductible", classe: 4, codeSyscohada: "445", type: "actif" },
  { numero: "445700", libelle: "TVA collectée", classe: 4, codeSyscohada: "443", type: "passif" },
  { numero: "512000", libelle: "Banques (Mauritanie — BMCI, BNM, Attijari…)", classe: 5, codeSyscohada: "521", type: "actif" },
  { numero: "514000", libelle: "Portefeuilles mobiles (Bankily, Masrvi, Sedad)", classe: 5, codeSyscohada: "521", type: "actif" },
  { numero: "531000", libelle: "Caisse principale (MRU)", classe: 5, codeSyscohada: "571", type: "actif" },
  { numero: "601000", libelle: "Achats matières premières (Farine, sucre, beurre)", classe: 6, codeSyscohada: "602", type: "charge" },
  { numero: "606100", libelle: "Fournitures non stockables (Eau, électricité, gaz)", classe: 6, codeSyscohada: "605", type: "charge" },
  { numero: "613000", libelle: "Locations & loyers", classe: 6, codeSyscohada: "622", type: "charge" },
  { numero: "615000", libelle: "Entretien & réparations", classe: 6, codeSyscohada: "624", type: "charge" },
  { numero: "624000", libelle: "Transports sur ventes", classe: 6, codeSyscohada: "612", type: "charge" },
  { numero: "627000", libelle: "Services bancaires & frais", classe: 6, codeSyscohada: "631", type: "charge" },
  { numero: "641000", libelle: "Rémunérations du personnel", classe: 6, codeSyscohada: "661", type: "charge" },
  { numero: "658000", libelle: "Charges diverses de gestion courante", classe: 6, codeSyscohada: "658", type: "charge" },
  { numero: "681100", libelle: "Dotations aux amortissements", classe: 6, codeSyscohada: "681", type: "charge" },
  { numero: "701000", libelle: "Ventes de produits finis (Boulangerie / Pâtisserie)", classe: 7, codeSyscohada: "702", type: "produit" },
  { numero: "707000", libelle: "Ventes de marchandises (Comptoir)", classe: 7, codeSyscohada: "701", type: "produit" },
  { numero: "708000", libelle: "Produits des activités annexes (Vrac / Chapelure)", classe: 7, codeSyscohada: "707", type: "produit" },
];

const PLAN_ANGLOPHONE_IFRS: ComptePlan[] = [
  { numero: "3000", libelle: "Share Capital / Owner's Equity", classe: 1, codeSyscohada: "101", type: "passif" },
  { numero: "3100", libelle: "Retained Earnings", classe: 1, codeSyscohada: "121", type: "passif" },
  { numero: "2500", libelle: "Long-Term Bank Loans (Bakery Equipment)", classe: 1, codeSyscohada: "162", type: "passif" },
  { numero: "1500", libelle: "Plant & Bakery Machinery (Ovens, Mixers)", classe: 2, codeSyscohada: "241", type: "actif" },
  { numero: "1520", libelle: "Delivery Vehicles", classe: 2, codeSyscohada: "245", type: "actif" },
  { numero: "1590", libelle: "Accumulated Depreciation — Machinery", classe: 2, codeSyscohada: "2841", type: "actif" },
  { numero: "1300", libelle: "Raw Materials Inventory (Flour, Butter, Sugar)", classe: 3, codeSyscohada: "321", type: "actif" },
  { numero: "1350", libelle: "Finished Goods Inventory (Bread & Pastries)", classe: 3, codeSyscohada: "361", type: "actif" },
  { numero: "2000", libelle: "Accounts Payable — Suppliers", classe: 4, codeSyscohada: "401", type: "passif" },
  { numero: "1200", libelle: "Accounts Receivable — Distributors & Clients", classe: 4, codeSyscohada: "411", type: "actif" },
  { numero: "2150", libelle: "Customer Deposits (Ceremonies & Orders)", classe: 4, codeSyscohada: "419", type: "passif" },
  { numero: "1250", libelle: "Staff Advances Receivable", classe: 4, codeSyscohada: "421", type: "actif" },
  { numero: "2200", libelle: "Output VAT Payable (GRA / FIRS)", classe: 4, codeSyscohada: "443", type: "passif" },
  { numero: "1260", libelle: "Input VAT Recoverable", classe: 4, codeSyscohada: "445", type: "actif" },
  { numero: "1020", libelle: "Bank Current Account / POS Terminal", classe: 5, codeSyscohada: "521", type: "actif" },
  { numero: "1030", libelle: "Mobile Money Wallets (Wave, QMoney, AfriMoney, MoMo)", classe: 5, codeSyscohada: "521", type: "actif" },
  { numero: "1010", libelle: "Cash on Hand — Bakery Counter", classe: 5, codeSyscohada: "571", type: "actif" },
  { numero: "5010", libelle: "Cost of Raw Materials (Flour, Ingredients)", classe: 6, codeSyscohada: "602", type: "charge" },
  { numero: "5100", libelle: "Utilities & Bakery Energy (Power, Gas, Fuel)", classe: 6, codeSyscohada: "605", type: "charge" },
  { numero: "5200", libelle: "Delivery & Transport Costs", classe: 6, codeSyscohada: "612", type: "charge" },
  { numero: "5300", libelle: "Rent & Premises Expenses", classe: 6, codeSyscohada: "622", type: "charge" },
  { numero: "5350", libelle: "Oven Maintenance & Repairs", classe: 6, codeSyscohada: "624", type: "charge" },
  { numero: "5400", libelle: "Bank & Mobile Money Charges", classe: 6, codeSyscohada: "631", type: "charge" },
  { numero: "5500", libelle: "Salaries, Wages & Night Shift Bonuses", classe: 6, codeSyscohada: "661", type: "charge" },
  { numero: "5600", libelle: "Other Operating Expenses", classe: 6, codeSyscohada: "658", type: "charge" },
  { numero: "5800", libelle: "Depreciation Expense", classe: 6, codeSyscohada: "681", type: "charge" },
  { numero: "4010", libelle: "Retail Bakery & Counter Sales (POS)", classe: 7, codeSyscohada: "701", type: "produit" },
  { numero: "4020", libelle: "Pastry, Ceremonies & Wholesale Sales", classe: 7, codeSyscohada: "702", type: "produit" },
  { numero: "4080", libelle: "Other Revenue (Bulk Returns & Breadcrumbs)", classe: 7, codeSyscohada: "707", type: "produit" },
];

export function getPlanComptablePourPays(
  pays: CodePays,
  customAccounts: CustomAccountItem[] = []
): ComptePlan[] {
  const base =
    pays === "MA"
      ? PLAN_MAROC_CGNC
      : pays === "MR"
        ? PLAN_MAURITANIE_PCGM
        : pays === "GM" || pays === "GH" || pays === "NG"
          ? PLAN_ANGLOPHONE_IFRS
          : PLAN_SYSCOHADA;

  const merged = [...base];
  for (const c of customAccounts) {
    if (!merged.some((m) => m.numero === c.numero)) {
      const type: ComptePlan["type"] =
        c.classe === 6 ? "charge" : c.classe === 7 ? "produit" : c.classe === 1 ? "passif" : "actif";
      merged.push({
        numero: c.numero,
        libelle: c.libelle,
        classe: c.classe,
        codeSyscohada: c.codeSyscohada || c.numero.slice(0, 3),
        type,
      });
    }
  }
  return merged.sort((a, b) => a.numero.localeCompare(b.numero));
}

function findBySysco(plan: ComptePlan[], syscoPrefix: string, fallbackIdx = 0): ComptePlan {
  return (
    plan.find((c) => c.codeSyscohada === syscoPrefix) ||
    plan.find((c) => c.codeSyscohada.startsWith(syscoPrefix)) ||
    plan[fallbackIdx]
  );
}

function compteTresoreriePourMode(plan: ComptePlan[], mode: PaymentMethod): ComptePlan {
  if (mode === "cash") return findBySysco(plan, "571");
  if (mode === "virement") return findBySysco(plan, "521");
  // Mobile money (wave, orange_money, mtn_momo, moov_money, mixte)
  return (
    plan.find((c) => /mobile|wave|bankily|qmoney|momo/i.test(c.libelle)) ||
    findBySysco(plan, "521")
  );
}

function compteChargePourCategorie(plan: ComptePlan[], category: string, label: string): ComptePlan {
  const txt = `${category} ${label}`.toLowerCase();
  if (/farine|intrant|beurre|sucre|levure|oeuf|chocolat|matiere|approvision/.test(txt)) return findBySysco(plan, "602");
  if (/eau|elec|gaz|gasoil|energie|carburant|emball|sachet|boite/.test(txt)) return findBySysco(plan, "605");
  if (/loyer|bail|locat/.test(txt)) return findBySysco(plan, "622");
  if (/entret|repar|four|maint/.test(txt)) return findBySysco(plan, "624");
  if (/livrais|transport|tournee/.test(txt)) return findBySysco(plan, "612");
  if (/banq|frais|commission/.test(txt)) return findBySysco(plan, "631");
  if (/salaire|paie|prime|personnel|avance/.test(txt)) return findBySysco(plan, "661");
  return findBySysco(plan, "658");
}

function compteProduitPourCategorie(plan: ComptePlan[], category: string, label: string): ComptePlan {
  const txt = `${category} ${label}`.toLowerCase();
  if (/vrac|sec|chapelure|retour/.test(txt)) return findBySysco(plan, "707");
  if (/ceremon|gateau|patiss|gros|kiosq|distrib|hotel/.test(txt)) return findBySysco(plan, "702");
  return findBySysco(plan, "701");
}

export interface LigneBalanceEtendue extends LigneBalance {
  numeroLocal: string;
  codeSyscohada: string;
}

export interface BakeryAccountingBook {
  pays: CodePays;
  planComptable: ComptePlan[];
  ecritures: DoubleEntryJournalItem[];
  balance: LigneBalanceEtendue[];
  totalDebit: number;
  totalCredit: number;
  etatsFinanciers: EtatsFinanciersSyscohada;
}

export function buildBakeryAccountingBook(
  state: BakeryAppState,
  paysOverride?: CodePays
): BakeryAccountingBook {
  const pays: CodePays = paysOverride || state.organization.accountingCountry || "SN";
  const refPays = getReferentielPays(pays);
  const plan = getPlanComptablePourPays(pays, state.customAccounts ?? []);
  const planByNumero = new Map(plan.map((c) => [c.numero, c]));

  const ecritures: DoubleEntryJournalItem[] = [];
  const today = new Date().toISOString().slice(0, 10);
  const year = today.slice(0, 4);

  // 1. Stocks existants (Valorisation bilan : Matières premières & Produits finis vs Capital)
  const stockMatieres = state.inputs.reduce((s, i) => s + Math.max(0, i.stockQty * i.unitCost), 0);
  const stockProduits = state.products.reduce((s, p) => s + Math.max(0, p.stockQty * p.costPrice), 0);
  if (stockMatieres + stockProduits > 0) {
    const cMat = findBySysco(plan, "321");
    const cProd = findBySysco(plan, "361");
    const cCap = findBySysco(plan, "101");
    const lignes = [];
    if (stockMatieres > 0) {
      lignes.push({ compteNumero: cMat.numero, compteLibelle: cMat.libelle, debit: Math.round(stockMatieres), credit: 0 });
    }
    if (stockProduits > 0) {
      lignes.push({ compteNumero: cProd.numero, compteLibelle: cProd.libelle, debit: Math.round(stockProduits), credit: 0 });
    }
    lignes.push({
      compteNumero: cCap.numero,
      compteLibelle: cCap.libelle,
      debit: 0,
      credit: Math.round(stockMatieres) + Math.round(stockProduits),
    });
    ecritures.push({
      id: "auto-stock-init",
      date: `${year}-01-01`,
      journalCode: "OD",
      pieceRef: "STOCK-INV",
      libelle: "Valorisation inventaire stocks (Intrants & Produits finis)",
      source: "auto",
      lignes,
    });
  }

  // 2. Créances distributeurs (Kiosques / Boutiques / Hôtels)
  const totalCreances = state.distributors.reduce((s, d) => s + Math.max(0, d.balanceDue), 0);
  if (totalCreances > 0) {
    const cCli = findBySysco(plan, "411");
    const cVte = findBySysco(plan, "702");
    ecritures.push({
      id: "auto-creances-distrib",
      date: today,
      journalCode: "VT",
      pieceRef: "DIST-SOLDE",
      libelle: "Créances distributeurs & kiosques en cours",
      source: "auto",
      lignes: [
        { compteNumero: cCli.numero, compteLibelle: cCli.libelle, debit: Math.round(totalCreances), credit: 0 },
        { compteNumero: cVte.numero, compteLibelle: cVte.libelle, debit: 0, credit: Math.round(totalCreances) },
      ],
    });
  }

  // 3. Acomptes clients sur commandes cérémonies en cours
  const totalAcomptes = state.orders
    .filter((o) => o.status !== "delivered" && o.status !== "cancelled" && o.depositPaid > 0)
    .reduce((s, o) => s + o.depositPaid, 0);
  if (totalAcomptes > 0) {
    const cTreso = findBySysco(plan, "571");
    const cAv = findBySysco(plan, "419");
    ecritures.push({
      id: "auto-acomptes-cmd",
      date: today,
      journalCode: "CA",
      pieceRef: "ACOMPTES",
      libelle: "Acomptes clients sur commandes & cérémonies en cours",
      source: "auto",
      lignes: [
        { compteNumero: cTreso.numero, compteLibelle: cTreso.libelle, debit: Math.round(totalAcomptes), credit: 0 },
        { compteNumero: cAv.numero, compteLibelle: cAv.libelle, debit: 0, credit: Math.round(totalAcomptes) },
      ],
    });
  }

  // 4. Toutes les opérations du journal de caisse / trésorerie D-LICES
  for (const a of state.accounting) {
    const mnt = Math.round(Math.abs(a.amount || 0));
    if (mnt <= 0) continue;
    const cTreso = compteTresoreriePourMode(plan, a.paymentMethod);
    if (a.entryType === "income") {
      const cProd = compteProduitPourCategorie(plan, a.category, a.label);
      ecritures.push({
        id: `auto-${a.id}`,
        date: a.entryDate || today,
        journalCode: a.paymentMethod === "cash" ? "CA" : "BQ",
        pieceRef: a.referenceCode || a.id.slice(-6).toUpperCase(),
        libelle: `${a.category} — ${a.label}`,
        source: "auto",
        lignes: [
          { compteNumero: cTreso.numero, compteLibelle: cTreso.libelle, debit: mnt, credit: 0 },
          { compteNumero: cProd.numero, compteLibelle: cProd.libelle, debit: 0, credit: mnt },
        ],
      });
    } else {
      const cChg = compteChargePourCategorie(plan, a.category, a.label);
      ecritures.push({
        id: `auto-${a.id}`,
        date: a.entryDate || today,
        journalCode: "AC",
        pieceRef: a.referenceCode || a.id.slice(-6).toUpperCase(),
        libelle: `${a.category} — ${a.label}`,
        source: "auto",
        lignes: [
          { compteNumero: cChg.numero, compteLibelle: cChg.libelle, debit: mnt, credit: 0 },
          { compteNumero: cTreso.numero, compteLibelle: cTreso.libelle, debit: 0, credit: mnt },
        ],
      });
    }
  }

  // 5. Paie & Avances équipe
  for (const p of state.payrollRecords) {
    const mnt = Math.round(Math.abs(p.amount || 0));
    if (mnt <= 0) continue;
    const cTreso = compteTresoreriePourMode(plan, p.paymentMethod);
    const cDebit = p.recordType === "advance" ? findBySysco(plan, "421") : findBySysco(plan, "661");
    ecritures.push({
      id: `auto-pay-${p.id}`,
      date: (p.paidAt || today).slice(0, 10),
      journalCode: "PA",
      pieceRef: `PAIE-${p.id.slice(-4).toUpperCase()}`,
      libelle: `${p.recordType === "advance" ? "Avance" : p.recordType === "bonus" ? "Prime" : "Salaire"} — ${p.collaboratorName}`,
      source: "auto",
      lignes: [
        { compteNumero: cDebit.numero, compteLibelle: cDebit.libelle, debit: mnt, credit: 0 },
        { compteNumero: cTreso.numero, compteLibelle: cTreso.libelle, debit: 0, credit: mnt },
      ],
    });
  }

  // 6. Écritures manuelles en partie double saisies par l'utilisateur
  for (const m of state.doubleEntryJournal ?? []) {
    ecritures.push(m);
  }

  // Tri chronologique décroissant
  ecritures.sort((a, b) => b.date.localeCompare(a.date));

  // Agrégation en Balance Générale (6 colonnes)
  const exerciceCourant: ExerciceComptable = {
    id: `EX-${year}`,
    libelle: `Exercice ${year}`,
    date_debut: `${year}-01-01`,
    date_fin: `${year}-12-31`,
  };

  const aggMap = new Map<
    string,
    { numeroLocal: string; codeSyscohada: string; libelle: string; classe: number; total_debit: number; total_credit: number }
  >();

  for (const ec of ecritures) {
    for (const l of ec.lignes) {
      const cpt = planByNumero.get(l.compteNumero);
      const classe = cpt?.classe ?? (parseInt(l.compteNumero.charAt(0), 10) || 6);
      const codeSysco = cpt?.codeSyscohada ?? l.compteNumero.slice(0, 3);
      const cur = aggMap.get(l.compteNumero) || {
        numeroLocal: l.compteNumero,
        codeSyscohada: codeSysco,
        libelle: cpt?.libelle || l.compteLibelle,
        classe,
        total_debit: 0,
        total_credit: 0,
      };
      cur.total_debit += Number(l.debit) || 0;
      cur.total_credit += Number(l.credit) || 0;
      aggMap.set(l.compteNumero, cur);
    }
  }

  const balance: LigneBalanceEtendue[] = Array.from(aggMap.values())
    .sort((a, b) => a.numeroLocal.localeCompare(b.numeroLocal))
    .map((row) => ({
      exercice_id: exerciceCourant.id,
      numero: row.codeSyscohada,
      numeroLocal: row.numeroLocal,
      codeSyscohada: row.codeSyscohada,
      libelle: row.libelle,
      classe: row.classe,
      total_debit: row.total_debit,
      total_credit: row.total_credit,
      solde: row.total_debit - row.total_credit,
    }));

  const totalDebit = balance.reduce((s, r) => s + r.total_debit, 0);
  const totalCredit = balance.reduce((s, r) => s + r.total_credit, 0);

  // Génération de la Liasse Financière Complète (Bilan, Compte de Résultat/CPC, TFT, Indicateurs, 36 Notes)
  const etatsFinanciers = genererEtatsFinanciersSyscohada(balance, exerciceCourant, [exerciceCourant], {
    pays: refPays.paysOfficiel,
    paysCode: refPays.code,
    ministere: refPays.ministere,
    direction: refPays.directionFiscale,
    centreDepot: refPays.centreDepot,
    denomination: state.organization.name,
    sigle: state.organization.name.slice(0, 12).toUpperCase(),
    adresse: state.organization.address,
    telephone: state.organization.phone,
    nineaNif: state.organization.accountingTaxId || refPays.placeholderIdFiscal,
    activitePrincipale: "Boulangerie, Pâtisserie & Viennoiserie Artisanale",
  });

  return {
    pays,
    planComptable: plan,
    ecritures,
    balance,
    totalDebit,
    totalCredit,
    etatsFinanciers,
  };
}


"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Calculator,
  CheckCircle2,
  Download,
  Lock,
  MessageCircle,
  Plus,
  Printer,
  Users,
  Wallet,
  Globe,
} from "lucide-react";
import type {
  AccountingEntry,
  BakeryAppState,
  CashRegisterClosure,
  CustomAccountItem,
  DoubleEntryJournalItem,
  PaymentMethod,
  PayrollRecord,
} from "@/lib/types";
import type { CodePays } from "@/lib/comptabilite/referentielsPays";
import { formatMoney, PAYMENT_LABELS, ROLE_LABELS } from "@/lib/demo-store";
import { buildWhatsAppUrl, type ThermalReceiptData } from "@/lib/receipts";
import ThermalReceiptModal from "../ThermalReceiptModal";
import LiasseFiscalePanel from "./LiasseFiscalePanel";

interface AccountingViewProps {
  state: BakeryAppState;
  currentUserName: string;
  onAddEntry: (entry: Omit<AccountingEntry, "id" | "recordedBy" | "entryDate">) => void;
  onCloseRegister: (payload: Omit<CashRegisterClosure, "id" | "closureCode" | "closedAt" | "closedBy">) => void;
  onAddPayroll: (payload: Omit<PayrollRecord, "id" | "paidAt" | "recordedBy">) => void;
  onChangeAccountingCountry: (pays: CodePays) => void;
  onChangeAccountingTaxId: (taxId: string) => void;
  onAddDoubleEntry: (item: DoubleEntryJournalItem) => void;
  onDeleteDoubleEntry: (id: string) => void;
  onAddCustomAccount: (acc: CustomAccountItem) => void;
}

const PAYROLL_TYPE_LABEL: Record<PayrollRecord["recordType"], string> = {
  advance: "Avance sur salaire",
  salary: "Salaire mensuel",
  bonus: "Prime (Fournil / Nuit)",
};

export default function AccountingView({
  state,
  currentUserName,
  onAddEntry,
  onCloseRegister,
  onAddPayroll,
  onChangeAccountingCountry,
  onChangeAccountingTaxId,
  onAddDoubleEntry,
  onDeleteDoubleEntry,
  onAddCustomAccount,
}: AccountingViewProps) {
  const { currency } = state.organization;
  const [subTab, setSubTab] = useState<"ledger" | "liasse" | "zreport" | "payroll">("ledger");
  const [receiptModalData, setReceiptModalData] = useState<ThermalReceiptData | null>(null);

  // --- Écriture comptable ---
  const [showForm, setShowForm] = useState(false);
  const [entryType, setEntryType] = useState<"income" | "expense">("expense");
  const [category, setCategory] = useState("Approvisionnement Intrants");
  const [label, setLabel] = useState("");
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [refCode, setRefCode] = useState("");

  // --- Clôture de Caisse (Rapport Z) ---
  const cashIncome = state.accounting
    .filter((a) => a.entryType === "income" && a.paymentMethod === "cash")
    .reduce((s, a) => s + a.amount, 0);
  const cashExpense = state.accounting
    .filter((a) => a.entryType === "expense" && a.paymentMethod === "cash")
    .reduce((s, a) => s + a.amount, 0);
  const expectedCash = Math.max(0, cashIncome - cashExpense);

  const expectedMobileMoney = state.accounting
    .filter(
      (a) =>
        a.entryType === "income" &&
        ["wave", "orange_money", "mtn_momo", "moov_money"].includes(a.paymentMethod)
    )
    .reduce((s, a) => s + a.amount, 0);

  const [countedCashInput, setCountedCashInput] = useState(String(expectedCash));
  const [verifiedMobileInput, setVerifiedMobileInput] = useState(String(expectedMobileMoney));
  const [zNotes, setZNotes] = useState("");

  // --- Paie & Avances Équipe ---
  const [payUserId, setPayUserId] = useState(state.collaborators[0]?.id || "");
  const [payType, setPayType] = useState<PayrollRecord["recordType"]>("advance");
  const [payAmount, setPayAmount] = useState("25000");
  const [payMethod, setPayMethod] = useState<PaymentMethod>("wave");
  const [payNote, setPayNote] = useState("");

  const totalIncome = state.accounting
    .filter((a) => a.entryType === "income")
    .reduce((s, a) => s + a.amount, 0);
  const totalExpense = state.accounting
    .filter((a) => a.entryType === "expense")
    .reduce((s, a) => s + a.amount, 0);
  const netBalance = totalIncome - totalExpense;
  const marginPct = totalIncome > 0 ? Math.round((netBalance / totalIncome) * 100) : 0;

  const methodBreakdown = (Object.keys(PAYMENT_LABELS) as PaymentMethod[])
    .map((m) => ({
      method: m,
      label: PAYMENT_LABELS[m],
      total: state.accounting
        .filter((a) => a.entryType === "income" && a.paymentMethod === m)
        .reduce((s, a) => s + a.amount, 0),
    }))
    .filter((x) => x.total > 0);

  const countedCashVal = Number(countedCashInput) || 0;
  const verifiedMobileVal = Number(verifiedMobileInput) || 0;
  const cashVariance = countedCashVal - expectedCash;
  const mobileVariance = verifiedMobileVal - expectedMobileMoney;

  const buildZReportReceipt = (z: CashRegisterClosure): ThermalReceiptData => ({
    docType: "pos_receipt",
    reference: z.closureCode,
    organizationName: state.organization.name,
    organizationAddress: state.organization.address,
    organizationPhone: state.organization.phone,
    dateTime: z.closedAt,
    actorName: z.closedBy,
    customerName: "CLÔTURE DE CAISSE (RAPPORT Z)",
    customerPhone: state.organization.phone,
    items: [
      { name: "Total Recettes Journée", qty: 1, unitPrice: z.totalIncome },
      { name: "Cash Théorique Tiroir", qty: 1, unitPrice: z.expectedCash },
      { name: "Cash Compté Réel", qty: 1, unitPrice: z.countedCash },
      { name: "Mobile Money Vérifié", qty: 1, unitPrice: z.verifiedMobileMoney },
      { name: "Total Dépenses Journée", qty: 1, unitPrice: z.totalExpenses },
    ],
    totalAmount: z.netTreasury,
    notes: `Écart Cash : ${z.cashVariance >= 0 ? "+" : ""}${formatMoney(z.cashVariance, currency)} · Écart Mobile : ${z.mobileVariance >= 0 ? "+" : ""}${formatMoney(z.mobileVariance, currency)}${z.notes ? ` · ${z.notes}` : ""}`,
    currency,
  });

  const buildPayrollReceipt = (p: PayrollRecord): ThermalReceiptData => ({
    docType: "pos_receipt",
    reference: `PAIE-${p.id.slice(-5).toUpperCase()}`,
    organizationName: state.organization.name,
    organizationAddress: state.organization.address,
    organizationPhone: state.organization.phone,
    dateTime: p.paidAt,
    actorName: p.recordedBy,
    customerName: `${p.collaboratorName} (${p.roleLabel})`,
    items: [{ name: PAYROLL_TYPE_LABEL[p.recordType], qty: 1, unitPrice: p.amount }],
    totalAmount: p.amount,
    paymentMethod: p.paymentMethod,
    notes: p.note,
    currency,
  });

  const handleSubmitEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim() || !amount) return;
    onAddEntry({
      entryType,
      category,
      label: label.trim(),
      amount: Number(amount) || 0,
      paymentMethod,
      referenceCode: refCode.trim() || undefined,
    });
    setLabel("");
    setAmount("");
    setRefCode("");
    setShowForm(false);
  };

  const handleCloseZ = (e: React.FormEvent) => {
    e.preventDefault();
    onCloseRegister({
      expectedCash,
      countedCash: countedCashVal,
      cashVariance,
      expectedMobileMoney,
      verifiedMobileMoney: verifiedMobileVal,
      mobileVariance,
      totalIncome,
      totalExpenses: totalExpense,
      netTreasury: netBalance,
      notes: zNotes.trim() || undefined,
    });
    setZNotes("");
  };

  const handleSubmitPayroll = (e: React.FormEvent) => {
    e.preventDefault();
    const collab = state.collaborators.find((c) => c.id === payUserId);
    if (!collab || !payAmount) return;
    onAddPayroll({
      collaboratorId: collab.id,
      collaboratorName: collab.fullName,
      roleLabel: ROLE_LABELS[collab.role],
      recordType: payType,
      amount: Number(payAmount) || 0,
      paymentMethod: payMethod,
      note: payNote.trim() || undefined,
    });
    setPayNote("");
  };

  const handleExportCsv = () => {
    const header = "Date;Type;Catégorie;Libellé;Mode Paiement;Référence;Montant (FCFA);Auteur\n";
    const rows = state.accounting
      .map(
        (e) =>
          `${e.entryDate};${e.entryType === "income" ? "Recette" : "Dépense"};${e.category};${e.label.replace(/;/g, ",")};${PAYMENT_LABELS[e.paymentMethod]};${e.referenceCode || ""};${e.entryType === "income" ? e.amount : -e.amount};${e.recordedBy}`
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `d-lices-comptabilite-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#241813]">
            Comptabilité, Clôture Z de Caisse &amp; Paie Équipe
          </h1>
          <p className="text-sm text-[#6C594E]">
            Journal trésorerie, contrôle d&apos;écart espèces/Mobile Money (Rapport Z 58/80 mm) et suivi des avances &amp; salaires.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl bg-[#F2EBE0] p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setSubTab("ledger")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
                subTab === "ledger" ? "bg-[#221611] text-white" : "text-[#6C594E]"
              }`}
            >
              <Calculator className="h-3.5 w-3.5" /> Journal
            </button>
            <button
              type="button"
              onClick={() => setSubTab("liasse")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
                subTab === "liasse" ? "bg-[#221611] text-white" : "text-[#6C594E]"
              }`}
            >
              <Globe className="h-3.5 w-3.5" /> Liasse &amp; Plans Multi-Pays
            </button>
            <button
              type="button"
              onClick={() => setSubTab("zreport")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
                subTab === "zreport" ? "bg-[#C07324] text-white" : "text-[#6C594E]"
              }`}
            >
              <Lock className="h-3.5 w-3.5" /> Rapport Z ({state.closures.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab("payroll")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
                subTab === "payroll" ? "bg-[#221611] text-white" : "text-[#6C594E]"
              }`}
            >
              <Users className="h-3.5 w-3.5" /> Paie &amp; Avances ({state.payrollRecords.length})
            </button>
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            className="btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs"
          >
            <Download className="h-3.5 w-3.5" /> CSV
          </button>
        </div>
      </div>

      {/* Synthèse Financière */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="bakery-card p-5">
          <span className="flex items-center gap-1.5 text-xs font-semibold uppercase text-[#6C594E]">
            <ArrowDownLeft className="h-4 w-4 text-[#25694A]" /> Total Recettes
          </span>
          <p className="font-display mt-2 text-2xl font-bold text-[#25694A]">
            {formatMoney(totalIncome, currency)}
          </p>
        </div>
        <div className="bakery-card p-5">
          <span className="flex items-center gap-1.5 text-xs font-semibold uppercase text-[#6C594E]">
            <ArrowUpRight className="h-4 w-4 text-[#A64123]" /> Total Dépenses
          </span>
          <p className="font-display mt-2 text-2xl font-bold text-[#A64123]">
            {formatMoney(totalExpense, currency)}
          </p>
        </div>
        <div className="bakery-card bg-[#221611] p-5 text-white">
          <span className="flex items-center gap-1.5 text-xs font-semibold uppercase text-[#E9C186]">
            <Wallet className="h-4 w-4" /> Solde Net Trésorerie
          </span>
          <p className="font-display mt-2 text-2xl font-bold text-white">
            {formatMoney(netBalance, currency)}
          </p>
          <p className="mt-1 text-xs text-[#D8C7B8]">Marge nette estimée : {marginPct}%</p>
        </div>
      </div>

      {/* ONGLET 1 : JOURNAL & TRÉSORERIE */}
      {subTab === "ledger" && (
        <div className="space-y-5">
          <div className="bakery-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-[#241813]">
                Ventilation des Encaissements par Canal
              </h2>
              <button
                type="button"
                onClick={() => setShowForm((v) => !v)}
                className="btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs"
              >
                <Plus className="h-4 w-4" /> Nouvelle Écriture
              </button>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {methodBreakdown.map((item) => {
                const pct = totalIncome > 0 ? Math.round((item.total / totalIncome) * 100) : 0;
                return (
                  <div key={item.method} className="rounded-xl border border-[#EAE0D5] bg-[#FAF6F0]/70 p-3">
                    <p className="text-xs font-medium text-[#6C594E]">{item.label}</p>
                    <p className="font-display mt-1 text-base font-bold text-[#241813]">
                      {formatMoney(item.total, currency)}
                    </p>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E8DFD3]">
                      <div className="h-full rounded-full bg-[#C07324]" style={{ width: `${pct}%` }} />
                    </div>
                    <p className="mt-1 text-[10px] text-[#8F7C70]">{pct}% des recettes</p>
                  </div>
                );
              })}
            </div>
          </div>

          {showForm && (
            <form onSubmit={handleSubmitEntry} className="bakery-card grid grid-cols-1 gap-4 p-5 sm:grid-cols-3">
              <div>
                <label className="text-xs font-semibold text-[#6C594E]">Type d&apos;opération</label>
                <select
                  value={entryType}
                  onChange={(e) => setEntryType(e.target.value as "income" | "expense")}
                  className="input-warm mt-1 w-full px-3 py-2 text-sm"
                >
                  <option value="expense">Dépense / Charge</option>
                  <option value="income">Recette / Encaissement</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-[#6C594E]">Catégorie</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="input-warm mt-1 w-full px-3 py-2 text-sm"
                >
                  <option>Approvisionnement Intrants</option>
                  <option>Énergie &amp; Gasoil Four</option>
                  <option>Salaires &amp; Primes</option>
                  <option>Loyer &amp; Entretien</option>
                  <option>Ventes Comptoir (POS)</option>
                  <option>Distributeurs &amp; Kiosques</option>
                  <option>Acompte Cérémonie</option>
                  <option>Revente Retours en Vrac</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-[#6C594E]">Mode de paiement</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  className="input-warm mt-1 w-full px-3 py-2 text-sm"
                >
                  {(Object.keys(PAYMENT_LABELS) as PaymentMethod[]).map((k) => (
                    <option key={k} value={k}>
                      {PAYMENT_LABELS[k]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-[#6C594E]">Libellé détaillé</label>
                <input
                  type="text"
                  required
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  className="input-warm mt-1 w-full px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#6C594E]">Montant (FCFA) &amp; Réf.</label>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="input-warm w-full px-2.5 py-2 text-sm"
                  />
                  <input
                    type="text"
                    value={refCode}
                    onChange={(e) => setRefCode(e.target.value)}
                    placeholder="Réf."
                    className="input-warm w-full px-2.5 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 sm:col-span-3">
                <button type="button" onClick={() => setShowForm(false)} className="btn-secondary px-4 py-2 text-xs">
                  Annuler
                </button>
                <button type="submit" className="btn-primary px-5 py-2 text-xs">
                  Enregistrer
                </button>
              </div>
            </form>
          )}

          <div className="bakery-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#EAE0D5] bg-[#FAF6F0] text-xs uppercase text-[#6C594E]">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Catégorie &amp; Libellé</th>
                    <th className="px-4 py-3">Canal</th>
                    <th className="px-4 py-3">Auteur</th>
                    <th className="px-4 py-3 text-right">Montant</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2EBE0]">
                  {state.accounting.map((entry) => (
                    <tr key={entry.id} className="hover:bg-[#FAF6F0]/60">
                      <td className="px-4 py-3 font-mono-code text-xs text-[#6C594E]">
                        {entry.entryDate}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#241813]">{entry.label}</p>
                        <p className="text-xs text-[#8F7C70]">
                          {entry.category} {entry.referenceCode ? `· Réf. ${entry.referenceCode}` : ""}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#6C594E]">
                        {PAYMENT_LABELS[entry.paymentMethod]}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#6C594E]">{entry.recordedBy}</td>
                      <td
                        className={`px-4 py-3 text-right font-mono-code font-semibold ${
                          entry.entryType === "income" ? "text-[#25694A]" : "text-[#A64123]"
                        }`}
                      >
                        {entry.entryType === "income" ? "+" : "-"}
                        {formatMoney(entry.amount, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ONGLET 2 : CLÔTURE DE CAISSE JOURNALIÈRE (RAPPORT Z) */}
      {subTab === "zreport" && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <form onSubmit={handleCloseZ} className="bakery-card space-y-4 p-5 xl:col-span-6">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#241813]">
                Comptage &amp; Clôture de Caisse (Rapport Z)
              </h2>
              <p className="text-xs text-[#6C594E]">
                Comparez le tiroir-caisse physique et les soldes Mobile Money avec le théorique enregistré par {currentUserName}.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 rounded-xl bg-[#FAF6F0] p-4 sm:grid-cols-2">
              <div>
                <p className="text-[11px] font-semibold uppercase text-[#6C594E]">
                  Cash théorique tiroir
                </p>
                <p className="font-display mt-0.5 text-lg font-bold text-[#241813]">
                  {formatMoney(expectedCash, currency)}
                </p>
                <label className="mt-2 block text-xs font-semibold text-[#6C594E]">
                  Cash réellement compté (FCFA)
                </label>
                <input
                  type="number"
                  required
                  value={countedCashInput}
                  onChange={(e) => setCountedCashInput(e.target.value)}
                  className="input-warm mt-1 w-full px-3 py-2 text-sm font-bold"
                />
              </div>

              <div>
                <p className="text-[11px] font-semibold uppercase text-[#6C594E]">
                  Mobile Money théorique (Wave/OM/MoMo)
                </p>
                <p className="font-display mt-0.5 text-lg font-bold text-[#241813]">
                  {formatMoney(expectedMobileMoney, currency)}
                </p>
                <label className="mt-2 block text-xs font-semibold text-[#6C594E]">
                  Mobile Money vérifié sur téléphones
                </label>
                <input
                  type="number"
                  required
                  value={verifiedMobileInput}
                  onChange={(e) => setVerifiedMobileInput(e.target.value)}
                  className="input-warm mt-1 w-full px-3 py-2 text-sm font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div
                className={`rounded-xl border p-3 ${
                  cashVariance === 0
                    ? "border-[#25694A]/30 bg-[#EAF5EF] text-[#1E523A]"
                    : cashVariance > 0
                      ? "border-[#C07324]/30 bg-[#FDF3E4] text-[#8F5314]"
                      : "border-[#A64123]/30 bg-[#FEF2EE] text-[#A64123]"
                }`}
              >
                <p className="font-semibold">Écart Espèces</p>
                <p className="font-mono-code mt-0.5 text-sm font-bold">
                  {cashVariance > 0 ? "+" : ""}
                  {formatMoney(cashVariance, currency)}
                </p>
                <p className="mt-0.5 text-[10px]">
                  {cashVariance === 0 ? "Caisse juste" : cashVariance > 0 ? "Excédent" : "Manquant détecté"}
                </p>
              </div>

              <div
                className={`rounded-xl border p-3 ${
                  mobileVariance === 0
                    ? "border-[#25694A]/30 bg-[#EAF5EF] text-[#1E523A]"
                    : "border-[#A64123]/30 bg-[#FEF2EE] text-[#A64123]"
                }`}
              >
                <p className="font-semibold">Écart Mobile Money</p>
                <p className="font-mono-code mt-0.5 text-sm font-bold">
                  {mobileVariance > 0 ? "+" : ""}
                  {formatMoney(mobileVariance, currency)}
                </p>
                <p className="mt-0.5 text-[10px]">
                  {mobileVariance === 0 ? "Relevés conformes" : "Écart à justifier"}
                </p>
              </div>
            </div>

            {(cashVariance < 0 || mobileVariance < 0) && (
              <div className="flex items-start gap-2 rounded-xl border border-[#A64123]/30 bg-[#FEF2EE] p-3 text-xs text-[#A64123]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>Un manquant de caisse sera automatiquement signalé dans le journal d&apos;audit sécurité.</span>
              </div>
            )}

            <input
              type="text"
              value={zNotes}
              onChange={(e) => setZNotes(e.target.value)}
              placeholder="Observation de clôture (ex: rendu monnaie, billet froissé, transfert coffre...)"
              className="input-warm w-full px-3 py-2 text-xs"
            />

            <button
              type="submit"
              className="btn-primary flex w-full items-center justify-center gap-2 py-3 text-sm"
            >
              <CheckCircle2 className="h-4 w-4" />
              Valider &amp; Générer le Rapport Z de Caisse
            </button>
          </form>

          <div className="bakery-card p-5 xl:col-span-6">
            <h2 className="font-display text-lg font-semibold text-[#241813]">
              Historique des Rapports Z (Clôtures Journalières)
            </h2>
            <div className="mt-4 space-y-3">
              {state.closures.map((z) => {
                const zReceipt = buildZReportReceipt(z);
                return (
                  <div
                    key={z.id}
                    className="rounded-xl border border-[#EAE0D5] bg-[#FAF6F0]/80 p-4 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-mono-code rounded bg-[#221611] px-2 py-0.5 font-semibold text-[#F2C382]">
                          {z.closureCode}
                        </span>
                        <span className="ml-2 text-[#6C594E]">{z.closedAt}</span>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-semibold ${
                          z.cashVariance === 0 && z.mobileVariance === 0
                            ? "bg-[#EAF5EF] text-[#25694A]"
                            : "bg-[#FEF2EE] text-[#A64123]"
                        }`}
                      >
                        Écart Cash : {z.cashVariance >= 0 ? "+" : ""}
                        {formatMoney(z.cashVariance, currency)}
                      </span>
                    </div>

                    <div className="mt-2.5 grid grid-cols-3 gap-2 text-[11px] text-[#6C594E]">
                      <div>
                        Cash compté : <strong className="text-[#241813]">{formatMoney(z.countedCash, currency)}</strong>
                      </div>
                      <div>
                        Mobile Money :{" "}
                        <strong className="text-[#241813]">{formatMoney(z.verifiedMobileMoney, currency)}</strong>
                      </div>
                      <div>
                        Net : <strong className="text-[#25694A]">{formatMoney(z.netTreasury, currency)}</strong>
                      </div>
                    </div>

                    {z.notes && <p className="mt-1.5 italic text-[#8F7C70]">{z.notes}</p>}

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#EAE0D5] pt-2.5">
                      <span className="text-[11px] text-[#8F7C70]">Clôturé par {z.closedBy}</span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setReceiptModalData(zReceipt)}
                          className="btn-secondary inline-flex items-center gap-1 px-2.5 py-1 text-[11px]"
                        >
                          <Printer className="h-3.5 w-3.5" /> Rapport Z 58/80mm
                        </button>
                        <a
                          href={buildWhatsAppUrl(zReceipt)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-[#EAF5EF] px-2.5 py-1 text-[11px] font-semibold text-[#25694A]"
                        >
                          <MessageCircle className="h-3.5 w-3.5" /> WhatsApp Gérant
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ONGLET 3 : ÉQUIPE, AVANCES & PAIE */}
      {subTab === "payroll" && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <form onSubmit={handleSubmitPayroll} className="bakery-card space-y-4 p-5 xl:col-span-5">
            <h2 className="font-display text-lg font-semibold text-[#241813]">
              Enregistrer une Avance, Prime ou Salaire
            </h2>
            <p className="text-xs text-[#6C594E]">
              L&apos;opération crée automatiquement la dépense « Salaires &amp; Primes » en comptabilité et génère un reçu imprimable.
            </p>
            <div>
              <label className="text-xs font-semibold text-[#6C594E]">Collaborateur</label>
              <select
                value={payUserId}
                onChange={(e) => setPayUserId(e.target.value)}
                className="input-warm mt-1 w-full px-3 py-2 text-sm"
              >
                {state.collaborators.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.fullName} — {ROLE_LABELS[c.role]}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[#6C594E]">Nature</label>
                <select
                  value={payType}
                  onChange={(e) => setPayType(e.target.value as PayrollRecord["recordType"])}
                  className="input-warm mt-1 w-full px-3 py-2 text-xs"
                >
                  <option value="advance">Avance salaire</option>
                  <option value="salary">Salaire mensuel</option>
                  <option value="bonus">Prime fournil / nuit</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-[#6C594E]">Mode règlement</label>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                  className="input-warm mt-1 w-full px-3 py-2 text-xs"
                >
                  <option value="wave">Wave Mobile</option>
                  <option value="orange_money">Orange Money</option>
                  <option value="cash">Espèces (Cash)</option>
                  <option value="virement">Virement Bancaire</option>
                </select>
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-[#6C594E]">Montant versé (FCFA)</label>
              <input
                type="number"
                required
                min="500"
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className="input-warm mt-1 w-full px-3 py-2 text-sm font-bold"
              />
            </div>
            <input
              type="text"
              value={payNote}
              onChange={(e) => setPayNote(e.target.value)}
              placeholder="Note (ex: Avance quinzaine novembre / Prime 4 fournées nuit)"
              className="input-warm w-full px-3 py-2 text-xs"
            />
            <button type="submit" className="btn-primary flex w-full items-center justify-center gap-2 py-2.5 text-xs">
              <Plus className="h-4 w-4" /> Enregistrer &amp; Débiter Trésorerie
            </button>
          </form>

          <div className="bakery-card p-5 xl:col-span-7">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#241813]">
                Historique Paie, Avances &amp; Primes Équipe
              </h2>
              <span className="font-mono-code text-xs font-semibold text-[#A64123]">
                Total :{" "}
                {formatMoney(
                  state.payrollRecords.reduce((s, p) => s + p.amount, 0),
                  currency
                )}
              </span>
            </div>
            <div className="space-y-2.5">
              {state.payrollRecords.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#EAE0D5] bg-[#FAF6F0]/70 px-4 py-3 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[#241813]">{p.collaboratorName}</span>
                      <span className="rounded bg-[#FDF3E4] px-2 py-0.5 text-[10px] font-semibold text-[#C07324]">
                        {PAYROLL_TYPE_LABEL[p.recordType]}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[#6C594E]">
                      {p.roleLabel} · {PAYMENT_LABELS[p.paymentMethod]} · {p.paidAt}
                    </p>
                    {p.note && <p className="italic text-[#8F7C70]">{p.note}</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    <strong className="font-mono-code text-sm text-[#241813]">
                      {formatMoney(p.amount, currency)}
                    </strong>
                    <button
                      type="button"
                      onClick={() => setReceiptModalData(buildPayrollReceipt(p))}
                      className="btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px]"
                    >
                      <Printer className="h-3.5 w-3.5" /> Reçu
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {subTab === "liasse" && (
        <LiasseFiscalePanel
          state={state}
          onChangeCountry={onChangeAccountingCountry}
          onChangeTaxId={onChangeAccountingTaxId}
          onAddDoubleEntry={onAddDoubleEntry}
          onDeleteDoubleEntry={onDeleteDoubleEntry}
          onAddCustomAccount={onAddCustomAccount}
        />
      )}

      <ThermalReceiptModal data={receiptModalData} onClose={() => setReceiptModalData(null)} />
    </div>
  );
}

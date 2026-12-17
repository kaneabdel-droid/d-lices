"use client";

import { useState, useMemo } from "react";
import {
  BookOpen,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Globe,
  Layers,
  Plus,
  Printer,
  Scale,
  Search,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import type {
  BakeryAppState,
  CustomAccountItem,
  DoubleEntryJournalItem,
} from "@/lib/types";
import {
  LISTE_REFERENTIELS_PAYS,
  getReferentielPays,
  type CodePays,
} from "@/lib/comptabilite/referentielsPays";
import { buildBakeryAccountingBook } from "@/lib/comptabilite/plansComptables";

interface LiasseFiscalePanelProps {
  state: BakeryAppState;
  onChangeCountry: (pays: CodePays) => void;
  onChangeTaxId: (taxId: string) => void;
  onAddDoubleEntry: (item: DoubleEntryJournalItem) => void;
  onDeleteDoubleEntry: (id: string) => void;
  onAddCustomAccount: (acc: CustomAccountItem) => void;
}

function fmt(val: number): string {
  return Math.round(val || 0).toLocaleString("fr-FR");
}

export default function LiasseFiscalePanel({
  state,
  onChangeCountry,
  onChangeTaxId,
  onAddDoubleEntry,
  onDeleteDoubleEntry,
  onAddCustomAccount,
}: LiasseFiscalePanelProps) {
  const pays: CodePays = state.organization.accountingCountry || "SN";
  const refPays = getReferentielPays(pays);

  const [section, setSection] = useState<"liasse" | "balance" | "grand_livre" | "plan">("liasse");
  const [liasseTab, setLiasseTab] = useState<
    "fiche" | "bilan" | "resultat" | "tft" | "indicateurs" | "notes"
  >("bilan");

  const [taxIdDraft, setTaxIdDraft] = useState(state.organization.accountingTaxId || "");

  // Filtres Plan Comptable & Grand Livre
  const [planSearch, setPlanSearch] = useState("");
  const [planClasse, setPlanClasse] = useState<string>("all");
  const [glCompteFiltre, setGlCompteFiltre] = useState<string>("all");

  // Nouveau compte personnalisé
  const [showNewAcc, setShowNewAcc] = useState(false);
  const [newAccNum, setNewAccNum] = useState("");
  const [newAccLib, setNewAccLib] = useState("");
  const [newAccClasse, setNewAccClasse] = useState("6");

  // Nouvelle écriture manuelle en partie double
  const [showNewEntry, setShowNewEntry] = useState(false);
  const [entryDate, setEntryDate] = useState(new Date().toISOString().slice(0, 10));
  const [entryJournal, setEntryJournal] = useState<DoubleEntryJournalItem["journalCode"]>("OD");
  const [entryRef, setEntryRef] = useState("");
  const [entryLibelle, setEntryLibelle] = useState("");
  const [entryDebitCompte, setEntryDebitCompte] = useState("");
  const [entryCreditCompte, setEntryCreditCompte] = useState("");
  const [entryMontant, setEntryMontant] = useState("");

  const book = useMemo(() => buildBakeryAccountingBook(state, pays), [state, pays]);
  const ef = book.etatsFinanciers;

  const planFiltre = useMemo(() => {
    const q = planSearch.trim().toLowerCase();
    return book.planComptable.filter((c) => {
      const matchClasse = planClasse === "all" || String(c.classe) === planClasse;
      const matchQ =
        !q || c.numero.toLowerCase().includes(q) || c.libelle.toLowerCase().includes(q);
      return matchClasse && matchQ;
    });
  }, [book.planComptable, planSearch, planClasse]);

  const ecrituresFiltrees = useMemo(() => {
    if (glCompteFiltre === "all") return book.ecritures;
    return book.ecritures.filter((e) =>
      e.lignes.some((l) => l.compteNumero === glCompteFiltre)
    );
  }, [book.ecritures, glCompteFiltre]);

  const handleSaveNewAccount = (e: React.FormEvent) => {
    e.preventDefault();
    const num = newAccNum.trim();
    const lib = newAccLib.trim();
    if (!num || !lib) return;
    onAddCustomAccount({
      numero: num,
      libelle: lib,
      classe: Number(newAccClasse) || 6,
      codeSyscohada: num.slice(0, 3),
    });
    setNewAccNum("");
    setNewAccLib("");
    setShowNewAcc(false);
  };

  const handleSaveDoubleEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const mnt = Math.round(Number(entryMontant) || 0);
    if (!entryLibelle.trim() || !entryDebitCompte || !entryCreditCompte || mnt <= 0) return;
    if (entryDebitCompte === entryCreditCompte) return;
    const cD = book.planComptable.find((c) => c.numero === entryDebitCompte);
    const cC = book.planComptable.find((c) => c.numero === entryCreditCompte);
    if (!cD || !cC) return;

    onAddDoubleEntry({
      id: `man-${Date.now()}`,
      date: entryDate,
      journalCode: entryJournal,
      pieceRef: entryRef.trim() || `OD-${Date.now().toString().slice(-4)}`,
      libelle: entryLibelle.trim(),
      source: "manual",
      lignes: [
        { compteNumero: cD.numero, compteLibelle: cD.libelle, debit: mnt, credit: 0 },
        { compteNumero: cC.numero, compteLibelle: cC.libelle, debit: 0, credit: mnt },
      ],
    });
    setEntryLibelle("");
    setEntryRef("");
    setEntryMontant("");
    setShowNewEntry(false);
  };

  const handleExportBalanceCsv = () => {
    const header = `Compte (${refPays.code});Correspondance SYSCOHADA;Libelle;Classe;Total Debit;Total Credit;Solde Debiteur;Solde Crediteur\n`;
    const rows = book.balance
      .map(
        (b) =>
          `${b.numeroLocal};${b.codeSyscohada};${b.libelle.replace(/;/g, ",")};${b.classe};${b.total_debit};${b.total_credit};${b.solde > 0 ? b.solde : 0};${b.solde < 0 ? Math.abs(b.solde) : 0}`
      )
      .join("\n");
    const blob = new Blob(["\uFEFF" + header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `d-lices-balance-${pays.toLowerCase()}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportLiasseCsv = () => {
    const lines: string[] = [
      `${refPays.titres.liasse}`,
      `Entreprise;${state.organization.name};${refPays.labelIdFiscal};${ef.fiche.nineaNif}`,
      `Referentiel;${refPays.referentielComptable};Exercice;${ef.exerciceN.libelle}`,
      "",
      "=== BILAN ACTIF ===",
      "Ref;Poste;Note;Brut N;Amort/Prov N;Net N",
      ...ef.bilanActif.map(
        (p) => `${p.ref};${p.libelle.replace(/;/g, ",")};${p.note};${p.brutN};${p.amortN};${p.netN}`
      ),
      "",
      "=== BILAN PASSIF ===",
      "Ref;Poste;Note;Net N",
      ...ef.bilanPassif.map(
        (p) => `${p.ref};${p.libelle.replace(/;/g, ",")};${p.note};${p.netN}`
      ),
      "",
      "=== COMPTE DE RESULTAT / CPC ===",
      "Ref;Poste;Note;Montant N",
      ...ef.compteResultat.map(
        (p) => `${p.ref};${p.libelle.replace(/;/g, ",")};${p.note};${p.montantN}`
      ),
      "",
      "=== TABLEAU DES FLUX DE TRESORERIE (TFT) ===",
      "Ref;Rubrique;Montant N",
      ...ef.tft.map((t) => `${t.ref};${t.libelle.replace(/;/g, ",")};${t.montantN}`),
    ];
    const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `d-lices-liasse-${pays.toLowerCase()}-${ef.exerciceN.libelle.replace(/\s+/g, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const equilibreBilanOk = Math.abs(ef.controles.equilibreBilanN) < 1;

  return (
    <div className="space-y-5">
      {/* BANDEAU SÉLECTEUR DE RÉFÉRENTIEL PAYS */}
      <div className="rounded-2xl border border-[#E9DFCF] bg-white p-4 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-[#221611] p-2.5 text-white">
              <Globe className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-[#241813]">
                Comptabilité Générale &amp; Liasse Fiscale Multi-Pays
              </h2>
              <p className="text-xs text-[#6C594E]">
                {refPays.drapeau} {refPays.referentielComptable} — {refPays.directionFiscale}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={pays}
              onChange={(e) => onChangeCountry(e.target.value as CodePays)}
              aria-label="Référentiel comptable pays"
              className="rounded-xl border border-[#E2D6C3] bg-[#FAF6F0] px-3 py-2 text-xs font-bold text-[#241813]"
            >
              {LISTE_REFERENTIELS_PAYS.map((r) => (
                <option key={r.code} value={r.code}>
                  {r.drapeau} {r.nom}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={taxIdDraft}
                onChange={(e) => setTaxIdDraft(e.target.value)}
                onBlur={() => onChangeTaxId(taxIdDraft.trim())}
                placeholder={refPays.labelIdFiscal}
                className="w-48 rounded-xl border border-[#E2D6C3] bg-white px-3 py-2 text-xs text-[#241813] font-mono"
              />
            </div>
          </div>
        </div>

        {/* Navigation interne Compta */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F0E7D8] pt-3">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "liasse", label: "Liasse & États Financiers", icon: FileText },
              { id: "balance", label: `Balance (${book.balance.length})`, icon: Scale },
              { id: "grand_livre", label: `Écritures & Grand Livre (${book.ecritures.length})`, icon: BookOpen },
              { id: "plan", label: `Plan Comptable (${book.planComptable.length})`, icon: Layers },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSection(tab.id as typeof section)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    section === tab.id
                      ? "bg-[#C07324] text-white shadow-xs"
                      : "bg-[#F5EFE6] text-[#6C594E] hover:bg-[#EAE0D0]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" /> {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                equilibreBilanOk
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : "bg-amber-50 text-amber-700 border border-amber-200"
              }`}
            >
              {equilibreBilanOk ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" /> Bilan équilibré
                </>
              ) : (
                <>
                  <AlertTriangle className="h-3.5 w-3.5" /> Écart : {fmt(ef.controles.equilibreBilanN)}
                </>
              )}
            </span>
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* 1. LIASSE & ÉTATS FINANCIERS                                      */}
      {/* ================================================================= */}
      {section === "liasse" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: "fiche", label: "Fiche d'identification" },
                { id: "bilan", label: "Bilan (Actif / Passif)" },
                { id: "resultat", label: pays === "MA" ? "CPC (Résultat)" : "Compte de Résultat (SIG)" },
                { id: "tft", label: "Flux de Trésorerie (TFT)" },
                { id: "indicateurs", label: "Indicateurs & Ratios" },
                { id: "notes", label: `Notes Annexées (${ef.notesAnnexees.filter((n) => n.statut === "A").length})` },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setLiasseTab(st.id as typeof liasseTab)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    liasseTab === st.id
                      ? "bg-[#241813] text-white"
                      : "bg-white border border-[#E5DAC8] text-[#5C493F] hover:bg-[#FAF6F0]"
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 print:hidden">
              <button
                type="button"
                onClick={handleExportLiasseCsv}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2D6C3] bg-white px-3 py-2 text-xs font-semibold text-[#241813] hover:bg-[#FAF6F0]"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" /> Export CSV Liasse
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#241813] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#3A271F]"
              >
                <Printer className="h-3.5 w-3.5" /> Imprimer / PDF Liasse
              </button>
            </div>
          </div>

          {/* En-tête officielle du pays */}
          <div className="rounded-2xl border border-[#E9DFCF] bg-white p-5 shadow-xs space-y-5">
            <div className="border-b-2 border-[#241813] pb-3 text-center space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#6C594E]">
                {refPays.drapeau} {refPays.paysOfficiel} — {refPays.ministere}
              </p>
              <p className="text-xs font-semibold text-[#6C594E]">{refPays.directionFiscale}</p>
              <h3 className="font-display text-lg font-bold text-[#241813] pt-1">
                {refPays.titres.liasse}
              </h3>
              <p className="text-xs text-[#6C594E]">
                {state.organization.name} · {ef.exerciceN.libelle} · {refPays.labelIdFiscal} :{" "}
                <span className="font-mono font-bold text-[#241813]">{ef.fiche.nineaNif}</span> · Unité :{" "}
                <span className="font-bold">{refPays.deviseSymbole}</span>
              </p>
            </div>

            {/* KPI de synthèse */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl bg-[#FAF6F0] border border-[#EAE0D0] p-3">
                <p className="text-[11px] text-[#6C594E]">Total Actif Net</p>
                <p className="text-base font-bold font-mono text-[#241813]">
                  {fmt(ef.totalActifN.net)} {refPays.deviseSymbole}
                </p>
              </div>
              <div className="rounded-xl bg-[#FAF6F0] border border-[#EAE0D0] p-3">
                <p className="text-[11px] text-[#6C594E]">Total Passif</p>
                <p className="text-base font-bold font-mono text-[#241813]">
                  {fmt(ef.totalPassifN)} {refPays.deviseSymbole}
                </p>
              </div>
              <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3">
                <p className="text-[11px] text-emerald-800">Résultat Net</p>
                <p className={`text-base font-bold font-mono ${ef.controles.resultatNetN >= 0 ? "text-emerald-700" : "text-red-700"}`}>
                  {ef.controles.resultatNetN >= 0 ? "+" : ""}
                  {fmt(ef.controles.resultatNetN)} {refPays.deviseSymbole}
                </p>
              </div>
              <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-3">
                <p className="text-[11px] text-amber-800">Trésorerie Nette</p>
                <p className="text-base font-bold font-mono text-amber-900">
                  {fmt(ef.controles.tresorerieNetteN)} {refPays.deviseSymbole}
                </p>
              </div>
            </div>

            {/* FEUILLET : FICHE D'IDENTIFICATION */}
            {liasseTab === "fiche" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="rounded-xl border border-[#EAE0D0] p-4 space-y-2">
                  <h4 className="font-bold text-sm text-[#241813] border-b border-[#EAE0D0] pb-1.5">
                    Identification de l&apos;établissement
                  </h4>
                  <div className="flex justify-between"><span className="text-[#6C594E]">Dénomination :</span><span className="font-bold">{ef.fiche.denomination}</span></div>
                  <div className="flex justify-between"><span className="text-[#6C594E]">Activité principale :</span><span className="font-semibold">{ef.fiche.activitePrincipale}</span></div>
                  <div className="flex justify-between"><span className="text-[#6C594E]">Adresse :</span><span>{ef.fiche.adresse}</span></div>
                  <div className="flex justify-between"><span className="text-[#6C594E]">Téléphone :</span><span className="font-mono">{ef.fiche.telephone}</span></div>
                  <div className="flex justify-between"><span className="text-[#6C594E]">{refPays.labelIdFiscal} :</span><span className="font-mono font-bold">{ef.fiche.nineaNif}</span></div>
                  <div className="flex justify-between"><span className="text-[#6C594E]">Exercice :</span><span>{ef.exerciceN.date_debut} au {ef.exerciceN.date_fin}</span></div>
                </div>
                <div className="rounded-xl border border-[#EAE0D0] p-4 space-y-2">
                  <h4 className="font-bold text-sm text-[#241813] border-b border-[#EAE0D0] pb-1.5">
                    Documents constitutifs de la liasse ({refPays.systeme})
                  </h4>
                  <ul className="space-y-1.5 list-disc pl-4 text-[#4A3B33]">
                    {refPays.documentsDeposes.map((doc) => (
                      <li key={doc}>{doc}</li>
                    ))}
                  </ul>
                  <p className="pt-2 text-[11px] text-[#6C594E] italic">{refPays.titres.certification}</p>
                </div>
              </div>
            )}

            {/* FEUILLET : BILAN ACTIF & PASSIF */}
            {liasseTab === "bilan" && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="overflow-x-auto rounded-xl border border-[#EAE0D0]">
                  <div className="bg-[#241813] px-3 py-2 text-xs font-bold text-white">
                    ACTIF — {refPays.titres.bilan}
                  </div>
                  <table className="w-full text-xs">
                    <thead className="bg-[#FAF6F0] text-[#5C493F]">
                      <tr>
                        <th className="px-2 py-2 text-left">Réf</th>
                        <th className="px-2 py-2 text-left">Poste</th>
                        <th className="px-2 py-2 text-right">Brut N</th>
                        <th className="px-2 py-2 text-right">Amort.</th>
                        <th className="px-2 py-2 text-right">Net N</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0E7D8]">
                      {ef.bilanActif
                        .filter((p) => p.estTotal || p.brutN !== 0 || p.netN !== 0)
                        .map((p) => (
                          <tr
                            key={p.ref}
                            className={p.estTotal ? "bg-[#F5EFE6] font-bold text-[#241813]" : ""}
                          >
                            <td className="px-2 py-1.5 font-mono text-[11px]">{p.ref}</td>
                            <td className="px-2 py-1.5">{p.libelle}</td>
                            <td className="px-2 py-1.5 text-right font-mono">{fmt(p.brutN)}</td>
                            <td className="px-2 py-1.5 text-right font-mono">{fmt(p.amortN)}</td>
                            <td className="px-2 py-1.5 text-right font-mono font-bold">{fmt(p.netN)}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>

                <div className="overflow-x-auto rounded-xl border border-[#EAE0D0]">
                  <div className="bg-[#C07324] px-3 py-2 text-xs font-bold text-white">
                    PASSIF — {refPays.titres.bilan}
                  </div>
                  <table className="w-full text-xs">
                    <thead className="bg-[#FAF6F0] text-[#5C493F]">
                      <tr>
                        <th className="px-2 py-2 text-left">Réf</th>
                        <th className="px-2 py-2 text-left">Poste</th>
                        <th className="px-2 py-2 text-center">Note</th>
                        <th className="px-2 py-2 text-right">Net N</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0E7D8]">
                      {ef.bilanPassif
                        .filter((p) => p.estTotal || p.netN !== 0)
                        .map((p) => (
                          <tr
                            key={p.ref}
                            className={p.estTotal ? "bg-[#F5EFE6] font-bold text-[#241813]" : ""}
                          >
                            <td className="px-2 py-1.5 font-mono text-[11px]">{p.ref}</td>
                            <td className="px-2 py-1.5">{p.libelle}</td>
                            <td className="px-2 py-1.5 text-center text-[#6C594E]">{p.note}</td>
                            <td className="px-2 py-1.5 text-right font-mono font-bold">{fmt(p.netN)}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* FEUILLET : COMPTE DE RÉSULTAT / CPC */}
            {liasseTab === "resultat" && (
              <div className="overflow-x-auto rounded-xl border border-[#EAE0D0]">
                <div className="bg-[#241813] px-3 py-2 text-xs font-bold text-white">
                  {refPays.titres.compteResultat}
                </div>
                <table className="w-full text-xs">
                  <thead className="bg-[#FAF6F0] text-[#5C493F]">
                    <tr>
                      <th className="px-3 py-2 text-left">Réf</th>
                      <th className="px-3 py-2 text-left">Libellé / Solde Intermédiaire de Gestion (SIG)</th>
                      <th className="px-3 py-2 text-center">Note</th>
                      <th className="px-3 py-2 text-right">Montant N ({refPays.deviseSymbole})</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0E7D8]">
                    {ef.compteResultat
                      .filter((p) => p.type === "sig" || p.estTotal || p.montantN !== 0)
                      .map((p) => (
                        <tr
                          key={p.ref}
                          className={
                            p.type === "sig" || p.estTotal
                              ? "bg-[#F5EFE6] font-bold text-[#241813]"
                              : ""
                          }
                        >
                          <td className="px-3 py-2 font-mono">{p.ref}</td>
                          <td className="px-3 py-2">{p.libelle}</td>
                          <td className="px-3 py-2 text-center text-[#6C594E]">{p.note}</td>
                          <td
                            className={`px-3 py-2 text-right font-mono font-bold ${
                              p.ref === "XI"
                                ? p.montantN >= 0
                                  ? "text-emerald-700"
                                  : "text-red-700"
                                : ""
                            }`}
                          >
                            {fmt(p.montantN)}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* FEUILLET : TABLEAU DES FLUX DE TRÉSORERIE */}
            {liasseTab === "tft" && (
              <div className="overflow-x-auto rounded-xl border border-[#EAE0D0]">
                <div className="bg-[#241813] px-3 py-2 text-xs font-bold text-white">
                  {refPays.titres.fluxTresorerie}
                </div>
                <table className="w-full text-xs">
                  <thead className="bg-[#FAF6F0] text-[#5C493F]">
                    <tr>
                      <th className="px-3 py-2 text-left">Réf</th>
                      <th className="px-3 py-2 text-left">Rubrique</th>
                      <th className="px-3 py-2 text-right">Montant N ({refPays.deviseSymbole})</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0E7D8]">
                    {ef.tft.map((t) => (
                      <tr
                        key={t.ref}
                        className={
                          t.type === "total"
                            ? "bg-[#F5EFE6] font-bold text-[#241813]"
                            : t.type === "sous_total"
                              ? "bg-[#FAF6F0] font-semibold"
                              : ""
                        }
                      >
                        <td className="px-3 py-2 font-mono">{t.ref}</td>
                        <td className="px-3 py-2">{t.libelle}</td>
                        <td className="px-3 py-2 text-right font-mono font-bold">{fmt(t.montantN)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* FEUILLET : INDICATEURS & RATIOS (NOTE 34) */}
            {liasseTab === "indicateurs" && (
              <div className="overflow-x-auto rounded-xl border border-[#EAE0D0]">
                <table className="w-full text-xs">
                  <thead className="bg-[#FAF6F0] text-[#5C493F]">
                    <tr>
                      <th className="px-3 py-2 text-left">Code</th>
                      <th className="px-3 py-2 text-left">Indicateur financier</th>
                      <th className="px-3 py-2 text-right">Valeur N</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0E7D8]">
                    {ef.indicateurs.map((ind, idx) => (
                      <tr
                        key={`${ind.code}-${idx}`}
                        className={
                          ind.type === "titre"
                            ? "bg-[#241813] text-white font-bold"
                            : ind.type === "total" || ind.type === "sous_total"
                              ? "bg-[#F5EFE6] font-bold"
                              : ""
                        }
                      >
                        <td className="px-3 py-2 font-mono">{ind.code}</td>
                        <td className="px-3 py-2">{ind.libelle}</td>
                        <td className="px-3 py-2 text-right font-mono font-semibold">
                          {typeof ind.montantN === "number"
                            ? `${fmt(ind.montantN)} ${ind.unite || ""}`
                            : ind.montantN}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* FEUILLET : NOTES ANNEXÉES */}
            {liasseTab === "notes" && (
              <div className="space-y-3">
                <p className="text-xs text-[#6C594E]">
                  {refPays.titres.notesAnnexees} — Notes actives (statut A) générées automatiquement depuis votre balance :
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {ef.notesAnnexees
                    .filter((n) => n.statut === "A")
                    .map((note) => (
                      <div key={note.id} className="rounded-xl border border-[#EAE0D0] p-3.5 space-y-2 text-xs">
                        <div className="flex items-center justify-between border-b border-[#F0E7D8] pb-1.5">
                          <span className="font-bold text-[#241813]">
                            Note {note.numero} — {note.nomNote}
                          </span>
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                            Applicable
                          </span>
                        </div>
                        {note.items.length > 0 ? (
                          <div className="space-y-1">
                            {note.items.slice(0, 6).map((it, i) => (
                              <div key={i} className="flex justify-between gap-2">
                                <span className="text-[#5C493F] truncate">{it.intitule}</span>
                                <span className="font-mono font-semibold shrink-0">
                                  {typeof it.montantN === "number" ? fmt(it.montantN) : it.montantN}
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-[#6C594E] italic">{note.description || "Détail inclus dans la balance."}</p>
                        )}
                      </div>
                    ))}
                </div>
              </div>
            )}

            <p className="text-center text-[10px] text-[#8A7568] border-t border-[#F0E7D8] pt-2">
              {refPays.titres.piedPage}
            </p>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* 2. BALANCE GÉNÉRALE (6 COLONNES)                                  */}
      {/* ================================================================= */}
      {section === "balance" && (
        <div className="rounded-2xl border border-[#E9DFCF] bg-white p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-bold text-[#241813]">
                Balance Générale des Comptes ({refPays.nomCourt})
              </h3>
              <p className="text-xs text-[#6C594E]">
                Total Débit : <strong className="font-mono">{fmt(book.totalDebit)}</strong> · Total Crédit :{" "}
                <strong className="font-mono">{fmt(book.totalCredit)}</strong> ({refPays.deviseSymbole})
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportBalanceCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2D6C3] bg-[#FAF6F0] px-3 py-2 text-xs font-bold text-[#241813] hover:bg-[#EFE6D8]"
            >
              <Download className="h-3.5 w-3.5" /> Exporter Balance CSV
            </button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#EAE0D0]">
            <table className="w-full text-xs">
              <thead className="bg-[#FAF6F0] text-[#5C493F]">
                <tr>
                  <th className="px-3 py-2.5 text-left">Compte ({refPays.code})</th>
                  <th className="px-3 py-2.5 text-left">Libellé du compte</th>
                  <th className="px-3 py-2.5 text-center">Cl.</th>
                  <th className="px-3 py-2.5 text-right">Total Débit</th>
                  <th className="px-3 py-2.5 text-right">Total Crédit</th>
                  <th className="px-3 py-2.5 text-right">Solde Débiteur</th>
                  <th className="px-3 py-2.5 text-right">Solde Créditeur</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0E7D8]">
                {book.balance.map((row) => (
                  <tr key={row.numeroLocal} className="hover:bg-[#FAF6F0]/60">
                    <td className="px-3 py-2 font-mono font-bold text-[#241813]">{row.numeroLocal}</td>
                    <td className="px-3 py-2 text-[#3A2B24]">{row.libelle}</td>
                    <td className="px-3 py-2 text-center text-[#6C594E]">{row.classe}</td>
                    <td className="px-3 py-2 text-right font-mono">{fmt(row.total_debit)}</td>
                    <td className="px-3 py-2 text-right font-mono">{fmt(row.total_credit)}</td>
                    <td className="px-3 py-2 text-right font-mono font-semibold text-emerald-700">
                      {row.solde > 0 ? fmt(row.solde) : "—"}
                    </td>
                    <td className="px-3 py-2 text-right font-mono font-semibold text-[#C07324]">
                      {row.solde < 0 ? fmt(Math.abs(row.solde)) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-[#F5EFE6] font-bold text-[#241813]">
                <tr>
                  <td colSpan={3} className="px-3 py-2.5">TOTAUX BALANCE</td>
                  <td className="px-3 py-2.5 text-right font-mono">{fmt(book.totalDebit)}</td>
                  <td className="px-3 py-2.5 text-right font-mono">{fmt(book.totalCredit)}</td>
                  <td className="px-3 py-2.5 text-right font-mono">
                    {fmt(book.balance.reduce((s, r) => s + (r.solde > 0 ? r.solde : 0), 0))}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono">
                    {fmt(book.balance.reduce((s, r) => s + (r.solde < 0 ? Math.abs(r.solde) : 0), 0))}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* 3. ÉCRITURES EN PARTIE DOUBLE & GRAND LIVRE                       */}
      {/* ================================================================= */}
      {section === "grand_livre" && (
        <div className="rounded-2xl border border-[#E9DFCF] bg-white p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={glCompteFiltre}
                onChange={(e) => setGlCompteFiltre(e.target.value)}
                className="rounded-xl border border-[#E2D6C3] bg-[#FAF6F0] px-3 py-2 text-xs font-semibold text-[#241813]"
              >
                <option value="all">Tous les comptes (Journal Général)</option>
                {book.planComptable.map((c) => (
                  <option key={c.numero} value={c.numero}>
                    {c.numero} — {c.libelle}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setShowNewEntry((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#C07324] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#A6611C]"
            >
              <Plus className="h-3.5 w-3.5" /> Nouvelle écriture (OD / Partie double)
            </button>
          </div>

          {showNewEntry && (
            <form
              onSubmit={handleSaveDoubleEntry}
              className="rounded-xl border border-[#E2D6C3] bg-[#FAF6F0] p-4 space-y-3 text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold text-[#5C493F] mb-1">Date</label>
                  <input
                    type="date"
                    value={entryDate}
                    onChange={(e) => setEntryDate(e.target.value)}
                    required
                    className="w-full rounded-lg border border-[#E2D6C3] bg-white px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#5C493F] mb-1">Journal</label>
                  <select
                    value={entryJournal}
                    onChange={(e) => setEntryJournal(e.target.value as DoubleEntryJournalItem["journalCode"])}
                    className="w-full rounded-lg border border-[#E2D6C3] bg-white px-2.5 py-1.5"
                  >
                    <option value="OD">OD (Opérations Diverses)</option>
                    <option value="BQ">BQ (Banque)</option>
                    <option value="CA">CA (Caisse)</option>
                    <option value="AC">AC (Achats)</option>
                    <option value="VT">VT (Ventes)</option>
                    <option value="PA">PA (Paie)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#5C493F] mb-1">N° Pièce</label>
                  <input
                    type="text"
                    value={entryRef}
                    onChange={(e) => setEntryRef(e.target.value)}
                    placeholder="Ex: OD-2026-01"
                    className="w-full rounded-lg border border-[#E2D6C3] bg-white px-2.5 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#5C493F] mb-1">Montant ({refPays.deviseSymbole})</label>
                  <input
                    type="number"
                    min="1"
                    value={entryMontant}
                    onChange={(e) => setEntryMontant(e.target.value)}
                    required
                    placeholder="Ex: 150000"
                    className="w-full rounded-lg border border-[#E2D6C3] bg-white px-2.5 py-1.5 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#5C493F] mb-1">Libellé de l&apos;écriture</label>
                <input
                  type="text"
                  value={entryLibelle}
                  onChange={(e) => setEntryLibelle(e.target.value)}
                  required
                  placeholder="Ex: Dotation amortissement four rotatif ou Apport capital"
                  className="w-full rounded-lg border border-[#E2D6C3] bg-white px-2.5 py-1.5"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#5C493F] mb-1">Compte au DÉBIT</label>
                  <select
                    value={entryDebitCompte}
                    onChange={(e) => setEntryDebitCompte(e.target.value)}
                    required
                    className="w-full rounded-lg border border-[#E2D6C3] bg-white px-2.5 py-1.5"
                  >
                    <option value="">— Choisir compte débité —</option>
                    {book.planComptable.map((c) => (
                      <option key={c.numero} value={c.numero}>
                        {c.numero} — {c.libelle}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#5C493F] mb-1">Compte au CRÉDIT</label>
                  <select
                    value={entryCreditCompte}
                    onChange={(e) => setEntryCreditCompte(e.target.value)}
                    required
                    className="w-full rounded-lg border border-[#E2D6C3] bg-white px-2.5 py-1.5"
                  >
                    <option value="">— Choisir compte crédité —</option>
                    {book.planComptable.map((c) => (
                      <option key={c.numero} value={c.numero}>
                        {c.numero} — {c.libelle}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewEntry(false)}
                  className="rounded-lg border border-[#E2D6C3] bg-white px-3 py-1.5 font-semibold"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#241813] px-4 py-1.5 font-bold text-white"
                >
                  Valider l&apos;écriture équilibrée
                </button>
              </div>
            </form>
          )}

          <div className="overflow-x-auto rounded-xl border border-[#EAE0D0]">
            <table className="w-full text-xs">
              <thead className="bg-[#FAF6F0] text-[#5C493F]">
                <tr>
                  <th className="px-3 py-2 text-left">Date</th>
                  <th className="px-3 py-2 text-left">Jnl / Pièce</th>
                  <th className="px-3 py-2 text-left">Compte</th>
                  <th className="px-3 py-2 text-left">Libellé</th>
                  <th className="px-3 py-2 text-right">Débit</th>
                  <th className="px-3 py-2 text-right">Crédit</th>
                  <th className="px-3 py-2 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0E7D8]">
                {ecrituresFiltrees.slice(0, 120).flatMap((ec) =>
                  ec.lignes.map((l, idx) => (
                    <tr key={`${ec.id}-${idx}`} className="hover:bg-[#FAF6F0]/50">
                      <td className="px-3 py-1.5 font-mono text-[#6C594E]">{idx === 0 ? ec.date : ""}</td>
                      <td className="px-3 py-1.5 font-mono text-[11px]">
                        {idx === 0 ? `${ec.journalCode} · ${ec.pieceRef}` : ""}
                      </td>
                      <td className="px-3 py-1.5 font-mono font-semibold text-[#241813]">
                        {l.compteNumero} <span className="font-sans font-normal text-[#6C594E]">— {l.compteLibelle}</span>
                      </td>
                      <td className="px-3 py-1.5 text-[#3A2B24]">{idx === 0 ? ec.libelle : ""}</td>
                      <td className="px-3 py-1.5 text-right font-mono">
                        {l.debit > 0 ? fmt(l.debit) : ""}
                      </td>
                      <td className="px-3 py-1.5 text-right font-mono">
                        {l.credit > 0 ? fmt(l.credit) : ""}
                      </td>
                      <td className="px-3 py-1.5 text-center">
                        {idx === 0 && ec.source === "manual" ? (
                          <button
                            type="button"
                            onClick={() => onDeleteDoubleEntry(ec.id)}
                            className="text-red-600 hover:text-red-800 p-1"
                            title="Supprimer cette écriture manuelle"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        ) : idx === 0 ? (
                          <span className="text-[10px] text-[#8A7568]">Auto</span>
                        ) : null}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* 4. PLAN COMPTABLE MULTI-RÉFÉRENTIELS                              */}
      {/* ================================================================= */}
      {section === "plan" && (
        <div className="rounded-2xl border border-[#E9DFCF] bg-white p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#8A7568]" />
                <input
                  type="text"
                  value={planSearch}
                  onChange={(e) => setPlanSearch(e.target.value)}
                  placeholder="Rechercher un numéro ou libellé de compte…"
                  className="w-full rounded-xl border border-[#E2D6C3] bg-[#FAF6F0] pl-8 pr-3 py-2 text-xs text-[#241813]"
                />
              </div>
              <select
                value={planClasse}
                onChange={(e) => setPlanClasse(e.target.value)}
                className="rounded-xl border border-[#E2D6C3] bg-[#FAF6F0] px-3 py-2 text-xs font-semibold text-[#241813]"
              >
                <option value="all">Toutes les classes</option>
                {[1, 2, 3, 4, 5, 6, 7].map((cl) => (
                  <option key={cl} value={String(cl)}>
                    Classe {cl}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setShowNewAcc((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#241813] px-3.5 py-2 text-xs font-bold text-white"
            >
              <Plus className="h-3.5 w-3.5" /> Ajouter un compte
            </button>
          </div>

          {showNewAcc && (
            <form
              onSubmit={handleSaveNewAccount}
              className="grid grid-cols-1 sm:grid-cols-4 gap-3 rounded-xl border border-[#E2D6C3] bg-[#FAF6F0] p-3 text-xs"
            >
              <input
                type="text"
                value={newAccNum}
                onChange={(e) => setNewAccNum(e.target.value)}
                required
                placeholder="Numéro (ex: 605800)"
                className="rounded-lg border border-[#E2D6C3] bg-white px-2.5 py-1.5 font-mono"
              />
              <input
                type="text"
                value={newAccLib}
                onChange={(e) => setNewAccLib(e.target.value)}
                required
                placeholder="Libellé du compte"
                className="sm:col-span-2 rounded-lg border border-[#E2D6C3] bg-white px-2.5 py-1.5"
              />
              <div className="flex gap-2">
                <select
                  value={newAccClasse}
                  onChange={(e) => setNewAccClasse(e.target.value)}
                  className="rounded-lg border border-[#E2D6C3] bg-white px-2 py-1.5"
                >
                  {[1, 2, 3, 4, 5, 6, 7].map((cl) => (
                    <option key={cl} value={String(cl)}>Cl. {cl}</option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="flex-1 rounded-lg bg-[#C07324] px-3 py-1.5 font-bold text-white"
                >
                  Ajouter
                </button>
              </div>
            </form>
          )}

          <div className="overflow-x-auto rounded-xl border border-[#EAE0D0]">
            <table className="w-full text-xs">
              <thead className="bg-[#FAF6F0] text-[#5C493F]">
                <tr>
                  <th className="px-3 py-2 text-left">Numéro ({refPays.code})</th>
                  <th className="px-3 py-2 text-left">Libellé du compte</th>
                  <th className="px-3 py-2 text-center">Classe</th>
                  <th className="px-3 py-2 text-center">Correspondance OHADA</th>
                  <th className="px-3 py-2 text-center">Nature</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0E7D8]">
                {planFiltre.map((c) => (
                  <tr key={c.numero} className="hover:bg-[#FAF6F0]/60">
                    <td className="px-3 py-2 font-mono font-bold text-[#241813]">{c.numero}</td>
                    <td className="px-3 py-2 text-[#3A2B24]">{c.libelle}</td>
                    <td className="px-3 py-2 text-center text-[#6C594E]">Classe {c.classe}</td>
                    <td className="px-3 py-2 text-center font-mono text-[#6C594E]">{c.codeSyscohada}</td>
                    <td className="px-3 py-2 text-center capitalize text-[#6C594E]">{c.type}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}


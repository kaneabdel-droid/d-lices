"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  Copy,
  DownloadCloud,
  KeyRound,
  Lock,
  LogOut,
  MessageCircle,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import type { LicenseTierCode } from "@/lib/types";
import { formatMoney, LICENSE_TIERS } from "@/lib/demo-store";

interface IssuedLicenseRecord {
  id: string;
  keyHash: string;
  rawKey: string;
  maskedKey: string;
  tierCode: LicenseTierCode;
  maxDevices: number;
  buyerName: string;
  buyerPhone: string;
  paymentChannel: "maketou" | "direct_cash" | "direct_transfer";
  referenceCode: string;
  status: "active" | "revoked";
  issuedAt: string;
}

interface EditorPurchaseRequest {
  id: string;
  referenceCode: string;
  tierCode: LicenseTierCode;
  paymentChannel: "maketou" | "direct_cash" | "direct_transfer";
  buyerName: string;
  buyerPhone: string;
  proofNote?: string;
  amountFcfa: number;
  status: "pending" | "issued" | "rejected";
  issuedKey?: string;
  createdAt: string;
}

interface ReleasePkg {
  code: string;
  version: string;
  title: string;
  deltaSizeKb: number;
  changelog: string[];
}

interface LedgerData {
  licenses: IssuedLicenseRecord[];
  orders: EditorPurchaseRequest[];
  customReleases: ReleasePkg[];
}

const CHANNEL_LABEL: Record<string, string> = {
  maketou: "Maketou",
  direct_cash: "Direct Caisse",
  direct_transfer: "Virement Direct",
};

export default function AdminEditeurPage() {
  const [checking, setChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [masterKey, setMasterKey] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);

  const [ledger, setLedger] = useState<LedgerData>({
    licenses: [],
    orders: [],
    customReleases: [],
  });
  const [builtinReleases, setBuiltinReleases] = useState<ReleasePkg[]>([]);
  const [tab, setTab] = useState<"orders" | "licenses" | "updates">("orders");
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Formulaire Émission Clé Directe
  const [mintTier, setMintTier] = useState<LicenseTierCode>("pro");
  const [mintBuyer, setMintBuyer] = useState("");
  const [mintPhone, setMintPhone] = useState("");
  const [mintChannel, setMintChannel] = useState<"maketou" | "direct_cash" | "direct_transfer">(
    "direct_cash"
  );
  const [lastMintedKey, setLastMintedKey] = useState<IssuedLicenseRecord | null>(null);

  // Formulaire Nouveau Code MAJ
  const [relMajor, setRelMajor] = useState("2");
  const [relMinor, setRelMinor] = useState("6");
  const [relTitle, setRelTitle] = useState("");
  const [relSizeKb, setRelSizeKb] = useState("44");
  const [relNotes, setRelNotes] = useState(
    "Optimisation tickets thermiques 58/80mm\nAmélioration synchro Bluetooth hors-ligne\nZéro altération des données client"
  );
  const [lastRelease, setLastRelease] = useState<ReleasePkg | null>(null);
  const [standaloneDisabled, setStandaloneDisabled] = useState(false);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((p) => (p === msg ? null : p)), 3500);
  };

  const fetchLedger = async () => {
    setChecking(true);
    try {
      const res = await fetch("/api/editor");
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setAuthenticated(true);
        setStandaloneDisabled(false);
        setLedger(data.ledger);
        setBuiltinReleases(data.builtinReleases || []);
      } else {
        setAuthenticated(false);
        setStandaloneDisabled(Boolean(data.standaloneDisabled));
      }
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    fetchLedger();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/editor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "login", masterKey }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setLoginError(data.error || "Clé refusée.");
      } else {
        setMasterKey("");
        await fetchLedger();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/editor", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    });
    setAuthenticated(false);
  };

  const handleApproveOrder = async (orderId: string) => {
    setBusy(true);
    try {
      const res = await fetch("/api/editor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "approve_order", orderId }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setLedger(data.ledger);
        setLastMintedKey(data.license);
        notify(`Paiement validé · Clé ${data.license.rawKey} émise !`);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRejectOrder = async (orderId: string) => {
    setBusy(true);
    try {
      const res = await fetch("/api/editor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reject_order", orderId }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setLedger(data.ledger);
        notify("Demande marquée comme rejetée.");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleMintLicense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mintBuyer.trim() || !mintPhone.trim()) return;
    setBusy(true);
    try {
      const res = await fetch("/api/editor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "mint_license",
          tierCode: mintTier,
          buyerName: mintBuyer.trim(),
          buyerPhone: mintPhone.trim(),
          paymentChannel: mintChannel,
        }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setLedger(data.ledger);
        setLastMintedKey(data.license);
        setMintBuyer("");
        setMintPhone("");
        notify(`Clé signée ${data.license.rawKey} générée !`);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleToggleRevoke = async (licenseId: string) => {
    setBusy(true);
    try {
      const res = await fetch("/api/editor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggle_revoke_license", licenseId }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setLedger(data.ledger);
        notify("Statut de la clé mis à jour (Kill-Switch anti-piratage).");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCreateRelease = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!relTitle.trim()) return;
    setBusy(true);
    try {
      const res = await fetch("/api/editor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_release",
          major: Number(relMajor),
          minor: Number(relMinor),
          title: relTitle.trim(),
          deltaSizeKb: Number(relSizeKb) || 42,
          changelog: relNotes
            .split("\n")
            .map((l) => l.trim())
            .filter(Boolean),
        }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setLedger(data.ledger);
        setLastRelease(data.release);
        setRelTitle("");
        notify(`Code MAJ officiel ${data.release.code} publié et activable !`);
      }
    } finally {
      setBusy(false);
    }
  };

  const buildWhatsAppKeyLink = (phone: string, buyerName: string, key: string, tier: string) => {
    const clean = phone.replace(/[^\d]/g, "");
    const msg = encodeURIComponent(
      `Bonjour ${buyerName},\n\nVoici votre clé d'installation officielle D-lices (durée illimitée · niveau ${tier.toUpperCase()}) :\n\n*${key}*\n\n1. Ouvrez https://dembasolution.com sur votre appareil et installez D-lices.\n2. Allez dans Licence & Mises à jour > Activer une nouvelle clé.\n\nSupport Demba Solution : +221 70 848 42 98 · support@dembasolution.com`
    );
    return clean ? `https://wa.me/${clean}?text=${msg}` : `https://wa.me/?text=${msg}`;
  };

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF6F0] p-6 text-sm text-[#6C594E]">
        Vérification de la session Éditeur D-lices...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#221611] p-4">
        <div className="bakery-card w-full max-w-md p-6 sm:p-8">
          <div className="mb-5 flex items-center gap-3">
            <img
              src="/icons/icon-192.jpg"
              alt="D-lices"
              className="h-11 w-11 rounded-xl border border-[#C07324]/40 object-cover"
            />
            <div>
              <h1 className="font-display text-xl font-bold text-[#241813]">
                Console Éditeur D-lices
              </h1>
              <p className="text-xs text-[#6C594E]">
                Back-office sécurisé · Clés DLCS, Paiements &amp; Codes MAJ
              </p>
            </div>
          </div>

          {standaloneDisabled ? (
            <div className="space-y-4 rounded-xl border border-[#25694A]/30 bg-[#EAF5EF] p-4 text-xs text-[#1E523A]">
              <p className="font-semibold text-[#1E523A]">
                Administration centralisée dans Demba Super Admin
              </p>
              <p className="leading-relaxed">
                La console autonome <code className="font-mono-code">/admin-editeur</code> est
                volontairement verrouillée (<code className="font-mono-code">DISABLE_STANDALONE_EDITOR=true</code>).
                Connectez-vous à <strong>Demba Super Admin</strong> pour gérer les licences,
                paiements Maketou/directs et mises à jour D-lices.
              </p>
            </div>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wide text-[#6C594E]">
                  Clé Maître Éditeur (EDITOR_MASTER_KEY)
                </label>
                <input
                  type="password"
                  required
                  value={masterKey}
                  onChange={(e) => setMasterKey(e.target.value)}
                  placeholder="Saisir la clé maître..."
                  className="input-warm font-mono-code mt-1.5 w-full px-3.5 py-2.5 text-sm"
                />
                <p className="mt-1.5 text-[11px] text-[#8F7C70]">
                  Clé démo par défaut :{" "}
                  <button
                    type="button"
                    onClick={() => setMasterKey("DLICES-ADMIN-2026")}
                    className="font-mono-code rounded bg-[#F2EBE0] px-1.5 py-0.5 font-semibold text-[#241813] hover:bg-[#E8DFD3]"
                  >
                    DLICES-ADMIN-2026
                  </button>
                </p>
              </div>

              {loginError && (
                <div className="flex items-center gap-2 rounded-xl border border-[#A64123]/30 bg-[#FEF2EE] p-3 text-xs text-[#A64123]">
                  <ShieldAlert className="h-4 w-4 shrink-0" />
                  <span>{loginError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={busy || !masterKey}
                className="btn-primary flex w-full items-center justify-center gap-2 py-2.5 text-sm disabled:opacity-50"
              >
                <Lock className="h-4 w-4" />
                {busy ? "Authentification..." : "Accéder au Back-Office Éditeur"}
              </button>
            </form>
          )}

          <div className="mt-5 border-t border-[#F2EBE0] pt-4 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C07324] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Retour à l&apos;application D-lices
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const pendingOrders = ledger.orders.filter((o) => o.status === "pending");
  const activeLicenses = ledger.licenses.filter((l) => l.status === "active");
  const totalLicenseRevenue = ledger.orders
    .filter((o) => o.status === "issued")
    .reduce((s, o) => s + o.amountFcfa, 0);
  const allReleases = [...ledger.customReleases, ...builtinReleases];

  return (
    <div className="min-h-screen bg-[#FAF6F0] text-[#241813]">
      <header className="sticky top-0 z-20 border-b border-[#2E1F18] bg-[#221611] px-4 py-3.5 text-white lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/icons/icon-192.jpg"
              alt="D-lices"
              className="h-9 w-9 rounded-lg border border-[#C07324]/40 object-cover"
            />
            <div>
              <h1 className="font-display text-lg font-semibold leading-tight">
                Console Éditeur D-lices
              </h1>
              <p className="text-[11px] text-[#D8C7B8]">
                Émission de clés HMAC-SHA256, validation Caisse/Virement &amp; publication MAJ
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/15"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> App Client
            </Link>
            <button
              type="button"
              onClick={fetchLedger}
              className="inline-flex items-center gap-1 rounded-lg bg-white/10 p-2 text-xs text-[#E9C186] hover:bg-white/15"
              title="Rafraîchir"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#A64123] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#8E351B]"
            >
              <LogOut className="h-3.5 w-3.5" /> Quitter
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 lg:px-8">
        {/* 4 KPIs Éditeur */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="bakery-card p-5">
            <span className="text-xs font-semibold uppercase text-[#6C594E]">
              Paiements Directs en Attente
            </span>
            <p className="font-display mt-2 text-2xl font-bold text-[#C07324]">
              {pendingOrders.length} demande(s)
            </p>
            <p className="mt-1 text-xs text-[#6C594E]">Caisse, Virement &amp; Maketou</p>
          </div>

          <div className="bakery-card p-5">
            <span className="text-xs font-semibold uppercase text-[#6C594E]">
              Clés Illimitées Actives
            </span>
            <p className="font-display mt-2 text-2xl font-bold text-[#25694A]">
              {activeLicenses.length} / {ledger.licenses.length}
            </p>
            <p className="mt-1 text-xs text-[#6C594E]">Kill-Switch anti-piratage actif</p>
          </div>

          <div className="bakery-card p-5">
            <span className="text-xs font-semibold uppercase text-[#6C594E]">
              Ventes Licences Validées
            </span>
            <p className="font-display mt-2 text-2xl font-bold text-[#241813]">
              {formatMoney(totalLicenseRevenue, "FCFA")}
            </p>
            <p className="mt-1 text-xs text-[#6C594E]">Commandes approuvées</p>
          </div>

          <div className="bakery-card p-5">
            <span className="text-xs font-semibold uppercase text-[#6C594E]">
              Codes MAJ Publiés
            </span>
            <p className="font-display mt-2 text-2xl font-bold text-[#241813]">
              {allReleases.length} versions
            </p>
            <p className="mt-1 text-xs text-[#6C594E]">Deltas signés zéro perte données</p>
          </div>
        </section>

        {/* Navigation Éditeur */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab("orders")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
              tab === "orders"
                ? "bg-[#221611] text-[#F2C382]"
                : "border border-[#E8DFD3] bg-white text-[#6C594E]"
            }`}
          >
            <ShoppingBag className="h-4 w-4" />
            Commandes &amp; Paiements ({pendingOrders.length} en attente)
          </button>
          <button
            type="button"
            onClick={() => setTab("licenses")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
              tab === "licenses"
                ? "bg-[#221611] text-[#F2C382]"
                : "border border-[#E8DFD3] bg-white text-[#6C594E]"
            }`}
          >
            <KeyRound className="h-4 w-4" />
            Générateur &amp; Registre Clés DLCS ({ledger.licenses.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("updates")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
              tab === "updates"
                ? "bg-[#221611] text-[#F2C382]"
                : "border border-[#E8DFD3] bg-white text-[#6C594E]"
            }`}
          >
            <DownloadCloud className="h-4 w-4" />
            Codes de Mise à Jour UPD ({allReleases.length})
          </button>
        </div>

        {/* Bannière dernière clé générée */}
        {lastMintedKey && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#25694A]/35 bg-[#EAF5EF] p-4 text-xs text-[#1E523A]">
            <div>
              <p className="font-semibold">
                Clé officielle émise pour {lastMintedKey.buyerName} ({lastMintedKey.tierCode.toUpperCase()} · {lastMintedKey.maxDevices} postes illimités) :
              </p>
              <code className="font-mono-code mt-1 inline-block rounded bg-white px-2.5 py-1 text-sm font-bold text-[#241813]">
                {lastMintedKey.rawKey}
              </code>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(lastMintedKey.rawKey);
                  notify("Clé copiée dans le presse-papiers !");
                }}
                className="btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs"
              >
                <Copy className="h-3.5 w-3.5" /> Copier
              </button>
              <a
                href={buildWhatsAppKeyLink(
                  lastMintedKey.buyerPhone,
                  lastMintedKey.buyerName,
                  lastMintedKey.rawKey,
                  lastMintedKey.tierCode
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#25694A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1C5239]"
              >
                <MessageCircle className="h-3.5 w-3.5" /> Envoyer WhatsApp Client
              </a>
            </div>
          </div>
        )}

        {/* ONGLET 1 : VALIDATION DES PAIEMENTS DIRECTS & MAKETOU */}
        {tab === "orders" && (
          <div className="space-y-3">
            {ledger.orders.map((ord) => (
              <div
                key={ord.id}
                className="bakery-card flex flex-wrap items-center justify-between gap-4 p-5"
              >
                <div className="min-w-[240px] flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-code rounded bg-[#F2EBE0] px-2 py-0.5 text-xs font-semibold text-[#241813]">
                      {ord.referenceCode}
                    </span>
                    <span className="rounded bg-[#FDF3E4] px-2 py-0.5 text-[11px] font-semibold text-[#C07324]">
                      {CHANNEL_LABEL[ord.paymentChannel] || ord.paymentChannel}
                    </span>
                    <span className="rounded bg-[#221611] px-2 py-0.5 text-[11px] font-semibold uppercase text-[#F2C382]">
                      {ord.tierCode}
                    </span>
                    <span className="text-xs text-[#8F7C70]">{ord.createdAt}</span>
                  </div>
                  <h3 className="mt-1.5 font-display text-base font-semibold text-[#241813]">
                    {ord.buyerName}
                  </h3>
                  <p className="text-xs text-[#6C594E]">
                    Tél : {ord.buyerPhone} · Montant :{" "}
                    <strong className="text-[#241813]">{formatMoney(ord.amountFcfa, "FCFA")}</strong>
                  </p>
                  {ord.proofNote && (
                    <p className="mt-1 text-xs italic text-[#6C594E]">Justificatif : {ord.proofNote}</p>
                  )}
                  {ord.issuedKey && (
                    <p className="font-mono-code mt-1.5 text-xs font-semibold text-[#25694A]">
                      Clé émise : {ord.issuedKey}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {ord.status === "pending" ? (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleApproveOrder(ord.id)}
                        className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs"
                      >
                        <CheckCircle2 className="h-4 w-4" /> Valider Paiement &amp; Émettre Clé
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleRejectOrder(ord.id)}
                        className="rounded-xl bg-[#FEF2EE] px-3 py-2 text-xs font-semibold text-[#A64123] hover:bg-[#FDE2DA]"
                      >
                        Rejeter
                      </button>
                    </>
                  ) : (
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        ord.status === "issued"
                          ? "bg-[#EAF5EF] text-[#25694A]"
                          : "bg-[#FEF2EE] text-[#A64123]"
                      }`}
                    >
                      {ord.status === "issued" ? "Validée & Clé émise" : "Rejetée"}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ONGLET 2 : GÉNÉRATEUR & REGISTRE DES CLÉS DLCS */}
        {tab === "licenses" && (
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <form onSubmit={handleMintLicense} className="bakery-card space-y-4 p-5 xl:col-span-5">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-[#C07324]" />
                <h2 className="font-display text-lg font-semibold text-[#241813]">
                  Émettre une Clé d&apos;Installation Signée
                </h2>
              </div>
              <div>
                <label className="text-xs font-semibold text-[#6C594E]">Nom de la boulangerie bénéficiaire</label>
                <input
                  type="text"
                  required
                  value={mintBuyer}
                  onChange={(e) => setMintBuyer(e.target.value)}
                  placeholder="Ex: Boulangerie Soleil d'Or Marcory"
                  className="input-warm mt-1 w-full px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#6C594E]">Téléphone WhatsApp client</label>
                <input
                  type="text"
                  required
                  value={mintPhone}
                  onChange={(e) => setMintPhone(e.target.value)}
                  placeholder="+225 07..."
                  className="input-warm mt-1 w-full px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#6C594E]">Niveau &amp; Postes</label>
                  <select
                    value={mintTier}
                    onChange={(e) => setMintTier(e.target.value as LicenseTierCode)}
                    className="input-warm mt-1 w-full px-3 py-2 text-xs"
                  >
                    {LICENSE_TIERS.map((t) => (
                      <option key={t.code} value={t.code}>
                        {t.shortLabel}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#6C594E]">Mode règlement</label>
                  <select
                    value={mintChannel}
                    onChange={(e) =>
                      setMintChannel(
                        e.target.value as "maketou" | "direct_cash" | "direct_transfer"
                      )
                    }
                    className="input-warm mt-1 w-full px-3 py-2 text-xs"
                  >
                    <option value="direct_cash">Direct Caisse</option>
                    <option value="direct_transfer">Virement Bancaire</option>
                    <option value="maketou">Maketou</option>
                  </select>
                </div>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="btn-primary flex w-full items-center justify-center gap-2 py-2.5 text-xs"
              >
                <KeyRound className="h-4 w-4" />
                Générer la Clé Illimitée Signée HMAC
              </button>
            </form>

            <div className="bakery-card overflow-hidden xl:col-span-7">
              <div className="border-b border-[#EAE0D5] px-5 py-4">
                <h2 className="font-display text-lg font-semibold text-[#241813]">
                  Registre Maître des Clés Émises (Anti-Piratage)
                </h2>
              </div>
              <div className="divide-y divide-[#F2EBE0]">
                {ledger.licenses.map((lic) => (
                  <div
                    key={lic.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-xs"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <code className="font-mono-code font-bold text-[#241813]">{lic.rawKey}</code>
                        <span className="rounded bg-[#FDF3E4] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#C07324]">
                          {lic.tierCode} · {lic.maxDevices} postes
                        </span>
                      </div>
                      <p className="mt-1 text-[#6C594E]">
                        <strong>{lic.buyerName}</strong> · {lic.buyerPhone} · {lic.issuedAt}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-semibold ${
                          lic.status === "active"
                            ? "bg-[#EAF5EF] text-[#25694A]"
                            : "bg-[#FEF2EE] text-[#A64123]"
                        }`}
                      >
                        {lic.status === "active" ? "Active" : "Révoquée"}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleToggleRevoke(lic.id)}
                        className="btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px]"
                      >
                        <Ban className="h-3.5 w-3.5 text-[#A64123]" />
                        {lic.status === "active" ? "Révoquer" : "Réactiver"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ONGLET 3 : GÉNÉRATEUR DE CODES DE MISE À JOUR UPD */}
        {tab === "updates" && (
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <form onSubmit={handleCreateRelease} className="bakery-card space-y-4 p-5 xl:col-span-5">
              <h2 className="font-display text-lg font-semibold text-[#241813]">
                Publier un Nouveau Code de Mise à Jour (Delta)
              </h2>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-xs font-semibold text-[#6C594E]">Majeure</label>
                  <input
                    type="number"
                    min="1"
                    max="9"
                    value={relMajor}
                    onChange={(e) => setRelMajor(e.target.value)}
                    className="input-warm mt-1 w-full px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#6C594E]">Mineure</label>
                  <input
                    type="number"
                    min="0"
                    max="9"
                    value={relMinor}
                    onChange={(e) => setRelMinor(e.target.value)}
                    className="input-warm mt-1 w-full px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#6C594E]">Taille (Ko)</label>
                  <input
                    type="number"
                    min="10"
                    value={relSizeKb}
                    onChange={(e) => setRelSizeKb(e.target.value)}
                    className="input-warm mt-1 w-full px-3 py-2 text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-[#6C594E]">Titre de la mise à jour</label>
                <input
                  type="text"
                  required
                  value={relTitle}
                  onChange={(e) => setRelTitle(e.target.value)}
                  placeholder="Ex: Pack Rapport Z & Imprimante Thermique Express"
                  className="input-warm mt-1 w-full px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#6C594E]">
                  Notes de version (1 ligne par amélioration)
                </label>
                <textarea
                  rows={4}
                  value={relNotes}
                  onChange={(e) => setRelNotes(e.target.value)}
                  className="input-warm mt-1 w-full p-3 text-xs"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="btn-primary flex w-full items-center justify-center gap-2 py-2.5 text-xs"
              >
                <Plus className="h-4 w-4" />
                Générer &amp; Publier le Code Signé UPD
              </button>

              {lastRelease && (
                <div className="rounded-xl border border-[#25694A]/30 bg-[#EAF5EF] p-3 text-xs text-[#1E523A]">
                  <p className="font-semibold">Code prêt à distribuer aux boulangeries :</p>
                  <div className="mt-1 flex items-center justify-between">
                    <code className="font-mono-code text-sm font-bold text-[#241813]">
                      {lastRelease.code}
                    </code>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(lastRelease.code);
                        notify("Code MAJ copié !");
                      }}
                      className="rounded bg-white p-1.5 text-[#241813] shadow-xs"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </form>

            <div className="bakery-card p-5 xl:col-span-7">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold text-[#241813]">
                  Catalogue des Codes de Mise à Jour Actifs
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF5EF] px-2.5 py-1 text-xs font-semibold text-[#25694A]">
                  <ShieldCheck className="h-3.5 w-3.5" /> Additif · 0 perte données
                </span>
              </div>
              <div className="space-y-3">
                {allReleases.map((rel) => (
                  <div
                    key={rel.code}
                    className="rounded-xl border border-[#EAE0D5] bg-[#FAF6F0]/70 p-4 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <code className="font-mono-code rounded bg-[#221611] px-2.5 py-1 font-bold text-[#F2C382]">
                          {rel.code}
                        </code>
                        <span className="font-semibold text-[#241813]">v{rel.version}</span>
                      </div>
                      <span className="font-mono-code text-[#6C594E]">{rel.deltaSizeKb} Ko delta</span>
                    </div>
                    <p className="mt-2 font-semibold text-[#241813]">{rel.title}</p>
                    <ul className="mt-1.5 space-y-0.5 text-[#6C594E]">
                      {rel.changelog.map((c, idx) => (
                        <li key={idx}>• {c}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 rounded-xl bg-[#221611] px-4 py-3 text-xs font-semibold text-[#F2C382] shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}

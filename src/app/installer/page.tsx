"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bluetooth,
  Cake,
  CheckCircle2,
  Cloud,
  Download,
  Flame,
  Globe,
  KeyRound,
  Printer,
  QrCode,
  Recycle,
  ShieldCheck,
  Smartphone,
  Store,
} from "lucide-react";
import { formatMoney, LICENSE_TIERS } from "@/lib/demo-store";
import type { LicenseTierCode } from "@/lib/types";

const HIGHLIGHTS = [
  {
    icon: Smartphone,
    title: "Web & Mobile PWA Ultra-Légère",
    desc: "S'installe en 1 clic sur Android, iPhone, tablette caisse et PC sans Play Store (< 2 Mo), utilisable hors-ligne.",
  },
  {
    icon: Flame,
    title: "Fournil, Recettes & Rendement 50 kg",
    desc: "Déduction automatique farine, levure, beurre et œufs à chaque fournée + rendement réel par sac de 50 kg.",
  },
  {
    icon: Cloud,
    title: "Cloud Privé + QR Code & Bluetooth",
    desc: "Zéro abonnement tiers : Cloud privé AES-256 de votre entreprise + transfert local téléphone ↔ tablette ↔ PC sans Internet.",
  },
  {
    icon: Cake,
    title: "Cérémonies, Kiosques & Retours Vrac",
    desc: "Devis mariages/baptêmes, tournées kiosques avec signature tactile, revente des invendus en sacs vrac & Rapport Z.",
  },
  {
    icon: Printer,
    title: "Tickets Thermiques 58/80 mm & WhatsApp",
    desc: "Impression directe sur imprimantes thermiques POS USB/Bluetooth et partage client WhatsApp en 1 clic.",
  },
  {
    icon: ShieldCheck,
    title: "Clé Illimitée Anti-Clonage & MAJ par Code",
    desc: "Licence à vie multi-postes signée HMAC-SHA256 et mises à jour rapides par code sans jamais toucher aux données client.",
  },
  {
    icon: Globe,
    title: "Comptabilité & Liasse Fiscale Multi-Pays",
    desc: "Plans comptables & liasses imprimables (Bilan, Compte de Résultat/CPC, TFT, Notes) : SYSCOHADA (UEMOA/CEMAC), Maroc (CGNC), Mauritanie (PCGM), Gambie, Ghana & Nigeria.",
  },
];

export default function InstallerLandingPage() {
  const [selectedTier, setSelectedTier] = useState<LicenseTierCode>("pro");
  const [channel, setChannel] = useState<"maketou" | "direct_cash" | "direct_transfer">("maketou");
  const [buyerName, setBuyerName] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [orderResult, setOrderResult] = useState<{
    referenceCode: string;
    maketouUrl?: string;
    bankDetails?: { iban: string; holder: string; cashDeskPhone: string };
  } | null>(null);

  const handleOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!buyerName.trim() || !buyerPhone.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/license/purchase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tierCode: selectedTier,
          paymentChannel: channel,
          buyerName: buyerName.trim(),
          buyerPhone: buyerPhone.trim(),
          simulateInstantConfirm: false,
        }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setOrderResult({
          referenceCode: data.order.referenceCode,
          maketouUrl: data.order.maketouUrl,
          bankDetails: data.order.bankDetails,
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF6F0] text-[#241813]">
      {/* Barre supérieure */}
      <header className="border-b border-[#E8DFD3] bg-[#221611] px-4 py-4 text-white lg:px-8">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src="/icons/icon-192.jpg"
              alt="Logo D-lices"
              className="h-10 w-10 rounded-xl border border-[#C07324]/40 object-cover"
            />
            <div>
              <p className="font-display text-xl font-bold leading-tight">D-lices</p>
              <p className="text-[11px] text-[#D8C7B8]">Logiciel Boulangerie &amp; Pâtisserie</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/admin-editeur"
              className="hidden rounded-xl border border-white/15 px-3.5 py-2 text-xs font-semibold text-[#E8DFD3] hover:bg-white/10 sm:inline-flex"
            >
              Console Éditeur
            </Link>
            <Link
              href="/"
              className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs"
            >
              Ouvrir D-lices <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Commercial Réaliste */}
      <section className="relative overflow-hidden bg-[#221611] text-white">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 px-4 py-12 lg:grid-cols-12 lg:px-8 lg:py-16">
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#E9C186]">
              Licence Illimitée · Multi-Postes · 100% Hors-Ligne &amp; Cloud Privé
            </p>
            <h1 className="font-display mt-3 text-3xl font-bold leading-tight sm:text-4xl lg:text-5xl">
              Pilotez votre boulangerie et pâtisserie depuis n&apos;importe quel appareil.
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#D8C7B8] sm:text-base">
              Caisse Mobile Money &amp; Cash, déduction automatique des intrants par fournée, rendement par sac de 50 kg, cérémonies, kiosques distributeurs, retours en sacs vrac, Rapport Z et synchronisation locale par QR Code &amp; Bluetooth.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/"
                className="btn-primary inline-flex items-center gap-2 px-5 py-3 text-sm"
              >
                <Download className="h-4 w-4" /> Ouvrir / Installer (Mobile &amp; Web)
              </Link>
              <a
                href="/downloads/D-LICES-Setup.exe"
                download
                className="inline-flex items-center gap-2 rounded-xl border border-[#E9C186]/40 bg-[#C07324]/25 px-4 py-3 text-sm font-semibold text-white hover:bg-[#C07324]/40"
              >
                <Download className="h-4 w-4 text-[#F2C382]" /> Windows (.exe)
              </a>
              <a
                href="/downloads/D-LICES-Installer-Mac.command"
                download
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-semibold text-white hover:bg-white/15"
              >
                macOS (.command)
              </a>
              <a
                href="/downloads/D-LICES-Installer-Linux.sh"
                download
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-semibold text-white hover:bg-white/15"
              >
                Linux (.sh)
              </a>
              <a
                href="#tarifs"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white hover:bg-white/15"
              >
                <KeyRound className="h-4 w-4 text-[#F2C382]" /> Acheter une Clé Illimitée
              </a>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-4 text-xs text-[#D8C7B8]">
              <span className="inline-flex items-center gap-1.5">
                <QrCode className="h-4 w-4 text-[#F2C382]" /> Synchro QR Code
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Bluetooth className="h-4 w-4 text-[#7FD3A8]" /> Synchro Bluetooth
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Store className="h-4 w-4 text-[#F2C382]" /> Multi-Kiosques
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Recycle className="h-4 w-4 text-[#7FD3A8]" /> Retours en Sacs Vrac
              </span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-white/15 shadow-2xl">
              <img
                src="/images/bakery-hero.jpg"
                alt="Boulangerie et pâtisserie artisanale D-lices"
                className="h-72 w-full object-cover sm:h-80"
              />
            </div>
          </div>
        </div>
      </section>


      {/* Recommandation sécurité : Installation Locale + Compte Cloud */}
      <section id="recommandation-cloud-dlices" className="mx-auto max-w-6xl px-4 pt-8 lg:px-8">
        <div className="rounded-2xl border border-[#C07324]/40 bg-[#FFF8EE] p-5 sm:p-6 text-[#241813] shadow-sm space-y-2">
          <p className="text-sm font-bold text-[#9A5612]">
            Recommandation importante pour protéger vos données :
          </p>
          <p className="text-xs sm:text-sm leading-relaxed text-[#4A372D]">
            Nous recommandons vivement d&apos;<strong>installer D-lices en local sur au moins un appareil</strong> (PC, Mac, tablette ou téléphone) pour travailler sans coupure hors-ligne, <strong>et de créer/activer un compte Cloud</strong> (sauvegarde chiffrée) afin d&apos;éviter toute perte de données en cas de perte, vol ou panne de votre appareil.
          </p>
        </div>
      </section>

      {/* Points forts */}
      <section className="mx-auto max-w-6xl px-4 py-12 lg:px-8">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {HIGHLIGHTS.map((h) => {
            const Icon = h.icon;
            return (
              <div key={h.title} className="bakery-card p-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FDF3E4] text-[#C07324]">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="font-display mt-3 text-lg font-semibold text-[#241813]">
                  {h.title}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#6C594E]">{h.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Tarifs & Commande Clé Illimitée */}
      <section id="tarifs" className="mx-auto max-w-6xl px-4 pb-16 lg:px-8">
        <div className="mb-8 text-center">
          <h2 className="font-display text-2xl font-bold text-[#241813] sm:text-3xl">
            Clés d&apos;Installation à Durée Illimitée (Paiement Unique)
          </h2>
          <p className="mt-2 text-sm text-[#6C594E]">
            Zéro abonnement mensuel obligatoire. Achat via <strong>Maketou</strong> ou <strong>Paiement Direct (Caisse / Virement)</strong>.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {LICENSE_TIERS.map((tier) => {
            const active = selectedTier === tier.code;
            return (
              <button
                key={tier.code}
                type="button"
                onClick={() => setSelectedTier(tier.code)}
                className={`bakery-card relative flex flex-col justify-between p-5 text-left ${active ? "border-[#C07324] bg-[#FDF3E4] ring-2 ring-[#C07324]/30" : ""
                  }`}
              >
                {tier.badge && (
                  <span className="absolute right-3 top-3 rounded-full bg-[#221611] px-2.5 py-0.5 text-[10px] font-semibold text-[#F2C382]">
                    {tier.badge}
                  </span>
                )}
                <div>
                  <p className="font-display text-lg font-bold text-[#241813]">{tier.label}</p>
                  <p className="text-xs font-semibold text-[#C07324]">
                    {tier.maxDevices} postes simultanés · À vie
                  </p>
                  <p className="font-display mt-3 text-2xl font-bold text-[#241813]">
                    {formatMoney(tier.priceFcfa, "FCFA")}
                  </p>
                </div>
                <ul className="mt-4 space-y-1.5 text-xs text-[#6C594E]">
                  {tier.features.map((f, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#25694A]" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleOrder} className="bakery-card mx-auto mt-8 max-w-2xl space-y-4 p-6">
          <h3 className="font-display text-lg font-semibold text-[#241813]">
            Commander votre clé niveau {selectedTier.toUpperCase()}
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              ["maketou", "Maketou (Paiement en ligne)"],
              ["direct_cash", "Direct Caisse"],
              ["direct_transfer", "Virement Bancaire"],
            ].map(([id, lbl]) => (
              <button
                key={id}
                type="button"
                onClick={() => setChannel(id as "maketou" | "direct_cash" | "direct_transfer")}
                className={`rounded-xl border px-3 py-2.5 text-xs font-semibold ${channel === id
                    ? "border-[#C07324] bg-[#FDF3E4] text-[#241813]"
                    : "border-[#E8DFD3] text-[#6C594E]"
                  }`}
              >
                {lbl}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              value={buyerName}
              onChange={(e) => setBuyerName(e.target.value)}
              placeholder="Nom de votre boulangerie / pâtisserie"
              className="input-warm px-3 py-2.5 text-sm"
            />
            <input
              type="tel"
              required
              value={buyerPhone}
              onChange={(e) => setBuyerPhone(e.target.value)}
              placeholder="Téléphone WhatsApp (ex: +221 70 848 42 98)"
              className="input-warm px-3 py-2.5 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="btn-primary w-full py-3 text-sm"
          >
            {submitting ? "Création de la commande..." : "Valider la demande de clé d'installation"}
          </button>

          {orderResult && (
            <div className="rounded-xl border border-[#25694A]/30 bg-[#EAF5EF] p-4 text-xs text-[#1E523A]">
              <p className="font-semibold">
                Commande {orderResult.referenceCode} enregistrée ! Notre équipe éditeur la voit instantanément dans la Console Éditeur.
              </p>
              {orderResult.maketouUrl && (
                <a
                  href={orderResult.maketouUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-block font-semibold text-[#C07324] underline"
                >
                  Poursuivre le paiement sur Maketou →
                </a>
              )}
              {!orderResult.maketouUrl && orderResult.bankDetails && (
                <p className="mt-1.5">
                  IBAN : <strong>{orderResult.bankDetails.iban}</strong> ({orderResult.bankDetails.holder}) · Caisse / WhatsApp :{" "}
                  <strong>{orderResult.bankDetails.cashDeskPhone}</strong>
                </p>
              )}
            </div>
          )}
        </form>
      </section>

      <footer className="border-t border-[#E8DFD3] bg-[#221611] py-8 text-[#EBD9C5]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-center sm:flex-row sm:text-left lg:px-8">
          <div>
            <p className="font-display text-base font-bold text-white">
              D-lices · Demba Solution (<span className="text-[#F2C382]">dembasolution.com</span>)
            </p>
            <p className="mt-0.5 text-xs text-[#C7B4A0]">
              Support commercial, déploiement boulangerie &amp; validation des clés d&apos;installation
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 text-xs">
            <a
              href="mailto:support@dembasolution.com"
              className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 font-medium text-white transition hover:bg-white/10"
            >
              support@dembasolution.com
            </a>
            <a
              href="https://wa.me/221708484298?text=Bonjour%20Demba%20Solution%2C%20je%20souhaite%20des%20informations%20sur%20D-lices."
              target="_blank"
              rel="noreferrer"
              className="rounded-xl bg-[#25694A] px-3.5 py-2 font-semibold text-white transition hover:bg-[#1E523A]"
            >
              WhatsApp / Tél : +221 70 848 42 98
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

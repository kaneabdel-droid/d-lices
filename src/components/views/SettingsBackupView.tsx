"use client";

import { useState } from "react";
import {
  Building2,
  CheckCircle2,
  Database,
  Download,
  FileUp,
  Image as ImageIcon,
  Lock,
  Save,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import type { BakeryAppState, CurrencyCode } from "@/lib/types";
import { createEncryptedBackup, restoreEncryptedBackup } from "@/lib/backup-crypto";

interface SettingsBackupViewProps {
  state: BakeryAppState;
  onUpdateOrganization: (patch: Partial<BakeryAppState["organization"]>) => void;
  onRestoreState: (restored: BakeryAppState) => void;
}

export default function SettingsBackupView({
  state,
  onUpdateOrganization,
  onRestoreState,
}: SettingsBackupViewProps) {
  const [name, setName] = useState(state.organization.name);
  const [slogan, setSlogan] = useState(state.organization.slogan);
  const [phone, setPhone] = useState(state.organization.phone);
  const [address, setAddress] = useState(state.organization.address);
  const [currency, setCurrency] = useState<CurrencyCode>(state.organization.currency);
  const [logoPreview, setLogoPreview] = useState<string>(
    state.organization.logoDataUrl || "/icons/icon-192.jpg"
  );
  const [savedNotice, setSavedNotice] = useState(false);

  // Sauvegarde & Restauration chiffrée AES-256-GCM
  const [exportPassword, setExportPassword] = useState("");
  const [importPassword, setImportPassword] = useState("");
  const [backupStatus, setBackupStatus] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSaveIdentity = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateOrganization({
      name: name.trim() || "D-lices",
      slogan: slogan.trim(),
      phone: phone.trim(),
      address: address.trim(),
      currency,
      logoDataUrl: logoPreview !== "/icons/icon-192.jpg" ? logoPreview : state.organization.logoDataUrl,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2600);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_200_000) {
      setBackupStatus({ type: "err", text: "Logo trop lourd (maximum 1,2 Mo recommandé)." });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setLogoPreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleExportEncrypted = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setBackupStatus(null);
    try {
      const envelope = await createEncryptedBackup(state, exportPassword);
      const blob = new Blob([JSON.stringify(envelope, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `d-lices-sauvegarde-${new Date().toISOString().slice(0, 10)}.dlices-backup`;
      a.click();
      URL.revokeObjectURL(url);
      setBackupStatus({
        type: "ok",
        text: "Sauvegarde intégrale chiffrée AES-256-GCM téléchargée (.dlices-backup). Conservez votre mot de passe en lieu sûr.",
      });
      setExportPassword("");
    } catch (err) {
      setBackupStatus({
        type: "err",
        text: err instanceof Error ? err.message : "Erreur de chiffrement de la sauvegarde.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleImportEncrypted = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!importPassword.trim()) {
      setBackupStatus({
        type: "err",
        text: "Saisissez d'abord le mot de passe de déchiffrement avant de choisir le fichier .dlices-backup.",
      });
      e.target.value = "";
      return;
    }
    setBusy(true);
    setBackupStatus(null);
    try {
      const raw = await file.text();
      const restored = await restoreEncryptedBackup(raw, importPassword);
      onRestoreState(restored);
      setImportPassword("");
      setBackupStatus({
        type: "ok",
        text: `Restauration réussie pour « ${restored.organization.name} » (${restored.products.length} produits, ${restored.accounting.length} écritures, ${restored.closures?.length || 0} Rapports Z).`,
      });
    } catch (err) {
      setBackupStatus({
        type: "err",
        text: err instanceof Error ? err.message : "Échec de restauration.",
      });
    } finally {
      setBusy(false);
      e.target.value = "";
    }
  };

  const estimatedKb = Math.round((JSON.stringify(state).length / 1024) * 10) / 10;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#241813]">
          Paramètres de la Boulangerie &amp; Sauvegarde Chiffrée
        </h1>
        <p className="text-sm text-[#6C594E]">
          Personnalisez l&apos;identité imprimée sur vos tickets 58/80 mm &amp; reçus WhatsApp, et gérez vos sauvegardes intégrales chiffrées AES-256-GCM.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Identité & Enseigne */}
        <form onSubmit={handleSaveIdentity} className="bakery-card space-y-4 p-5 xl:col-span-7">
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-[#C07324]" />
            <h2 className="font-display text-lg font-semibold text-[#241813]">
              Identité de l&apos;Établissement (Tickets, Devis &amp; En-têtes)
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-4 rounded-xl bg-[#FAF6F0] p-4">
            <img
              src={logoPreview}
              alt="Logo établissement"
              className="h-16 w-16 rounded-2xl border border-[#D7C9B8] bg-white object-cover"
            />
            <div className="flex-1 min-w-[200px]">
              <p className="text-xs font-semibold text-[#241813]">Logo personnalisé de votre boulangerie</p>
              <p className="text-[11px] text-[#6C594E]">
                Stocké localement dans IndexedDB · Affiché dans la barre latérale et vos documents.
              </p>
              <label className="btn-secondary mt-2 inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-xs">
                <ImageIcon className="h-3.5 w-3.5 text-[#C07324]" />
                Importer un logo (PNG/JPG)
                <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-[#6C594E]">Nom de la boulangerie / pâtisserie</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input-warm mt-1 w-full px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-[#6C594E]">Slogan / Spécialités</label>
              <input
                type="text"
                value={slogan}
                onChange={(e) => setSlogan(e.target.value)}
                className="input-warm mt-1 w-full px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#6C594E]">Téléphone / WhatsApp boutique</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="input-warm mt-1 w-full px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#6C594E]">Devise principale</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="input-warm mt-1 w-full px-3 py-2 text-sm"
              >
                <option value="FCFA">Franc CFA (FCFA)</option>
                <option value="EUR">Euro (EUR €)</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-[#6C594E]">Adresse complète (imprimée sur tickets)</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="input-warm mt-1 w-full px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            {savedNotice ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#25694A]">
                <CheckCircle2 className="h-4 w-4" /> Paramètres enregistrés !
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs text-[#6C594E]">
                <Database className="h-3.5 w-3.5 text-[#25694A]" /> Base locale IndexedDB : {estimatedKb} Ko
              </span>
            )}
            <button type="submit" className="btn-primary inline-flex items-center gap-1.5 px-5 py-2.5 text-xs">
              <Save className="h-4 w-4" /> Enregistrer l&apos;identité
            </button>
          </div>
        </form>

        {/* Sauvegarde & Restauration Chiffrée AES-256-GCM */}
        <div className="bakery-card flex flex-col justify-between space-y-5 p-5 xl:col-span-5">
          <div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#221611] px-3 py-1 text-xs font-semibold text-[#F2C382]">
                <Lock className="h-3.5 w-3.5" /> Chiffrement AES-256-GCM
              </span>
              <span className="text-[11px] font-semibold text-[#25694A]">PBKDF2 100k</span>
            </div>
            <h2 className="font-display mt-3 text-lg font-semibold text-[#241813]">
              Coffre Sauvegarde &amp; Restauration Complète
            </h2>
            <p className="mt-1 text-xs text-[#6C594E]">
              Exportez toute votre boulangerie (ventes, recettes, signatures, Rapports Z, licences) dans un fichier `.dlices-backup` chiffré par mot de passe.
            </p>

            <form onSubmit={handleExportEncrypted} className="mt-4 space-y-2.5 rounded-xl bg-[#FAF6F0] p-4">
              <label className="text-xs font-semibold text-[#241813]">
                1. Créer une sauvegarde chiffrée
              </label>
              <input
                type="password"
                required
                minLength={4}
                value={exportPassword}
                onChange={(e) => setExportPassword(e.target.value)}
                placeholder="Mot de passe de chiffrement (min 4 car.)"
                className="input-warm w-full px-3 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={busy || exportPassword.length < 4}
                className="btn-primary flex w-full items-center justify-center gap-2 py-2.5 text-xs disabled:opacity-45"
              >
                <Download className="h-4 w-4" />
                Télécharger `.dlices-backup` Chiffré
              </button>
            </form>

            <div className="mt-4 space-y-2.5 rounded-xl border border-[#EAE0D5] bg-white p-4">
              <label className="text-xs font-semibold text-[#241813]">
                2. Restaurer depuis un fichier `.dlices-backup`
              </label>
              <input
                type="password"
                value={importPassword}
                onChange={(e) => setImportPassword(e.target.value)}
                placeholder="Mot de passe de déchiffrement"
                className="input-warm w-full px-3 py-2 text-xs"
              />
              <label className="btn-secondary flex w-full cursor-pointer items-center justify-center gap-2 py-2.5 text-xs">
                <FileUp className="h-4 w-4 text-[#C07324]" />
                Sélectionner `.dlices-backup` à restaurer
                <input
                  type="file"
                  accept=".dlices-backup,.json"
                  onChange={handleImportEncrypted}
                  className="hidden"
                />
              </label>
            </div>

            {backupStatus && (
              <div
                className={`mt-3 flex items-start gap-2 rounded-xl border p-3 text-xs ${
                  backupStatus.type === "ok"
                    ? "border-[#25694A]/30 bg-[#EAF5EF] text-[#1E523A]"
                    : "border-[#A64123]/30 bg-[#FEF2EE] text-[#A64123]"
                }`}
              >
                {backupStatus.type === "ok" ? (
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                ) : (
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                )}
                <span>{backupStatus.text}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

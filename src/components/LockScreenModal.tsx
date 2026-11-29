"use client";

import { useState } from "react";
import { Lock, ShieldCheck, UserCheck, X, AlertTriangle } from "lucide-react";
import type { CollaboratorUser } from "@/lib/types";
import { ROLE_LABELS } from "@/lib/demo-store";

interface LockScreenModalProps {
  open: boolean;
  collaborators: CollaboratorUser[];
  currentUserId: string;
  onClose: () => void;
  onSwitchUser: (userId: string) => void;
  onAudit: (
    eventType: string,
    severity: "info" | "warning" | "critical",
    actor: string,
    details: string
  ) => void;
}

export default function LockScreenModal({
  open,
  collaborators,
  currentUserId,
  onClose,
  onSwitchUser,
  onAudit,
}: LockScreenModalProps) {
  const [selectedId, setSelectedId] = useState(currentUserId);
  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const targetUser = collaborators.find((c) => c.id === selectedId) || collaborators[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetUser) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/verify-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: targetUser.id,
          pin,
          expectedPin: targetUser.demoPin,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Clé d'accès refusée.");
        onAudit(
          data.locked ? "USER_ACCOUNT_LOCKED_BRUTEFORCE" : "USER_PIN_LOGIN_FAILED",
          data.locked ? "critical" : "warning",
          targetUser.fullName,
          data.error || "PIN invalide"
        );
      } else {
        onAudit(
          "USER_PIN_LOGIN_SUCCESS",
          "info",
          `${targetUser.fullName} (${ROLE_LABELS[targetUser.role]})`,
          "Bascule de session collaborateur vérifiée par clé d'accès"
        );
        onSwitchUser(targetUser.id);
        setPin("");
        onClose();
      }
    } catch {
      setError("Erreur réseau lors de la vérification.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A110D]/75 p-4 backdrop-blur-sm">
      <div className="bakery-card relative w-full max-w-md overflow-hidden p-6">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-[#6C594E] hover:bg-[#F2EBE0]"
          aria-label="Fermer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#221611] text-[#E6B16A]">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-semibold text-[#241813]">
              Accès Multi-Utilisateurs Sécurisé
            </h2>
            <p className="text-xs text-[#6C594E]">
              Protection anti-brute-force · Verrouillage auto après 5 échecs
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#6C594E]">
              Collaborateur
            </label>
            <div className="grid grid-cols-1 gap-2">
              {collaborators
                .filter((c) => c.isActive)
                .map((user) => (
                  <button
                    key={user.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(user.id);
                      setError(null);
                    }}
                    className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition ${
                      selectedId === user.id
                        ? "border-[#C07324] bg-[#FDF3E4]"
                        : "border-[#E8DFD3] bg-white hover:bg-[#FAF6F0]"
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#241813]">{user.fullName}</p>
                      <p className="text-xs text-[#6C594E]">{ROLE_LABELS[user.role]}</p>
                    </div>
                    <span className="font-mono-code rounded-md bg-[#F2EBE0] px-2 py-0.5 text-[11px] text-[#6C594E]">
                      PIN démo: {user.demoPin}
                    </span>
                  </button>
                ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="collab-pin-input"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#6C594E]"
            >
              Clé d&apos;accès / Code PIN personnel
            </label>
            <input
              id="collab-pin-input"
              type="password"
              inputMode="numeric"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Saisir le PIN (ex: 1234)"
              required
              className="input-warm font-mono-code w-full px-3.5 py-2.5 text-center text-lg tracking-[0.35em]"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-[#A64123]/30 bg-[#FEF2EE] p-3 text-xs text-[#A64123]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !pin}
            className="btn-primary flex w-full items-center justify-center gap-2 py-2.5 text-sm disabled:opacity-50"
          >
            <UserCheck className="h-4 w-4" />
            {loading ? "Vérification..." : "Ouvrir la session"}
          </button>

          <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#8F7C70]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#25694A]" />
            Permissions RBAC appliquées automatiquement au profil sélectionné
          </p>
        </form>
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import { KeyRound, Lock, Plus, ShieldAlert, ShieldCheck, UserPlus, Users } from "lucide-react";
import type { BakeryAppState, CollaboratorUser, PermissionKey, UserRole } from "@/lib/types";
import { ALL_PERMISSIONS, DEFAULT_ROLE_PERMISSIONS, ROLE_LABELS } from "@/lib/demo-store";

interface TeamSecurityViewProps {
  state: BakeryAppState;
  onAddCollaborator: (user: Omit<CollaboratorUser, "id" | "failedAttempts" | "lastLoginAt">) => void;
  onToggleCollaboratorActive: (userId: string) => void;
  onUpdateCollaboratorPermissions: (userId: string, permissions: PermissionKey[]) => void;
  onOpenLockScreen: () => void;
}

export default function TeamSecurityView({
  state,
  onAddCollaborator,
  onToggleCollaboratorActive,
  onUpdateCollaboratorPermissions,
  onOpenLockScreen,
}: TeamSecurityViewProps) {
  const [showAdd, setShowAdd] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<UserRole>("cashier");
  const [pin, setPin] = useState("5588");
  const [selectedPerms, setSelectedPerms] = useState<PermissionKey[]>(
    DEFAULT_ROLE_PERMISSIONS.cashier
  );
  const [editingUserId, setEditingUserId] = useState<string | null>(null);

  const handleRoleChange = (nextRole: UserRole) => {
    setRole(nextRole);
    setSelectedPerms(DEFAULT_ROLE_PERMISSIONS[nextRole]);
  };

  const togglePerm = (perm: PermissionKey) => {
    setSelectedPerms((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  };

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !pin.trim()) return;
    const prefix = role.slice(0, 3).toUpperCase();
    const tail = Math.floor(1000 + Math.random() * 8999);
    onAddCollaborator({
      fullName: fullName.trim(),
      email: email.trim() || `${fullName.toLowerCase().replace(/\s+/g, ".")}@dlices.ci`,
      phone: phone.trim() || "+225 07 00 00 00",
      role,
      permissions: selectedPerms,
      accessKeyMasked: `USR-${prefix}-••••-${tail}`,
      demoPin: pin.trim(),
      isActive: true,
    });
    setFullName("");
    setEmail("");
    setPhone("");
    setPin(String(Math.floor(1000 + Math.random() * 8999)));
    setShowAdd(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#241813]">
            Collaborateurs, Profils RBAC &amp; Audit Sécurité
          </h1>
          <p className="text-sm text-[#6C594E]">
            Configurez librement vos collaborateurs, leurs profils d&apos;accès granulaires et leurs clés personnelles sécurisées.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onOpenLockScreen}
            className="btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs"
          >
            <Lock className="h-3.5 w-3.5" /> Tester Connexion PIN
          </button>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs"
          >
            <UserPlus className="h-4 w-4" /> Créer un Collaborateur
          </button>
        </div>
      </div>

      {showAdd && (
        <form onSubmit={handleCreateUser} className="bakery-card space-y-4 p-5">
          <h2 className="font-display text-lg font-semibold text-[#241813]">
            Nouveau compte collaborateur &amp; clé d&apos;accès personnelle
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="text-xs font-semibold text-[#6C594E]">Nom complet</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="input-warm mt-1 w-full px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#6C594E]">Téléphone</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="input-warm mt-1 w-full px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#6C594E]">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-warm mt-1 w-full px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#6C594E]">Profil métier</label>
              <select
                value={role}
                onChange={(e) => handleRoleChange(e.target.value as UserRole)}
                className="input-warm mt-1 w-full px-3 py-2 text-sm"
              >
                {(Object.keys(ROLE_LABELS) as UserRole[]).map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-[#6C594E]">
                Clé d&apos;accès / PIN initial (haché scrypt)
              </label>
              <input
                type="text"
                required
                minLength={4}
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                className="input-warm font-mono-code mt-1 w-full px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#6C594E]">
              Permissions autorisées pour ce profil (RBAC granulaire)
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {ALL_PERMISSIONS.map((perm) => {
                const checked = selectedPerms.includes(perm.key);
                return (
                  <label
                    key={perm.key}
                    className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-xs transition ${
                      checked
                        ? "border-[#C07324] bg-[#FDF3E4] font-semibold text-[#241813]"
                        : "border-[#E8DFD3] bg-white text-[#6C594E]"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => togglePerm(perm.key)}
                      className="accent-[#C07324]"
                    />
                    {perm.label}
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowAdd(false)} className="btn-secondary px-4 py-2 text-xs">
              Annuler
            </button>
            <button type="submit" className="btn-primary inline-flex items-center gap-1.5 px-5 py-2 text-xs">
              <Plus className="h-3.5 w-3.5" /> Créer le collaborateur
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {state.collaborators.map((user) => {
          const isEditing = editingUserId === user.id;
          return (
            <div key={user.id} className="bakery-card p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#221611] font-display text-base font-bold text-[#F2C382]">
                    {user.fullName
                      .split(" ")
                      .map((w) => w[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-[#241813]">{user.fullName}</h3>
                      {user.id === state.currentUserId && (
                        <span className="rounded-full bg-[#EAF5EF] px-2 py-0.5 text-[10px] font-semibold text-[#25694A]">
                          Session active
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#6C594E]">
                      {ROLE_LABELS[user.role]} · {user.phone}
                    </p>
                  </div>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    user.isActive
                      ? "bg-[#EAF5EF] text-[#25694A]"
                      : "bg-[#FEF2EE] text-[#A64123]"
                  }`}
                >
                  {user.isActive ? "Actif" : "Suspendu"}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#FAF6F0] px-3 py-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-mono-code text-[#241813]">
                  <KeyRound className="h-3.5 w-3.5 text-[#C07324]" />
                  {user.accessKeyMasked} (PIN: {user.demoPin})
                </span>
                <span className="text-[#8F7C70]">{user.lastLoginAt}</span>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {user.permissions.map((pk) => {
                  const found = ALL_PERMISSIONS.find((a) => a.key === pk);
                  return (
                    <span
                      key={pk}
                      className="rounded-md border border-[#E8DFD3] bg-white px-2 py-0.5 text-[11px] text-[#6C594E]"
                    >
                      {found?.label || pk}
                    </span>
                  );
                })}
              </div>

              {isEditing && (
                <div className="mt-3 rounded-xl border border-[#C07324]/30 bg-[#FDF3E4]/60 p-3">
                  <p className="mb-2 text-xs font-semibold text-[#241813]">
                    Modifier les droits de {user.fullName} :
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {ALL_PERMISSIONS.map((perm) => {
                      const has = user.permissions.includes(perm.key);
                      return (
                        <label key={perm.key} className="flex cursor-pointer items-center gap-1.5 text-xs">
                          <input
                            type="checkbox"
                            checked={has}
                            onChange={() => {
                              const next = has
                                ? user.permissions.filter((p) => p !== perm.key)
                                : [...user.permissions, perm.key];
                              onUpdateCollaboratorPermissions(user.id, next);
                            }}
                            className="accent-[#C07324]"
                          />
                          {perm.label}
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-[#F2EBE0] pt-3">
                <button
                  type="button"
                  onClick={() => setEditingUserId(isEditing ? null : user.id)}
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  {isEditing ? "Fermer permissions" : "Personnaliser droits"}
                </button>
                {user.role !== "owner" && (
                  <button
                    type="button"
                    onClick={() => onToggleCollaboratorActive(user.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      user.isActive
                        ? "bg-[#FEF2EE] text-[#A64123] hover:bg-[#FDE2DA]"
                        : "bg-[#EAF5EF] text-[#25694A] hover:bg-[#D9EFE3]"
                    }`}
                  >
                    {user.isActive ? "Révoquer / Suspendre" : "Réactiver l'accès"}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="bakery-card p-5">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-[#C07324]" />
            <h2 className="font-display text-lg font-semibold text-[#241813]">
              Journal d&apos;Audit Sécurité &amp; Anti-Intrusion
            </h2>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF5EF] px-2.5 py-1 text-xs font-semibold text-[#25694A]">
            <ShieldCheck className="h-3.5 w-3.5" /> Protection Active
          </span>
        </div>

        <div className="space-y-2">
          {state.auditLogs.map((log) => (
            <div
              key={log.id}
              className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
                log.severity === "critical"
                  ? "border-[#A64123]/30 bg-[#FEF2EE]"
                  : log.severity === "warning"
                    ? "border-[#C07324]/30 bg-[#FDF3E4]"
                    : "border-[#EAE0D5] bg-[#FAF6F0]/70"
              }`}
            >
              <div className="flex items-start gap-2.5">
                {log.severity === "critical" ? (
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#A64123]" />
                ) : (
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#25694A]" />
                )}
                <div>
                  <p className="font-semibold text-[#241813]">
                    <span className="font-mono-code mr-2 text-[11px]">{log.eventType}</span>
                    · {log.actorLabel}
                  </p>
                  <p className="text-[#6C594E]">{log.details}</p>
                </div>
              </div>
              <div className="text-right font-mono-code text-[11px] text-[#8F7C70]">
                <p>{log.deviceFingerprint}</p>
                <p>{log.createdAt}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

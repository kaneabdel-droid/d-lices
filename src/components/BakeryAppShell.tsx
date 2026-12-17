"use client";

import { useEffect, useState } from "react";
import {
  Cake,
  Calculator,
  Cloud,
  Flame,
  KeyRound,
  LayoutDashboard,
  Lock,
  Menu,
  Package,
  QrCode,
  Recycle,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Store,
  Users,
  X,
} from "lucide-react";
import type {
  AccountingEntry,
  BakeryAppState,
  BulkReturnBatch,
  CashRegisterClosure,
  CollaboratorUser,
  CustomerOrder,
  DeliveryRun,
  Distributor,
  EnterpriseSyncState,
  LicenseTierCode,
  NavTab,
  PaymentMethod,
  PayrollRecord,
  PermissionKey,
  Product,
  PurchaseOrder,
  RawInput,
  Recipe,
  SyncLogEntry,
  UpdateRecord,
} from "@/lib/types";
import { INITIAL_DEMO_STATE, PAYMENT_LABELS, ROLE_LABELS } from "@/lib/demo-store";
import { loadStateFromIndexedDb, saveStateToIndexedDb } from "@/lib/indexed-db";
import PwaInstaller from "./PwaInstaller";
import LockScreenModal from "./LockScreenModal";
import DashboardView from "./views/DashboardView";
import PosView from "./views/PosView";
import ProductionView from "./views/ProductionView";
import InventoryView from "./views/InventoryView";
import OrdersCeremoniesView from "./views/OrdersCeremoniesView";
import DistributorsDeliveriesView from "./views/DistributorsDeliveriesView";
import ReturnsBulkView from "./views/ReturnsBulkView";
import AccountingView from "./views/AccountingView";
import SyncTransferView from "./views/SyncTransferView";
import TeamSecurityView from "./views/TeamSecurityView";
import LicenseUpdateView from "./views/LicenseUpdateView";
import SettingsBackupView from "./views/SettingsBackupView";

const STORAGE_KEY = "dlices_autonomous_v2";

interface NavItem {
  id: NavTab;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  requiredPerm?: PermissionKey;
}

const NAV_ITEMS: NavItem[] = [
  { id: "dashboard", label: "Tableau de bord", shortLabel: "Accueil", icon: LayoutDashboard },
  { id: "pos", label: "Caisse & Paiements", shortLabel: "Caisse", icon: ShoppingCart, requiredPerm: "pos.sell" },
  { id: "production", label: "Production & Recettes", shortLabel: "Fournil", icon: Flame, requiredPerm: "production.manage" },
  { id: "inventory", label: "Stock & Intrants", shortLabel: "Stock", icon: Package, requiredPerm: "inventory.manage" },
  { id: "orders", label: "Commandes & Cérémonies", shortLabel: "Cérémonies", icon: Cake, requiredPerm: "orders.manage" },
  { id: "distributors", label: "Distributeurs & Livraisons", shortLabel: "Kiosques", icon: Store, requiredPerm: "deliveries.manage" },
  { id: "returns", label: "Retours & Vrac / Sac", shortLabel: "Retours", icon: Recycle, requiredPerm: "returns.manage" },
  { id: "accounting", label: "Comptabilité & Rapport Z", shortLabel: "Compta", icon: Calculator, requiredPerm: "accounting.view" },
  { id: "sync", label: "Synchro Cloud / QR / BT", shortLabel: "Synchro", icon: QrCode, requiredPerm: "sync.manage" },
  { id: "team", label: "Équipe & Sécurité", shortLabel: "Équipe", icon: Users, requiredPerm: "team.manage" },
  { id: "license", label: "Licence & Mises à jour", shortLabel: "Licence", icon: KeyRound, requiredPerm: "license.manage" },
  { id: "settings", label: "Paramètres & Sauvegarde", shortLabel: "Réglages", icon: Settings },
];

export default function BakeryAppShell() {
  const [state, setState] = useState<BakeryAppState>(INITIAL_DEMO_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [activeTab, setActiveTab] = useState<NavTab>("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [lockOpen, setLockOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        // 1. Chargement prioritaire depuis IndexedDB (haute capacité hors-ligne)
        let parsed = await loadStateFromIndexedDb<Partial<BakeryAppState>>();
        // 2. Migration transparente depuis localStorage si premier lancement IndexedDB
        if (!parsed) {
          const saved = window.localStorage.getItem(STORAGE_KEY);
          if (saved) parsed = JSON.parse(saved) as Partial<BakeryAppState>;
        }
        if (parsed && active) {
          setState((prev) => ({
            ...prev,
            ...parsed,
            recipes: parsed.recipes && parsed.recipes.length > 0 ? parsed.recipes : prev.recipes,
            productionBatches: parsed.productionBatches || prev.productionBatches,
            closures: parsed.closures && parsed.closures.length > 0 ? parsed.closures : prev.closures,
            payrollRecords:
              parsed.payrollRecords && parsed.payrollRecords.length > 0
                ? parsed.payrollRecords
                : prev.payrollRecords,
            organization: { ...prev.organization, ...(parsed.organization || {}) },
            license: { ...prev.license, ...(parsed.license || {}) },
            sync: { ...prev.sync, ...(parsed.sync || {}) },
          }));
        }
        const params = new URLSearchParams(window.location.search);
        const tabParam = params.get("tab") as NavTab | null;
        if (tabParam && NAV_ITEMS.some((n) => n.id === tabParam) && active) {
          setActiveTab(tabParam);
        }
      } catch {
        // État initial conservé
      }
      if (active) setHydrated(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    // Persistance principale haute capacité IndexedDB + secours léger localStorage
    saveStateToIndexedDb(state);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Si localStorage dépasse 5 Mo (ex. centaines de signatures), IndexedDB conserve tout intact !
    }
  }, [state, hydrated]);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3600);
  };

  const currentUser =
    state.collaborators.find((c) => c.id === state.currentUserId) || state.collaborators[0];

  const hasPermission = (perm?: PermissionKey) => {
    if (!perm) return true;
    if (currentUser?.role === "owner") return true;
    return currentUser?.permissions.includes(perm) ?? false;
  };

  const appendAudit = (
    eventType: string,
    severity: "info" | "warning" | "critical",
    actorLabel: string,
    details: string
  ) => {
    setState((prev) => ({
      ...prev,
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          eventType,
          severity,
          actorLabel,
          deviceFingerprint: prev.license.devices[0]?.fingerprintShort || "FP-LOCAL",
          details,
          createdAt: new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }),
        },
        ...prev.auditLogs.slice(0, 29),
      ],
    }));
  };

  const handleCompleteSale = ({
    items,
    total,
    paymentMethod,
    pricingMode,
    customerNote,
    mobileReference,
  }: {
    items: { product: Product; qty: number; unitPrice: number }[];
    total: number;
    paymentMethod: PaymentMethod;
    pricingMode: "retail" | "distributor";
    customerNote: string;
    mobileReference: string;
  }) => {
    const today = new Date().toISOString().slice(0, 10);
    setState((prev) => {
      const updatedProducts = prev.products.map((prod) => {
        const bought = items.find((i) => i.product.id === prod.id);
        return bought ? { ...prod, stockQty: Math.max(0, prod.stockQty - bought.qty) } : prod;
      });
      const newEntry: AccountingEntry = {
        id: `acc-${Date.now()}`,
        entryType: "income",
        category: pricingMode === "distributor" ? "Vente Gros / Kiosque" : "Ventes Comptoir (POS)",
        label: `Ticket ${items.reduce((s, i) => s + i.qty, 0)} art.${customerNote ? ` · ${customerNote}` : ""}`,
        amount: total,
        paymentMethod,
        referenceCode: mobileReference || `POS-${Date.now().toString().slice(-4)}`,
        recordedBy: currentUser.fullName,
        entryDate: today,
      };
      return {
        ...prev,
        products: updatedProducts,
        accounting: [newEntry, ...prev.accounting],
      };
    });
    notify(`Encaissement validé (${PAYMENT_LABELS[paymentMethod]}) !`);
  };

  const handleAdjustProductStock = (id: string, delta: number) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.id === id ? { ...p, stockQty: Math.max(0, p.stockQty + delta) } : p
      ),
    }));
    notify(delta > 0 ? `Fournée ajoutée (+${delta})` : `Stock ajusté (${delta})`);
  };

  const handleAddProduct = (prod: Omit<Product, "id">) => {
    setState((prev) => ({
      ...prev,
      products: [{ ...prod, id: `prd-${Date.now()}` }, ...prev.products],
    }));
    notify(`Produit « ${prod.name} » ajouté.`);
  };

  const handleAdjustInputStock = (id: string, delta: number) => {
    setState((prev) => ({
      ...prev,
      inputs: prev.inputs.map((i) =>
        i.id === id
          ? {
              ...i,
              stockQty: Math.max(0, i.stockQty + delta),
              lastRestockDate: delta > 0 ? new Date().toISOString().slice(0, 10) : i.lastRestockDate,
            }
          : i
      ),
    }));
    notify(delta > 0 ? "Réapprovisionnement intrant enregistré." : "Sortie intrant enregistrée.");
  };

  const handleAddInput = (input: Omit<RawInput, "id">) => {
    setState((prev) => ({
      ...prev,
      inputs: [{ ...input, id: `inp-${Date.now()}` }, ...prev.inputs],
    }));
    notify(`Intrant « ${input.name} » ajouté.`);
  };

  const handleAddOrder = (order: Omit<CustomerOrder, "id" | "orderNumber" | "createdAt">) => {
    const today = new Date().toISOString().slice(0, 10);
    const num = `${order.orderType === "ceremony" ? "CER" : "CMD"}-2026-${String(state.orders.length + 86).padStart(3, "0")}`;
    setState((prev) => {
      const nextAccounting =
        order.depositPaid > 0
          ? [
              {
                id: `acc-${Date.now()}`,
                entryType: "income" as const,
                category: order.orderType === "ceremony" ? "Acompte Cérémonie" : "Acompte Commande",
                label: `Acompte ${num} · ${order.customerName}`,
                amount: order.depositPaid,
                paymentMethod: order.paymentMethod,
                referenceCode: num,
                recordedBy: currentUser.fullName,
                entryDate: today,
              },
              ...prev.accounting,
            ]
          : prev.accounting;
      return {
        ...prev,
        orders: [
          { ...order, id: `ord-${Date.now()}`, orderNumber: num, createdAt: today },
          ...prev.orders,
        ],
        accounting: nextAccounting,
      };
    });
    notify(`Commande ${num} enregistrée.`);
  };

  const handleUpdateOrderStatus = (orderId: string, status: CustomerOrder["status"]) => {
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => (o.id === orderId ? { ...o, status } : o)),
    }));
    notify("Statut mis à jour.");
  };

  const handleCollectOrderBalance = (orderId: string, method: PaymentMethod) => {
    const target = state.orders.find((o) => o.id === orderId);
    if (!target) return;
    const balance = Math.max(0, target.totalAmount - target.depositPaid);
    if (balance <= 0) return;
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => (o.id === orderId ? { ...o, depositPaid: o.totalAmount } : o)),
      accounting: [
        {
          id: `acc-${Date.now()}`,
          entryType: "income",
          category: "Solde Cérémonie / Commande",
          label: `Solde ${target.orderNumber} · ${target.customerName}`,
          amount: balance,
          paymentMethod: method,
          referenceCode: target.orderNumber,
          recordedBy: currentUser.fullName,
          entryDate: new Date().toISOString().slice(0, 10),
        },
        ...prev.accounting,
      ],
    }));
    notify("Solde commande encaissé.");
  };

  const handleAddDistributor = (dist: Omit<Distributor, "id">) => {
    setState((prev) => ({
      ...prev,
      distributors: [{ ...dist, id: `dist-${Date.now()}` }, ...prev.distributors],
    }));
    notify(`Distributeur « ${dist.name} » ajouté.`);
  };

  const handleCollectDistributorPayment = (distId: string, amount: number, method: PaymentMethod) => {
    const dist = state.distributors.find((d) => d.id === distId);
    if (!dist) return;
    setState((prev) => ({
      ...prev,
      distributors: prev.distributors.map((d) =>
        d.id === distId ? { ...d, balanceDue: Math.max(0, d.balanceDue - amount) } : d
      ),
      accounting: [
        {
          id: `acc-${Date.now()}`,
          entryType: "income",
          category: "Distributeurs & Kiosques",
          label: `Règlement créance · ${dist.name}`,
          amount,
          paymentMethod: method,
          recordedBy: currentUser.fullName,
          entryDate: new Date().toISOString().slice(0, 10),
        },
        ...prev.accounting,
      ],
    }));
    notify(`Encaissement distributeur enregistré (${dist.name}).`);
  };

  const handleAddDelivery = (run: Omit<DeliveryRun, "id" | "deliveryCode">) => {
    const code = `LIV-27-${String(state.deliveries.length + 1).padStart(2, "0")}`;
    setState((prev) => ({
      ...prev,
      deliveries: [{ ...run, id: `del-${Date.now()}`, deliveryCode: code }, ...prev.deliveries],
    }));
    notify(`Bon de livraison ${code} créé.`);
  };

  const handleAdvanceDeliveryStatus = (deliveryId: string, nextStatus: DeliveryRun["status"]) => {
    setState((prev) => ({
      ...prev,
      deliveries: prev.deliveries.map((d) =>
        d.id === deliveryId
          ? {
              ...d,
              status: nextStatus,
              amountCollected: nextStatus === "delivered" ? d.totalValue : d.amountCollected,
            }
          : d
      ),
    }));
    notify(nextStatus === "delivered" ? "Livraison confirmée !" : "Tournée en route.");
  };

  const handleSignDelivery = (
    deliveryId: string,
    payload: { signatureDataUrl: string; signedBy: string; amountCollected: number }
  ) => {
    const run = state.deliveries.find((d) => d.id === deliveryId);
    const nowTime = new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
    setState((prev) => ({
      ...prev,
      deliveries: prev.deliveries.map((d) =>
        d.id === deliveryId
          ? {
              ...d,
              status: "delivered",
              amountCollected: payload.amountCollected,
              signatureDataUrl: payload.signatureDataUrl,
              signedBy: payload.signedBy,
              signedAt: nowTime,
            }
          : d
      ),
    }));
    appendAudit(
      "DELIVERY_SIGNED",
      "info",
      currentUser.fullName,
      `Bon ${run?.deliveryCode || deliveryId} signé tactilement par ${payload.signedBy} à ${nowTime}`
    );
    notify(`Livraison ${run?.deliveryCode || ""} signée par ${payload.signedBy} !`);
  };

  const handleAddReturnBatch = (batch: Omit<BulkReturnBatch, "id" | "recordedAt">) => {
    setState((prev) => ({
      ...prev,
      returns: [
        { ...batch, id: `ret-${Date.now()}`, recordedAt: new Date().toISOString().slice(0, 10) },
        ...prev.returns,
      ],
    }));
    notify(`${batch.sackCount} sac(s) vrac enregistrés.`);
  };

  const handleSellBulkBatch = (batchId: string, buyerName: string, method: PaymentMethod) => {
    const batch = state.returns.find((r) => r.id === batchId);
    if (!batch) return;
    const revenue = batch.sackCount * batch.pricePerSack;
    setState((prev) => ({
      ...prev,
      returns: prev.returns.map((r) =>
        r.id === batchId
          ? { ...r, status: "sold", buyerName, paymentMethod: method, resaleRevenue: revenue }
          : r
      ),
      accounting: [
        {
          id: `acc-${Date.now()}`,
          entryType: "income",
          category: "Revente Retours en Vrac",
          label: `Vente ${batch.sackCount} sacs (${batch.weightKg} kg) · ${buyerName}`,
          amount: revenue,
          paymentMethod: method,
          referenceCode: `VRAC-${Date.now().toString().slice(-4)}`,
          recordedBy: currentUser.fullName,
          entryDate: new Date().toISOString().slice(0, 10),
        },
        ...prev.accounting,
      ],
    }));
    notify("Sacs vrac vendus et recette ajoutée à la caisse !");
  };

  const handleAddAccountingEntry = (
    entry: Omit<AccountingEntry, "id" | "recordedBy" | "entryDate">
  ) => {
    setState((prev) => ({
      ...prev,
      accounting: [
        {
          ...entry,
          id: `acc-${Date.now()}`,
          recordedBy: currentUser.fullName,
          entryDate: new Date().toISOString().slice(0, 10),
        },
        ...prev.accounting,
      ],
    }));
    notify("Écriture comptable enregistrée.");
  };

  const handleCloseRegister = (
    payload: Omit<CashRegisterClosure, "id" | "closureCode" | "closedAt" | "closedBy">
  ) => {
    const todayStamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const closureCode = `Z-${todayStamp}-${String(state.closures.length + 1).padStart(2, "0")}`;
    const nowLabel = `Aujourd'hui · ${new Date().toLocaleTimeString("fr-FR", {
      hour: "2-digit",
      minute: "2-digit",
    })}`;
    setState((prev) => ({
      ...prev,
      closures: [
        {
          ...payload,
          id: `clo-${Date.now()}`,
          closureCode,
          closedAt: nowLabel,
          closedBy: currentUser.fullName,
        },
        ...prev.closures,
      ],
    }));

    const hasShortfall = payload.cashVariance < 0 || payload.mobileVariance < 0;
    appendAudit(
      hasShortfall ? "CASH_CLOSURE_VARIANCE_ALERT" : "CASH_CLOSURE_Z_VERIFIED",
      hasShortfall ? "warning" : "info",
      currentUser.fullName,
      `${closureCode} · Écart cash ${payload.cashVariance} FCFA · Écart mobile ${payload.mobileVariance} FCFA`
    );
    notify(`Rapport Z ${closureCode} enregistré et vérifié !`);
  };

  const handleAddPayroll = (
    payload: Omit<PayrollRecord, "id" | "paidAt" | "recordedBy">
  ) => {
    const today = new Date().toISOString().slice(0, 10);
    const id = `pay-${Date.now()}`;
    setState((prev) => ({
      ...prev,
      payrollRecords: [
        {
          ...payload,
          id,
          paidAt: today,
          recordedBy: currentUser.fullName,
        },
        ...prev.payrollRecords,
      ],
      accounting: [
        {
          id: `acc-${Date.now()}`,
          entryType: "expense",
          category: "Salaires & Primes",
          label: `${payload.recordType === "advance" ? "Avance" : payload.recordType === "bonus" ? "Prime" : "Salaire"} · ${payload.collaboratorName}${payload.note ? ` (${payload.note})` : ""}`,
          amount: payload.amount,
          paymentMethod: payload.paymentMethod,
          referenceCode: `PAIE-${id.slice(-4).toUpperCase()}`,
          recordedBy: currentUser.fullName,
          entryDate: today,
        },
        ...prev.accounting,
      ],
    }));
    notify(`Règlement équipe enregistré pour ${payload.collaboratorName} et débité en comptabilité.`);
  };

  const handleUpdateSyncConfig = (patch: Partial<EnterpriseSyncState>) => {
    setState((prev) => ({
      ...prev,
      sync: { ...prev.sync, ...patch },
    }));
  };

  const handleApplyMergedState = (
    nextState: BakeryAppState,
    log: SyncLogEntry,
    toastMessage: string
  ) => {
    setState(nextState);
    appendAudit(
      `SYNC_${log.channel.toUpperCase()}`,
      "info",
      currentUser.fullName,
      `${log.peerLabel} · ${log.recordsCount} enreg. · Checksum ${log.checksum}`
    );
    notify(toastMessage);
  };

  const handleAddCollaborator = (
    user: Omit<CollaboratorUser, "id" | "failedAttempts" | "lastLoginAt">
  ) => {
    setState((prev) => ({
      ...prev,
      collaborators: [
        ...prev.collaborators,
        { ...user, id: `usr-${Date.now()}`, failedAttempts: 0, lastLoginAt: "Jamais connecté" },
      ],
    }));
    appendAudit(
      "COLLABORATOR_CREATED",
      "info",
      currentUser.fullName,
      `Création profil ${user.fullName} (${ROLE_LABELS[user.role]})`
    );
    notify(`Collaborateur « ${user.fullName} » créé.`);
  };

  const handleToggleCollaboratorActive = (userId: string) => {
    setState((prev) => ({
      ...prev,
      collaborators: prev.collaborators.map((c) =>
        c.id === userId ? { ...c, isActive: !c.isActive } : c
      ),
    }));
    notify("Statut d'accès collaborateur mis à jour.");
  };

  const handleUpdateCollaboratorPermissions = (userId: string, permissions: PermissionKey[]) => {
    setState((prev) => ({
      ...prev,
      collaborators: prev.collaborators.map((c) =>
        c.id === userId ? { ...c, permissions } : c
      ),
    }));
    notify("Permissions RBAC mises à jour.");
  };

  const handleRevokeDevice = (deviceId: string) => {
    const dev = state.license.devices.find((d) => d.id === deviceId);
    setState((prev) => ({
      ...prev,
      license: {
        ...prev.license,
        devices: prev.license.devices.map((d) =>
          d.id === deviceId ? { ...d, isRevoked: true } : d
        ),
      },
    }));
    appendAudit(
      "DEVICE_SEAT_REVOKED",
      "warning",
      currentUser.fullName,
      `Révocation du poste ${dev?.deviceName || deviceId}`
    );
    notify("Poste révoqué et place libérée.");
  };

  const handleActivateLicense = (payload: {
    tierCode: LicenseTierCode;
    maxDevices: number;
    keyMasked: string;
    fingerprint: string;
    deviceName: string;
    deviceType: "mobile" | "tablet" | "desktop";
  }) => {
    setState((prev) => ({
      ...prev,
      license: {
        ...prev.license,
        tierCode: payload.tierCode,
        maxDevices: payload.maxDevices,
        keyMasked: payload.keyMasked,
        signatureVerified: true,
        status: "active",
        devices: [
          {
            id: `dev-${Date.now()}`,
            deviceName: payload.deviceName,
            deviceType: payload.deviceType,
            fingerprintShort: payload.fingerprint,
            lastIp: "Poste local vérifié",
            lastHeartbeatAt: "En ligne maintenant",
            isCurrentDevice: true,
            isRevoked: false,
          },
          ...prev.license.devices.filter((d) => !d.isCurrentDevice).slice(0, payload.maxDevices - 1),
        ],
      },
    }));
    appendAudit(
      "LICENSE_ACTIVATED",
      "info",
      currentUser.fullName,
      `Activation clé illimitée ${payload.tierCode.toUpperCase()} (${payload.maxDevices} postes)`
    );
    notify(`Licence ${payload.tierCode.toUpperCase()} illimitée activée !`);
  };

  const handleAddPurchaseOrder = (po: PurchaseOrder) => {
    setState((prev) => ({
      ...prev,
      purchaseOrders: [po, ...prev.purchaseOrders],
    }));
    notify(`Commande licence ${po.referenceCode} enregistrée.`);
  };

  const handleApplyUpdateRecord = (
    record: UpdateRecord,
    featureFlags: Record<string, boolean>
  ) => {
    setState((prev) => ({
      ...prev,
      organization: {
        ...prev.organization,
        appVersion: record.toVersion,
        featureFlags: { ...prev.organization.featureFlags, ...featureFlags },
      },
      updateHistory: [record, ...prev.updateHistory],
    }));
    appendAudit(
      "DELTA_UPDATE_APPLIED",
      "info",
      currentUser.fullName,
      `MAJ ${record.updateCode} (v${record.fromVersion} → v${record.toVersion}) · 100% données intactes`
    );
    notify(`Mise à jour v${record.toVersion} appliquée sans toucher aux données !`);
  };

  const handleExecuteBatch = ({
    recipe,
    multiplier,
    actualProducedQty,
    defectQty,
    totalInputCost,
    realUnitCost,
    deductions,
  }: {
    recipe: Recipe;
    multiplier: number;
    actualProducedQty: number;
    defectQty: number;
    totalInputCost: number;
    realUnitCost: number;
    deductions: { inputId: string; qty: number }[];
  }) => {
    const product = state.products.find((p) => p.id === recipe.productId);
    const expectedQty = Math.round(recipe.batchYieldQty * multiplier);
    const flourSacksUsed = Math.round(recipe.flourSacksPerBatch * multiplier * 100) / 100;
    const yieldPer50kgSack =
      flourSacksUsed > 0 ? Math.round(actualProducedQty / flourSacksUsed) : null;
    const batchCode = `FRN-${new Date().getDate().toString().padStart(2, "0")}-${String(
      state.productionBatches.length + 1
    ).padStart(2, "0")}`;
    const nowTime = new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

    setState((prev) => ({
      ...prev,
      // 1. Déduction automatique de chaque intrant utilisé
      inputs: prev.inputs.map((inp) => {
        const used = deductions.find((d) => d.inputId === inp.id);
        if (!used) return inp;
        const remaining = Math.max(0, Math.round((inp.stockQty - used.qty) * 100) / 100);
        return { ...inp, stockQty: remaining };
      }),
      // 2. Crédit du stock produit fini + mise à jour du coût de revient unitaire réel
      products: prev.products.map((prod) =>
        prod.id === recipe.productId
          ? {
              ...prod,
              stockQty: prod.stockQty + actualProducedQty,
              costPrice: realUnitCost > 0 ? realUnitCost : prod.costPrice,
            }
          : prod
      ),
      // 3. Traçabilité fournée + rendement sac 50 kg
      productionBatches: [
        {
          id: `bat-${Date.now()}`,
          batchCode,
          recipeId: recipe.id,
          productId: recipe.productId,
          productName: product?.name || recipe.name,
          multiplier,
          expectedQty,
          actualProducedQty,
          defectQty,
          flourSacksUsed,
          yieldPer50kgSack,
          totalInputCost,
          realUnitCost,
          bakerName: currentUser.fullName,
          bakedAt: `Aujourd'hui · ${nowTime}`,
        },
        ...prev.productionBatches,
      ],
    }));

    appendAudit(
      "PRODUCTION_BATCH_COMPLETED",
      "info",
      currentUser.fullName,
      `${batchCode} · +${actualProducedQty} ${product?.name || recipe.name} (${deductions.length} intrants déduits automatiquement)`
    );
    notify(
      `Fournée ${batchCode} validée : +${actualProducedQty} pcs en stock et ${deductions.length} intrants déduits !`
    );
  };

  const handleAddRecipe = (recipe: Omit<Recipe, "id">) => {
    setState((prev) => ({
      ...prev,
      recipes: [{ ...recipe, id: `rec-${Date.now()}` }, ...prev.recipes],
    }));
    notify(`Fiche recette « ${recipe.name} » enregistrée.`);
  };

  const handleQuickRestockInput = (inputId: string, qty: number, estimatedCost: number) => {
    const inp = state.inputs.find((i) => i.id === inputId);
    if (!inp) return;
    const today = new Date().toISOString().slice(0, 10);
    setState((prev) => ({
      ...prev,
      inputs: prev.inputs.map((i) =>
        i.id === inputId
          ? { ...i, stockQty: Math.round((i.stockQty + qty) * 100) / 100, lastRestockDate: today }
          : i
      ),
      accounting: [
        {
          id: `acc-${Date.now()}`,
          entryType: "expense",
          category: "Approvisionnement Intrants",
          label: `Réapprovisionnement +${qty} ${inp.unit} · ${inp.name}`,
          amount: estimatedCost,
          paymentMethod: "virement",
          referenceCode: `APP-${Date.now().toString().slice(-4)}`,
          recordedBy: currentUser.fullName,
          entryDate: today,
        },
        ...prev.accounting,
      ],
    }));
    notify(`+${qty} ${inp.unit} de ${inp.name} ajoutés au stock et enregistrés en comptabilité.`);
  };

  const handleUpdateOrganization = (patch: Partial<BakeryAppState["organization"]>) => {
    setState((prev) => ({
      ...prev,
      organization: { ...prev.organization, ...patch },
    }));
    notify("Identité de la boulangerie mise à jour.");
  };

  const handleRestoreState = (restored: BakeryAppState) => {
    setState(restored);
    appendAudit(
      "ENCRYPTED_BACKUP_RESTORED",
      "info",
      currentUser.fullName,
      `Restauration chiffrée AES-256 réussie pour ${restored.organization.name}`
    );
    notify("Sauvegarde chiffrée restaurée avec succès !");
  };

  const lowStockCount =
    state.inputs.filter((i) => i.stockQty <= i.minThreshold).length +
    state.products.filter((p) => p.stockQty <= p.minStockAlert).length;
  const activeCeremoniesCount = state.orders.filter(
    (o) => o.orderType === "ceremony" && o.status !== "delivered" && o.status !== "cancelled"
  ).length;
  const activeDeliveriesCount = state.deliveries.filter(
    (d) => d.status === "preparing" || d.status === "on_route"
  ).length;

  const navBadges: Partial<Record<NavTab, { count: number; cls: string }>> = {
    inventory:
      lowStockCount > 0 ? { count: lowStockCount, cls: "bg-[#A64123] text-white" } : undefined,
    orders:
      activeCeremoniesCount > 0
        ? { count: activeCeremoniesCount, cls: "bg-[#C07324] text-white" }
        : undefined,
    distributors:
      activeDeliveriesCount > 0
        ? { count: activeDeliveriesCount, cls: "bg-white/15 text-[#F2C382]" }
        : undefined,
  };

  const activeNavObj = NAV_ITEMS.find((n) => n.id === activeTab);
  const canViewActiveTab = hasPermission(activeNavObj?.requiredPerm);
  const brandLogo = state.organization.logoDataUrl || "/icons/icon-192.jpg";

  return (
    <div className="min-h-screen bg-[#FAF6F0] text-[#241813]">
      {/* Barre latérale Desktop */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col justify-between bg-[#221611] text-[#FAF6F0] lg:flex">
        <div className="overflow-y-auto">
          <div className="flex items-center gap-3 border-b border-white/10 px-5 py-4">
            <img
              src={brandLogo}
              alt="Logo D-lices"
              className="h-10 w-10 rounded-xl border border-[#C07324]/40 object-cover"
            />
            <div className="min-w-0">
              <p className="font-display truncate text-lg font-semibold leading-tight text-white">
                D-lices
              </p>
              <p className="truncate text-[11px] text-[#D8C7B8]">{state.organization.name}</p>
            </div>
          </div>

          <nav className="space-y-0.5 p-3" aria-label="Navigation principale">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              const allowed = hasPermission(item.requiredPerm);
              const badge = navBadges[item.id];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2 text-left text-[13px] font-medium transition ${
                    isActive
                      ? "bg-[#C07324] text-white shadow-sm"
                      : "text-[#D8C7B8] hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {!allowed ? (
                    <Lock className="h-3.5 w-3.5 shrink-0 opacity-60" />
                  ) : badge ? (
                    <span
                      className={`ml-1 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                        isActive ? "bg-white/25 text-white" : badge.cls
                      }`}
                    >
                      {badge.count}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2.5 border-t border-white/10 p-4">
          <div className="rounded-xl bg-white/5 p-3 text-xs">
            <div className="flex items-center justify-between text-[#7FD3A8]">
              <span className="inline-flex items-center gap-1 font-semibold">
                <Cloud className="h-3.5 w-3.5" />
                Cloud Privé · QR/BT
              </span>
              <span className="font-mono-code text-[10px] text-[#E9C186]">
                v{state.organization.appVersion}
              </span>
            </div>
            <p className="mt-1 truncate text-[11px] text-[#D8C7B8]">
              {currentUser.fullName} · {ROLE_LABELS[currentUser.role]}
            </p>
            <button
              type="button"
              onClick={() => setLockOpen(true)}
              className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-white/10 py-1.5 text-[11px] font-semibold text-white hover:bg-white/15"
            >
              <Lock className="h-3 w-3" /> Changer d&apos;utilisateur (PIN)
            </button>
          </div>
        </div>
      </aside>

      {/* En-tête Mobile & Barre Supérieure */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-[#E8DFD3] bg-[#FAF6F0]/95 px-4 py-3 backdrop-blur-md lg:px-8">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E8DFD3] bg-white text-[#241813] lg:hidden"
              aria-label="Ouvrir le menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="lg:hidden">
              <p className="font-display text-base font-bold leading-tight text-[#241813]">
                D-lices
              </p>
              <p className="text-[11px] text-[#6C594E]">{activeNavObj?.label}</p>
            </div>
            <div className="hidden items-center gap-2 text-xs text-[#6C594E] lg:flex">
              <ShieldCheck className="h-4 w-4 text-[#25694A]" />
              <span>
                Session : <strong className="text-[#241813]">{currentUser.fullName}</strong> (
                {ROLE_LABELS[currentUser.role]})
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("sync")}
              className="hidden items-center gap-1.5 rounded-lg border border-[#E8DFD3] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#25694A] hover:bg-[#EAF5EF] sm:inline-flex"
            >
              <Cloud className="h-3.5 w-3.5" />
              Rév. #{state.sync.cloudRevision}
            </button>
            <button
              type="button"
              onClick={() =>
                setState((prev) => ({
                  ...prev,
                  organization: {
                    ...prev.organization,
                    currency: prev.organization.currency === "FCFA" ? "EUR" : "FCFA",
                  },
                }))
              }
              className="font-mono-code rounded-lg border border-[#E8DFD3] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#241813] hover:bg-[#F2EBE0]"
            >
              {state.organization.currency}
            </button>
            <button
              type="button"
              onClick={() => setLockOpen(true)}
              className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs"
            >
              <Lock className="h-3.5 w-3.5 text-[#C07324]" />
              <span className="hidden sm:inline">Session PIN</span>
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 pb-24 pt-5 lg:px-8 lg:pb-10">
          <PwaInstaller />

          {!canViewActiveTab ? (
            <div className="bakery-card mx-auto my-12 max-w-lg p-8 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FEF2EE] text-[#A64123]">
                <Lock className="h-6 w-6" />
              </div>
              <h2 className="font-display mt-4 text-xl font-semibold text-[#241813]">
                Accès Restreint par Profil RBAC
              </h2>
              <p className="mt-2 text-sm text-[#6C594E]">
                Le profil actif (<strong>{currentUser.fullName}</strong>) ne dispose pas de la permission requise pour <strong>{activeNavObj?.label}</strong>.
              </p>
              <button
                type="button"
                onClick={() => setLockOpen(true)}
                className="btn-primary mt-5 px-5 py-2.5 text-xs"
              >
                Changer de collaborateur (PIN)
              </button>
            </div>
          ) : (
            <>
              {activeTab === "dashboard" && <DashboardView state={state} onNavigate={setActiveTab} />}
              {activeTab === "pos" && (
                <PosView
                  state={state}
                  currentUserName={currentUser.fullName}
                  onCompleteSale={handleCompleteSale}
                />
              )}
              {activeTab === "production" && (
                <ProductionView
                  state={state}
                  onExecuteBatch={handleExecuteBatch}
                  onAddRecipe={handleAddRecipe}
                  onQuickRestockInput={handleQuickRestockInput}
                />
              )}
              {activeTab === "inventory" && (
                <InventoryView
                  state={state}
                  onAdjustProductStock={handleAdjustProductStock}
                  onAddProduct={handleAddProduct}
                  onAdjustInputStock={handleAdjustInputStock}
                  onAddInput={handleAddInput}
                />
              )}
              {activeTab === "orders" && (
                <OrdersCeremoniesView
                  state={state}
                  currentUserName={currentUser.fullName}
                  onAddOrder={handleAddOrder}
                  onUpdateStatus={handleUpdateOrderStatus}
                  onCollectBalance={handleCollectOrderBalance}
                />
              )}
              {activeTab === "distributors" && (
                <DistributorsDeliveriesView
                  state={state}
                  onAddDistributor={handleAddDistributor}
                  onCollectDistributorPayment={handleCollectDistributorPayment}
                  onAddDelivery={handleAddDelivery}
                  onAdvanceDeliveryStatus={handleAdvanceDeliveryStatus}
                  onSignDelivery={handleSignDelivery}
                />
              )}
              {activeTab === "returns" && (
                <ReturnsBulkView
                  state={state}
                  onAddReturnBatch={handleAddReturnBatch}
                  onSellBulkBatch={handleSellBulkBatch}
                />
              )}
              {activeTab === "accounting" && (
                <AccountingView
                  state={state}
                  currentUserName={currentUser.fullName}
                  onAddEntry={handleAddAccountingEntry}
                  onCloseRegister={handleCloseRegister}
                  onAddPayroll={handleAddPayroll}
                  onChangeAccountingCountry={(pays) => {
                    setState((prev) => ({
                      ...prev,
                      organization: { ...prev.organization, accountingCountry: pays },
                    }));
                    notify(`Référentiel comptable changé (${pays})`);
                  }}
                  onChangeAccountingTaxId={(taxId) => {
                    setState((prev) => ({
                      ...prev,
                      organization: { ...prev.organization, accountingTaxId: taxId },
                    }));
                  }}
                  onAddDoubleEntry={(item) => {
                    setState((prev) => ({
                      ...prev,
                      doubleEntryJournal: [item, ...(prev.doubleEntryJournal ?? [])],
                    }));
                    notify(`Écriture ${item.pieceRef} enregistrée en partie double.`);
                  }}
                  onDeleteDoubleEntry={(id) => {
                    setState((prev) => ({
                      ...prev,
                      doubleEntryJournal: (prev.doubleEntryJournal ?? []).filter((e) => e.id !== id),
                    }));
                    notify("Écriture manuelle supprimée.");
                  }}
                  onAddCustomAccount={(acc) => {
                    setState((prev) => ({
                      ...prev,
                      customAccounts: [...(prev.customAccounts ?? []), acc],
                    }));
                    notify(`Compte ${acc.numero} — ${acc.libelle} ajouté au plan comptable.`);
                  }}
                />
              )}
              {activeTab === "sync" && (
                <SyncTransferView
                  state={state}
                  onUpdateSyncConfig={handleUpdateSyncConfig}
                  onApplyMergedState={handleApplyMergedState}
                />
              )}
              {activeTab === "team" && (
                <TeamSecurityView
                  state={state}
                  onAddCollaborator={handleAddCollaborator}
                  onToggleCollaboratorActive={handleToggleCollaboratorActive}
                  onUpdateCollaboratorPermissions={handleUpdateCollaboratorPermissions}
                  onOpenLockScreen={() => setLockOpen(true)}
                />
              )}
              {activeTab === "license" && (
                <LicenseUpdateView
                  state={state}
                  onRevokeDevice={handleRevokeDevice}
                  onActivateLicense={handleActivateLicense}
                  onAddPurchaseOrder={handleAddPurchaseOrder}
                  onApplyUpdateRecord={handleApplyUpdateRecord}
                  onAudit={appendAudit}
                />
              )}
              {activeTab === "settings" && (
                <SettingsBackupView
                  state={state}
                  onUpdateOrganization={handleUpdateOrganization}
                  onRestoreState={handleRestoreState}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Tiroir Mobile */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 flex w-72 max-w-[85vw] flex-col justify-between bg-[#221611] p-4 text-white">
            <div>
              <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2.5">
                  <img
                    src="/icons/icon-192.jpg"
                    alt="D-lices"
                    className="h-9 w-9 rounded-lg object-cover"
                  />
                  <span className="font-display text-lg font-semibold">D-lices</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg p-1.5 text-[#D8C7B8] hover:bg-white/10"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                        isActive ? "bg-[#C07324] text-white" : "text-[#D8C7B8] hover:bg-white/10"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </button>
                  );
                })}
              </nav>
            </div>
            <p className="text-[11px] text-[#8F7C70]">
              Autonome · Cloud Entreprise + QR &amp; Bluetooth · v{state.organization.appVersion}
            </p>
          </div>
        </div>
      )}

      {/* Barre de Navigation Inférieure Tactile Mobile */}
      <nav
        className="safe-pb fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-[#E8DFD3] bg-white/95 px-1 pt-1.5 backdrop-blur-md lg:hidden"
        aria-label="Navigation rapide mobile"
      >
        {(["dashboard", "pos", "production", "sync", "license"] as NavTab[]).map((tabId) => {
          const item = NAV_ITEMS.find((n) => n.id === tabId)!;
          const Icon = item.icon;
          const active = activeTab === tabId;
          return (
            <button
              key={tabId}
              type="button"
              onClick={() => setActiveTab(tabId)}
              className={`flex flex-col items-center gap-0.5 rounded-lg py-1 text-[10px] font-semibold ${
                active ? "text-[#C07324]" : "text-[#6C594E]"
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      <LockScreenModal
        open={lockOpen}
        collaborators={state.collaborators}
        currentUserId={state.currentUserId}
        onClose={() => setLockOpen(false)}
        onSwitchUser={(userId) => {
          setState((prev) => ({ ...prev, currentUserId: userId }));
          const u = state.collaborators.find((c) => c.id === userId);
          if (u) notify(`Session ouverte : ${u.fullName} (${ROLE_LABELS[u.role]})`);
        }}
        onAudit={appendAudit}
      />

      {toast && (
        <div className="fixed bottom-20 right-4 z-50 rounded-xl bg-[#221611] px-4 py-3 text-xs font-semibold text-[#F2C382] shadow-xl lg:bottom-6">
          {toast}
        </div>
      )}
    </div>
  );
}

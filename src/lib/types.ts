export type CurrencyCode = "FCFA" | "EUR";

export type NavTab =
  | "dashboard"
  | "pos"
  | "production"
  | "inventory"
  | "orders"
  | "distributors"
  | "returns"
  | "accounting"
  | "sync"
  | "team"
  | "license"
  | "settings";

export type UserRole =
  | "owner"
  | "manager"
  | "cashier"
  | "baker"
  | "stock_manager"
  | "distributor_manager"
  | "delivery"
  | "accountant";

export type PermissionKey =
  | "pos.sell"
  | "production.manage"
  | "inventory.manage"
  | "orders.manage"
  | "distributors.manage"
  | "deliveries.manage"
  | "returns.manage"
  | "accounting.view"
  | "accounting.write"
  | "sync.manage"
  | "team.manage"
  | "license.manage"
  | "updates.apply";

export type PaymentMethod =
  | "cash"
  | "orange_money"
  | "mtn_momo"
  | "wave"
  | "moov_money"
  | "virement"
  | "mixte";

export type LicenseTierCode = "starter" | "pro" | "enterprise" | "network";

export interface LicenseTier {
  code: LicenseTierCode;
  label: string;
  shortLabel: string;
  maxDevices: number;
  priceFcfa: number;
  priceEur: number;
  isLifetime: true;
  badge?: string;
  features: string[];
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: "boulangerie" | "patisserie" | "viennoiserie" | "pack_offre" | "service";
  unit: string;
  retailPrice: number;
  distributorPrice: number;
  costPrice: number;
  stockQty: number;
  minStockAlert: number;
  isPromo?: boolean;
  promoLabel?: string;
}

export interface RawInput {
  id: string;
  name: string;
  category: "farine" | "matiere_grasse" | "sucre_levure" | "oeufs_lait" | "emballage" | "autre";
  unit: string;
  stockQty: number;
  minThreshold: number;
  unitCost: number;
  supplierName: string;
  lastRestockDate: string;
}

export interface OrderItem {
  productId: string;
  name: string;
  qty: number;
  unitPrice: number;
}

export interface CustomerOrder {
  id: string;
  orderNumber: string;
  orderType: "standard" | "ceremony";
  ceremonyType?: "mariage" | "bapteme" | "anniversaire" | "entreprise" | "autre";
  customerName: string;
  customerPhone: string;
  eventDate: string;
  guestCount?: number;
  customNotes?: string;
  items: OrderItem[];
  totalAmount: number;
  depositPaid: number;
  status: "pending" | "in_oven" | "ready" | "delivered" | "cancelled";
  paymentMethod: PaymentMethod;
  createdAt: string;
}

export interface Distributor {
  id: string;
  name: string;
  pointType: "kiosque" | "boutique" | "superette" | "hotel_restaurant";
  managerName: string;
  phone: string;
  zone: string;
  dailyQuota: number;
  deliveredToday: number;
  returnedToday: number;
  creditLimit: number;
  balanceDue: number;
  commissionRate: number;
  isActive: boolean;
}

export interface DeliveryRun {
  id: string;
  deliveryCode: string;
  destinationLabel: string;
  distributorId?: string;
  driverName: string;
  driverPhone: string;
  itemsSummary: string;
  totalValue: number;
  amountCollected: number;
  status: "preparing" | "on_route" | "delivered" | "returned";
  dispatchedAt: string;
  signatureDataUrl?: string;
  signedBy?: string;
  signedAt?: string;
}

export interface BulkReturnBatch {
  id: string;
  sourceType: "kiosque" | "boutique" | "caisse" | "livraison";
  sourceName: string;
  returnedUnits: number;
  originalValue: number;
  bulkCategory: "pain_sec_sac" | "chapelure_vrac" | "alimentation_betail" | "patisserie_veille";
  sackCount: number;
  weightKg: number;
  pricePerSack: number;
  resaleRevenue: number;
  buyerName?: string;
  paymentMethod?: PaymentMethod;
  status: "in_stock" | "sold";
  recordedAt: string;
}

export interface AccountingEntry {
  id: string;
  entryType: "income" | "expense";
  category: string;
  label: string;
  amount: number;
  paymentMethod: PaymentMethod;
  referenceCode?: string;
  recordedBy: string;
  entryDate: string;
}

export interface CollaboratorUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  permissions: PermissionKey[];
  accessKeyMasked: string;
  demoPin: string;
  failedAttempts: number;
  isActive: boolean;
  lastLoginAt: string;
}

export interface RegisteredDevice {
  id: string;
  deviceName: string;
  deviceType: "mobile" | "tablet" | "desktop" | "pos_terminal";
  fingerprintShort: string;
  lastIp: string;
  lastHeartbeatAt: string;
  isCurrentDevice?: boolean;
  isRevoked: boolean;
}

export interface LicenseState {
  keyMasked: string;
  tierCode: LicenseTierCode;
  maxDevices: number;
  isLifetime: true;
  purchaseChannel: "maketou" | "direct_cash" | "direct_transfer";
  paymentReference: string;
  signatureVerified: boolean;
  status: "active" | "suspended" | "revoked";
  issuedAt: string;
  devices: RegisteredDevice[];
}

export interface PurchaseOrder {
  id: string;
  referenceCode: string;
  tierCode: LicenseTierCode;
  paymentChannel: "maketou" | "direct_cash" | "direct_transfer";
  buyerName: string;
  buyerPhone: string;
  amountFcfa: number;
  status: "pending" | "verified" | "issued";
  maketouUrl?: string;
  issuedKey?: string;
  createdAt: string;
}

export interface UpdateRecord {
  id: string;
  fromVersion: string;
  toVersion: string;
  updateCode: string;
  title: string;
  deltaSizeKb: number;
  dataChecksumBefore: string;
  dataChecksumAfter: string;
  dataPreserved: boolean;
  appliedAt: string;
  changelog: string[];
}

export interface AuditLogEntry {
  id: string;
  eventType: string;
  severity: "info" | "warning" | "critical";
  actorLabel: string;
  deviceFingerprint: string;
  details: string;
  createdAt: string;
}

export type SyncChannel = "enterprise_cloud" | "qr_code" | "bluetooth" | "local_file";

export interface SyncLogEntry {
  id: string;
  channel: SyncChannel;
  direction: "push" | "pull" | "merge";
  peerLabel: string;
  recordsCount: number;
  payloadSizeKb: number;
  checksum: string;
  status: "success" | "error";
  syncedAt: string;
}

export interface EnterpriseSyncState {
  cloudMode: "builtin_vault" | "custom_enterprise_cloud";
  customCloudUrl: string;
  cloudNamespace: string;
  cloudApiToken: string;
  autoSyncMinutes: number;
  encryptionAes256: boolean;
  cloudRevision: number;
  lastCloudSyncAt: string;
  lastLocalSyncAt: string;
  syncLogs: SyncLogEntry[];
}

export interface RecipeIngredient {
  inputId: string;
  qtyPerBatch: number;
}

export interface Recipe {
  id: string;
  productId: string;
  name: string;
  batchYieldQty: number;
  flourSacksPerBatch: number;
  bakingMinutes: number;
  ovenTempC: number;
  ingredients: RecipeIngredient[];
  notes?: string;
}

export interface ProductionBatch {
  id: string;
  batchCode: string;
  recipeId: string;
  productId: string;
  productName: string;
  multiplier: number;
  expectedQty: number;
  actualProducedQty: number;
  defectQty: number;
  flourSacksUsed: number;
  yieldPer50kgSack: number | null;
  totalInputCost: number;
  realUnitCost: number;
  bakerName: string;
  bakedAt: string;
}

export interface CashRegisterClosure {
  id: string;
  closureCode: string;
  closedAt: string;
  closedBy: string;
  expectedCash: number;
  countedCash: number;
  cashVariance: number;
  expectedMobileMoney: number;
  verifiedMobileMoney: number;
  mobileVariance: number;
  totalIncome: number;
  totalExpenses: number;
  netTreasury: number;
  notes?: string;
}

export interface PayrollRecord {
  id: string;
  collaboratorId: string;
  collaboratorName: string;
  roleLabel: string;
  recordType: "advance" | "salary" | "bonus";
  amount: number;
  paymentMethod: PaymentMethod;
  paidAt: string;
  note?: string;
  recordedBy: string;
}

export interface DoubleEntryLine {
  compteNumero: string;
  compteLibelle: string;
  debit: number;
  credit: number;
}

export interface DoubleEntryJournalItem {
  id: string;
  date: string;
  journalCode: "VT" | "AC" | "BQ" | "CA" | "PA" | "OD";
  pieceRef: string;
  libelle: string;
  source: "auto" | "manual";
  lignes: DoubleEntryLine[];
}

export interface CustomAccountItem {
  numero: string;
  libelle: string;
  classe: number;
  codeSyscohada?: string;
}

export interface BakeryAppState {
  organization: {
    name: string;
    slogan: string;
    phone: string;
    address: string;
    logoDataUrl?: string;
    currency: CurrencyCode;
    appVersion: string;
    featureFlags: Record<string, boolean>;
    accountingCountry?: "SN" | "CEMAC" | "MA" | "MR" | "NG" | "GH" | "GM";
    accountingTaxId?: string;
  };
  products: Product[];
  inputs: RawInput[];
  recipes: Recipe[];
  productionBatches: ProductionBatch[];
  orders: CustomerOrder[];
  distributors: Distributor[];
  deliveries: DeliveryRun[];
  returns: BulkReturnBatch[];
  accounting: AccountingEntry[];
  closures: CashRegisterClosure[];
  payrollRecords: PayrollRecord[];
  doubleEntryJournal?: DoubleEntryJournalItem[];
  customAccounts?: CustomAccountItem[];
  collaborators: CollaboratorUser[];
  currentUserId: string;
  license: LicenseState;
  purchaseOrders: PurchaseOrder[];
  updateHistory: UpdateRecord[];
  auditLogs: AuditLogEntry[];
  sync: EnterpriseSyncState;
}

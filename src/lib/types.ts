import type { MainMastersData } from "./main-masters";

export type Role = "owner" | "manager" | "cashier" | "karigar" | "viewer";
export type Edition = "retail" | "wholesale" | "manufacturing" | "girvi";
export type Metal = "gold" | "silver" | "platinum" | "diamond" | "other";

export type Branch = {
  id: string;
  name: string;
  city: string;
  phone: string;
};

export type User = {
  id: string;
  name: string;
  email: string;
  role: Role;
  branchId: string;
  departmentId?: string;
  active: boolean;
  permissions: string[];
  password?: string;
};

export type CustomerPricing = {
  wastagePercent?: number;
  labourFixed?: number;
  makingChargePerGram?: number;
};

export type Customer = {
  id: string;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  birthday?: string;
  loyaltyPoints: number;
  notes: string;
  branchId: string;
  kycIdType?: string;
  kycIdNumber?: string;
  pricing: CustomerPricing;
  createdAt: string;
};

export type TagEvent = {
  id: string;
  at: string;
  userId: string;
  userName: string;
  action: string;
  detail: string;
};

export type InventoryItem = {
  id: string;
  name: string;
  category: string;
  metal: Metal;
  purity: string;
  grossWeight: number;
  netWeight: number;
  stoneWeight: number;
  fineWeight: number;
  makingChargePerGram: number;
  polishCharge: number;
  wastagePercent: number;
  labourFixed: number;
  ratePerGram: number;
  qty: number;
  barcode: string;
  rfid?: string;
  huid?: string;
  polyNo?: string;
  boxNo?: string;
  polyWeight?: number;
  boxWeight?: number;
  supplierId?: string;
  branchId: string;
  imageNote?: string;
  status: "in_stock" | "sold" | "reserved" | "repair" | "dead" | "loose" | "split";
  createdAt: string;
  tagHistory: TagEvent[];
};

export type InvoiceLine = {
  itemId: string;
  name: string;
  qty: number;
  netWeight: number;
  fineWeight: number;
  ratePerGram: number;
  labour: number;
  polish: number;
  wastageAmount: number;
  discount: number;
  taxable: number;
  cgst: number;
  sgst: number;
  total: number;
  hsn: string;
};

export type Invoice = {
  id: string;
  number: string;
  customerId: string;
  branchId: string;
  lines: InvoiceLine[];
  subtotal: number;
  cgst: number;
  sgst: number;
  insurance: number;
  discountTotal: number;
  loyaltyRedeemed: number;
  roundOff: number;
  grandTotal: number;
  paymentMode: "cash" | "upi" | "card" | "mixed" | "credit";
  paidAmount: number;
  otpApproved: boolean;
  createdAt: string;
  createdBy: string;
  shareText: string;
};

export type SchemePlan = {
  id: string;
  name: string;
  months: number;
  monthlyAmount: number;
  bonusPercent: number;
  active: boolean;
};

export type SchemeEnrollment = {
  id: string;
  planId: string;
  customerId: string;
  startDate: string;
  paidInstallments: number;
  status: "active" | "completed" | "defaulted";
  nextDueDate: string;
  payments: { date: string; amount: number }[];
};

export type Karigar = {
  id: string;
  name: string;
  phone: string;
  specialty: string;
  biometricId?: string;
  wageBalance: number;
  goldBalanceGrams: number;
  active: boolean;
};

export type JobStage = "casting" | "setting" | "polishing" | "qa" | "ready" | "delivered";

export type KarigarJob = {
  id: string;
  karigarId: string;
  customerId?: string;
  departmentId?: string;
  title: string;
  stage: JobStage;
  metalIssuedGrams: number;
  metalReturnedGrams: number;
  lossGrams: number;
  wage: number;
  notes: string;
  createdAt: string;
  updatedAt: string;
};

export type OrderRepair = {
  id: string;
  type: "order" | "repair";
  customerId: string;
  description: string;
  status: "received" | "in_progress" | "ready" | "delivered" | "cancelled";
  promisedDate: string;
  advance: number;
  estimatedTotal: number;
  karigarJobId?: string;
  alertSent: boolean;
  createdAt: string;
};

export type GirviItem = {
  id: string;
  description: string;
  metal: Metal;
  purity: string;
  grossWeight: number;
  netWeight: number;
  estimatedValue: number;
  photoNote?: string;
};

export type GirviLoan = {
  id: string;
  customerId: string;
  branchId: string;
  items: GirviItem[];
  principal: number;
  interestRateMonthly: number;
  startDate: string;
  maturityDate: string;
  calendarMode: "english" | "hindi" | "both";
  status: "active" | "redeemed" | "auctioned" | "transferred";
  kycIdType?: string;
  kycIdNumber?: string;
  receiptNo: string;
  transferredToBranchId?: string;
  interestPaid: number;
  notes?: string;
};

export type GirviVoucher = {
  id: string;
  loanId: string;
  type: "receipt" | "return" | "transfer" | "transfer_return" | "interest";
  amount: number;
  at: string;
  note: string;
  userName: string;
};

export type CatalogEntry = {
  id: string;
  itemId: string;
  title: string;
  priceLabel: string;
  tags: string[];
  published: boolean;
};

export type StockTransfer = {
  id: string;
  itemId: string;
  fromBranchId: string;
  toBranchId: string;
  qty: number;
  createdAt: string;
  note: string;
};

export type DigitalGoldTxn = {
  id: string;
  customerId: string;
  type: "buy" | "sell" | "redeem";
  grams: number;
  ratePerGram: number;
  amount: number;
  createdAt: string;
};

export type Alert = {
  id: string;
  type: "low_stock" | "birthday" | "scheme_due" | "data_edit" | "maturity" | "otp" | "info" | "owner";
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
};

export type MetalRates = {
  gold24k: number;
  gold22k: number;
  gold18k: number;
  silver: number;
  updatedAt: string;
};

export type ShopSettings = {
  name: string;
  gstin: string;
  address: string;
  phone: string;
  hsnDefault: string;
  gstPercent: number;
  loyaltyEarnPer100: number;
  loyaltyRedeemValue: number;
  insuranceDefaultPercent: number;
  edition: Edition;
  currentUserId: string;
  enforceRights?: boolean;
  rightsReady?: boolean;
  interestRateAmount?: number;
  interestRateGold?: number;
  interestRateSilver?: number;
  freezeDate?: string;
  closedDays?: string[];
  closedYears?: string[];
  smsSender?: string;
  smsEnabled?: boolean;
  whatsappEnabled?: boolean;
  hindiCalendar?: boolean;
  billDay?: string;
  featureSwitches?: Record<string, boolean>;
  mfgReportColumns?: string[];
  mfgDefaultTunch?: number;
  mfgUseEffectiveTunch?: boolean;
  labelPrint?: LabelPrintSetting;
  girviDefaultRate?: number;
  girviDefaultMonths?: number;
  girviCalendar?: "english" | "hindi" | "both";
  mcxGoldRate?: number;
  mcxSilverRate?: number;
  fyFrom?: string;
  fyTo?: string;
  tagPrefix?: string;
  tagNextNo?: number;
  lastBankEnquiry?: number;
  orgSetupComplete?: boolean;
  orgBlank?: boolean;
  orgSetupStep?: "company" | "branch" | "departments" | "members" | "done";
  pan?: string;
  companyEmail?: string;
  stateName?: string;
};

export type AuditEntry = {
  id: string;
  at: string;
  userId: string;
  userName: string;
  action: string;
  entity: string;
  entityId: string;
  detail: string;
};

export type OtpChallenge = {
  id: string;
  purpose: string;
  code: string;
  expiresAt: string;
  consumed: boolean;
  meta: Record<string, unknown>;
};

export type Supplier = {
  id: string;
  name: string;
  phone: string;
  gstin?: string;
  city: string;
  notes: string;
};

export type PurchaseInbox = {
  id: string;
  supplierId: string;
  rawText: string;
  amount: number;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
  itemName?: string;
  weight?: number;
};

export type Quotation = {
  id: string;
  number: string;
  customerId: string;
  lines: { name: string; purity: string; weight: number; rate: number; labour: number; total: number }[];
  total: number;
  createdAt: string;
  shareText: string;
  status: "draft" | "sent" | "won" | "lost";
  validUntil?: string;
  wastagePercent?: number;
  making?: number;
};

export type WholesaleEntry = {
  id: string;
  type: "sale" | "sale_return" | "purchase" | "metal_receipt" | "cash_receipt" | "bhav_fix" | "transfer" | "old_gold";
  partyId: string;
  branchId: string;
  metal: Metal;
  weight: number;
  tunch?: number;
  fine: number;
  rate: number;
  wastagePercent: number;
  labour: number;
  amount: number;
  polyNo?: string;
  boxNo?: string;
  note: string;
  createdAt: string;
  profit?: number;
};

export type Department = {
  id: string;
  name: string;
  sequence: number;
  kind?: "central" | "process" | "vault";
  code?: string;
  active?: boolean;
  note?: string;
  headName?: string;
};

/** Item tally filled when casting is received (rings, necklace, …) */
export type ReceiveItemLine = {
  id: string;
  itemName: string;
  pcs: number;
  brokenPcs: number;
  weightG: number;
  size: string;
  note: string;
};

/** Cast ghat received into Central, waiting to be split into bags */
export type GhatLot = {
  id: string;
  number: string;
  castingId: string;
  castingNo: string;
  treeName: string;
  partyName: string;
  metalCode: string;
  colour: string;
  receiveGhatG: number;
  remainingG: number;
  distributedG: number;
  centralLossG: number;
  status: "central" | "partial" | "split" | "closed";
  departmentId: string;
  receivedAt: string;
  note: string;
  ghatCount?: number;
  receiveBy?: string;
  itemSummary?: string;
};

/** One bag made from ghat pieces (e.g. 6g / 2 rings) */
export type GhatBag = {
  id: string;
  bagNo: string;
  lotId: string;
  castingId: string;
  treeName: string;
  partyName: string;
  metalCode: string;
  colour: string;
  itemName: string;
  pcs: number;
  startWt: number;
  currentWt: number;
  lossWt: number;
  departmentId: string;
  status: "active" | "done" | "cancelled";
  employeeName: string;
  note: string;
  createdAt: string;
  updatedAt: string;
  size?: string;
  styleNo?: string;
  grossWt?: number;
  netWt?: number;
  stoneWt?: number;
  stonePcs?: number;
  tareWt?: number;
  label?: string;
};

export type GhatMove = {
  id: string;
  bagId: string;
  bagNo: string;
  lotId: string;
  fromDeptId: string;
  toDeptId: string;
  inWt: number;
  outWt: number;
  lossWt: number;
  employeeName: string;
  note: string;
  at: string;
};

export type Design = {
  id: string;
  code: string;
  name: string;
  metal: Metal;
  targetWeight: number;
  bom: { material: string; qty: number; unit: string }[];
  imageNote?: string;
};

export type MfgOrder = {
  id: string;
  designId: string;
  customerId?: string;
  karigarId?: string;
  departmentId: string;
  qty: number;
  status: "open" | "in_process" | "done" | "cancelled";
  inputWeight: number;
  outputWeight: number;
  lossWeight: number;
  createdAt: string;
};

export type WaxLog = {
  id: string;
  mfgOrderId: string;
  createdGrams: number;
  consumedGrams: number;
  wastageGrams: number;
  at: string;
  note: string;
};

export type WeightTrial = {
  id: string;
  mfgOrderId: string;
  stage: string;
  inputGrams: number;
  outputGrams: number;
  lossGrams: number;
  at: string;
};

/** Stone / diamond block on a PO line or bag */
export type StoneBlock = {
  pcs: number;
  wt: number;
  amount: number;
};

/** Metal weight block (SJE-style gross / net / pure / loss) */
export type MetalBlock = {
  tagWt: number;
  grossWt: number;
  netWt: number;
  netWtB: number;
  netWtNb: number;
  pureWt: number;
  pureWtB: number;
  lossWt: number;
  pureLoss: number;
};

export type PoLine = {
  id: string;
  styleNo: string;
  category: string;
  size?: string;
  qty: number;
  metal: string;
  color: string;
  priority: string;
  stockType: string;
  stampInstruction: string;
  diamond: StoneBlock;
  clientDiamond: StoneBlock;
  metalWeights: MetalBlock;
  bagId?: string;
  notes?: string;
};

export type PurchaseOrder = {
  id: string;
  orderNo: string;
  clientName: string;
  customerId?: string;
  manufacturerId?: string;
  orderDate: string;
  remarks: string;
  status: "pending" | "in_process" | "completed" | "cancelled";
  branchId: string;
  lines: PoLine[];
  documents: { id: string; name: string; note: string; dataUrl?: string }[];
  createdAt: string;
};

export type BagStatus = "active" | "repair" | "unacked" | "done" | "cancelled";

/** Avyanna / CaratFlow–style stage gate on the floor */
export type PipelineStage =
  | "cad_wax"
  | "tree_casting"
  | "filing"
  | "diamond_setting"
  | "polish_rhodium"
  | "qc_hallmark"
  | "vault_inward";

export type Bag = {
  id: string;
  bagNo: string;
  poId?: string;
  poLineId?: string;
  orderNo: string;
  styleNo: string;
  clientName: string;
  category: string;
  bagTypeId?: string;
  departmentId: string;
  employeeId?: string;
  employeeName: string;
  stampInstruction: string;
  bQty: number;
  goldQty: string;
  grossWt: number;
  netWtB: number;
  pureWt: number;
  diaPcs: number;
  diaWt: number;
  csPcs: number;
  csWt: number;
  status: BagStatus;
  repairing: boolean;
  unacknowledged: boolean;
  watchList: boolean;
  expDelDate?: string;
  prdDelDate?: string;
  notes: string;
  imageNote?: string;
  lastProcessDays: number;
  pipelineStage: PipelineStage;
  metalCost?: number;
  labourCost?: number;
  stoneCost?: number;
  estimatedCost?: number;
  /** Tree / master bag */
  parentBagId?: string;
  isMaster?: boolean;
  manufacturerId?: string;
  rejectionReasonId?: string;
  shapes?: { shape: string; pcs: number; wt: number }[];
  imageDataUrl?: string;
  createdAt: string;
  /** Set when the design BOM has been issued, so it is not issued twice. */
  bomIssuedAt?: string;
};

export type StyleMaster = {
  id: string;
  styleNo: string;
  name: string;
  category: string;
  subCategory?: string;
  /** Main master collection ids, at most one per collection group that does not allow duplicates */
  collectionIds?: string[];
  brand?: string;
  gender?: string;
  makeType?: string;
  metal: string;
  color: string;
  defaultGrossWt: number;
  defaultNetWt: number;
  defaultPureWt: number;
  defaultDiaPcs: number;
  defaultDiaWt: number;
  sizes: { size: string; metalWt: number; stoneWt: number }[];
  imageNote?: string;
  imageDataUrl?: string;
  active: boolean;
};

export type Manufacturer = {
  id: string;
  code: string;
  name: string;
  self: boolean;
  active: boolean;
};

export type DustCollectorType = {
  id: string;
  code: string;
  name: string;
  active: boolean;
};

export type RejectionAllocation = {
  id: string;
  rejectionReasonId: string;
  manufacturerId: string;
  departmentId: string;
};

export type BagTypeDeptMap = {
  id: string;
  bagTypeId: string;
  manufacturerId: string;
  departmentId: string;
};

export type WorkerAttendance = {
  id: string;
  employeeId: string;
  employeeName: string;
  departmentId: string;
  date: string;
  inAt?: string;
  outAt?: string;
  present: boolean;
  note: string;
};

export type MaterialRequisition = {
  id: string;
  number: string;
  departmentId: string;
  bagId?: string;
  bagNo?: string;
  lotId?: string;
  materialName: string;
  qty: number;
  weight: number;
  status: "pending" | "issued" | "cancelled";
  requestedAt: string;
  note: string;
};

export type RecoveryTxn = {
  id: string;
  departmentId: string;
  dustCollectorTypeId?: string;
  grams: number;
  pureGrams: number;
  at: string;
  note: string;
  userId: string;
  /** Dust lot the grams were taken from, and the metal lot the pure metal went into. */
  dustLotId?: string;
  toLotId?: string;
};

export type StockReconciliation = {
  id: string;
  lotId: string;
  bookWeight: number;
  physicalWeight: number;
  variance: number;
  at: string;
  note: string;
  userId: string;
};

export type MetalVoucherType = "issue" | "return" | "receipt" | "payment" | "adjustment";

export type MetalAccountVoucher = {
  id: string;
  number: string;
  type: MetalVoucherType;
  partyName: string;
  partyId?: string;
  metal: string;
  grossWt: number;
  pureWt: number;
  amount: number;
  bagId?: string;
  bagNo?: string;
  employeeId?: string;
  note: string;
  at: string;
  userId: string;
  userName: string;
};

/** Finished jewelry stock piece (Jewelry menu — self inward / sale / memo) */
export type JewelryPieceStatus = "stock" | "sold" | "memo_out" | "broken" | "lost" | "repair";

export type JewelryPiece = {
  id: string;
  tagNo: string;
  styleNo: string;
  category: string;
  metal: string;
  color: string;
  grossWt: number;
  netWt: number;
  pureWt: number;
  diaPcs: number;
  diaWt: number;
  amount: number;
  partyName: string;
  branchId: string;
  bagId?: string;
  bagNo?: string;
  status: JewelryPieceStatus;
  acknowledged: boolean;
  imageNote?: string;
  imageDataUrl?: string;
  createdAt: string;
};

export type JewelryTxnKind =
  | "opening"
  | "inward"
  | "sale"
  | "sale_return"
  | "memo_in"
  | "memo_out"
  | "merge"
  | "split"
  | "broken"
  | "lost"
  | "repair"
  | "ack"
  | "unack";

export type JewelryTxn = {
  id: string;
  kind: JewelryTxnKind;
  pieceId?: string;
  tagNo?: string;
  partyName: string;
  metal: string;
  grossWt: number;
  amount: number;
  note: string;
  at: string;
  userId: string;
  userName: string;
};

/** Party metal/cash balance for Receivable–Payable dashboard */
export type PartyBalance = {
  id: string;
  name: string;
  category: "SUNDRY DEBTORS" | "SUNDRY CREDITORS" | "JOBWORKER" | "RETAIL";
  subCategory?: string;
  mobile?: string;
  amountDue: number;
  metalDue: number;
};

/** One leftover stem / scrap lot (may be different karat than target) */
export type WaxLeftoverLot = {
  id: string;
  weightG: number;
  metalCode: string;
  customPurity: number;
  customTouch: number;
  note: string;
};

/** Saved casting / wax-tree slip (matches shop casting details form) */
export type WaxTreeCalc = {
  id: string;
  number: string;
  /** Tree no shown on slip */
  name: string;
  date: string;
  item: string;
  quantity: number;
  colour: string;
  partyName: string;
  bagQty: number;
  waxWeightG: number;
  metalCode: string;
  factorOverride: number;
  /** @deprecated use leftovers[] */
  leftoverStemG?: number;
  lossPct: number;
  leftoverMode: "balance" | "weight";
  leftovers: WaxLeftoverLot[];
  /** Issue overrides (blank/0 = use calculated) */
  issueScrapG: number;
  issuePureG: number;
  issueAlloyG: number;
  issueDmWtG: number;
  /** Receive after casting */
  receiveGhatG: number;
  receiveScrapG: number;
  receiveDustG: number;
  dmMissing: number;
  receiveGhatCount?: number;
  receiveBrokenPcs?: number;
  receiveRejectedG?: number;
  receiveRunnerG?: number;
  receiveBy?: string;
  receiveAt?: string;
  receiveNote?: string;
  receiveMismatchNote?: string;
  receiveItems?: ReceiveItemLine[];
  result: {
    metalWithLossG: number;
    metalToAddG: number;
    fineNeededG: number;
    alloyNeededG: number;
    leftoverUsedG: number;
    leftoverUsedFineG: number;
    leftoverSurplusG: number;
    expectedTouch: number;
    factor: number;
    issueTotalG: number;
    receiveTotalG: number;
    castingLossG: number;
  };
  note: string;
  createdAt: string;
  updatedAt: string;
};

export type BagMovement = {
  id: string;
  bagId: string;
  bagNo: string;
  fromDeptId: string;
  toDeptId: string;
  inWt: number;
  outWt: number;
  lossWt: number;
  note: string;
  at: string;
  userId: string;
  userName: string;
};

export type MaterialLotType = "metal" | "diamond" | "finding" | "dust" | "other";

export type MaterialLot = {
  id: string;
  code: string;
  name: string;
  type: MaterialLotType;
  qty: number;
  weight: number;
  unit: string;
  departmentId?: string;
  location: string;
  certBatchNo?: string;
  purity?: string;
  slab?: string;
  updatedAt: string;
  /** Main master links. Ids, not codes, so renaming a master never breaks a lot. */
  rawMaterialId?: string;
  qualityId?: string;
  shapeId?: string;
  colorId?: string;
  sizeId?: string;
  /** Rate per gram or per carat, following the lot unit */
  rate?: number;
  description?: string;
  /** Site master row the lot is kept at. */
  siteId?: string;
  /** Set once the lot's stock has been merged into another lot; the lot is closed after that. */
  mergedInto?: string;
};

export type MaterialTxn = {
  id: string;
  lotId: string;
  kind: "in" | "out" | "transfer" | "adjust";
  qty: number;
  weight: number;
  fromDeptId?: string;
  toDeptId?: string;
  fromSiteId?: string;
  toSiteId?: string;
  note: string;
  at: string;
  userId: string;
};

export type DustLog = {
  id: string;
  departmentId: string;
  grams: number;
  note: string;
  at: string;
  userId: string;
  lotId?: string;
};

export type ProcessMaster = {
  id: string;
  name: string;
  code: string;
  defaultDeptId?: string;
  sequence: number;
  active: boolean;
};

export type RoutingStep = {
  id: string;
  processId: string;
  departmentId: string;
  sequence: number;
  name: string;
};

export type ProductionRouting = {
  id: string;
  name: string;
  bagTypeId?: string;
  steps: RoutingStep[];
};

export type BagType = {
  id: string;
  name: string;
  code: string;
  defaultDeptId?: string;
  active: boolean;
};

export type RejectionReason = {
  id: string;
  name: string;
  code: string;
  active: boolean;
};

export type MfgEmployee = {
  id: string;
  name: string;
  code: string;
  departmentId?: string;
  role: string;
  active: boolean;
  phone?: string;
};

export type QcResult = "pending" | "pass" | "fail" | "rework";

export type QcCheckpoint = {
  id: string;
  bagId: string;
  bagNo: string;
  stage: PipelineStage;
  result: QcResult;
  checklist: { item: string; ok: boolean }[];
  notes: string;
  at: string;
  userId: string;
  userName: string;
};

export type KarigarMetalLedger = {
  id: string;
  employeeId: string;
  employeeName: string;
  bagId?: string;
  bagNo?: string;
  kind: "issue" | "return" | "loss" | "recovery";
  metal: string;
  grams: number;
  pureGrams: number;
  at: string;
  note: string;
};

export type Attendance = {
  id: string;
  userId: string;
  date: string;
  inAt?: string;
  outAt?: string;
  biometricOk: boolean;
};

export type PayrollRun = {
  id: string;
  userId: string;
  month: string;
  daysPresent: number;
  baseSalary: number;
  overtime: number;
  advances: number;
  netPay: number;
};

export type Message = {
  id: string;
  channel: "whatsapp" | "sms" | "email";
  to: string;
  body: string;
  relatedType?: string;
  relatedId?: string;
  status: "queued" | "sent" | "failed";
  createdAt: string;
};

export type Lead = {
  id: string;
  name: string;
  phone: string;
  source: "whatsapp" | "call" | "website" | "walkin" | "social";
  stage: "new" | "contacted" | "qualified" | "won" | "lost";
  notes: string;
  createdAt: string;
};

export type BullionDeal = {
  id: string;
  type: "buy" | "sell";
  metal: "gold" | "silver";
  purity: string;
  weight: number;
  rate: number;
  amount: number;
  party: string;
  createdAt: string;
};

export type RfidScan = {
  id: string;
  rfid: string;
  itemId?: string;
  at: string;
  matched: boolean;
};

export type StampMaster = {
  id: string;
  name: string;
  tunch: number;
  metal: "gold" | "silver";
  active: boolean;
};

export type AlloyRow = {
  id: string;
  tunchFrom: number;
  tunchTo: number;
  alloyName: string;
  percent: number;
  alloyName2: string;
  percent2: number;
  alloyName3?: string;
  percent3?: number;
  alloyName4?: string;
  percent4?: number;
};

export type LabourRate = {
  id: string;
  partyName: string;
  itemName: string;
  stampId: string;
  jobId: string;
  tunch: number;
  labour: number;
  wastage: number;
  upon: "weight" | "pcs" | "fixed";
  brokenRate: number;
  weightFrom?: number;
  weightTo?: number;
  stamp?: string;
};

export type MeltRange = {
  id: string;
  fromTunch: number;
  toTunch: number;
  meltTunch: number;
  note: string;
};

export type JobMaster = {
  id: string;
  name: string;
  code: string;
  departmentId: string;
  allowedLossPct: number;
  finished: boolean;
  trackPieces: boolean;
  active: boolean;
  sequence: number;
};

export type JobItemRule = {
  id: string;
  jobId: string;
  issueItem: string;
  receiveItem: string;
  pcs: number;
};

export type JobTransferRule = {
  id: string;
  fromJobId: string;
  toJobId: string;
  issueItem: string;
  receiveItem: string;
  pcs: number;
  tunch: number;
  meltTunch: number;
};

export type JobCard = {
  id: string;
  jobNo: string;
  jobId: string;
  bagId: string;
  bagNo: string;
  karigarId: string;
  karigarName: string;
  design: string;
  tagNo: string;
  stampId: string;
  tunch: number;
  grossWt: number;
  netWt: number;
  lessWt: number;
  diaWt: number;
  diaPcs: number;
  stnWt: number;
  stnPcs: number;
  issuedWt: number;
  receivedWt: number;
  fineWt: number;
  lossWt: number;
  lossFine: number;
  balanceWt: number;
  balanceFine: number;
  diaBalance: number;
  stnBalance: number;
  pcs: number;
  deliveryDate: string;
  status: "open" | "issued" | "received" | "closed";
  hisabClosed: boolean;
  departmentId: string;
  createdAt: string;
  jobBagNo?: string;
};

export type JobTxn = {
  id: string;
  cardId: string;
  jobNo: string;
  kind: "issue" | "receive" | "dia_issue" | "dia_receive" | "stn_issue" | "stn_receive" | "transfer" | "melt" | "convert";
  grossWt: number;
  netWt: number;
  tunch: number;
  fineWt: number;
  lossWt: number;
  lossFine: number;
  diaWt: number;
  stnWt: number;
  pcs: number;
  dustWt: number;
  meltWt: number;
  meltTunch: number;
  note: string;
  at: string;
  lotId?: string;
  unit?: string;
  stoneMode?: "return" | "set" | "loss";
};

export type ProdLot = {
  id: string;
  lotNo: string;
  tunch: number;
  effectiveTunch: number;
  consumedWt: number;
  rejectWt: number;
  grossWt: number;
  design: string;
  stampId: string;
  status: "open" | "merged" | "closed";
  mergedInto: string;
  createdAt: string;
  /** Material lot the metal was issued from. Older lots were typed in by hand. */
  sourceLotId?: string;
  sourceLotCode?: string;
};

export type WaxFeed = {
  id: string;
  design: string;
  pcs: number;
  waxNo: string;
  waxDate: string;
  waxWt: number;
  stnWt: number;
  diaWt: number;
  jobId: string;
  labour: number;
  casted: boolean;
  note: string;
};

export type KachiEntry = {
  id: string;
  refNo: string;
  weight: number;
  tunch: number;
  fine: number;
  testWeight: number;
  testTunch: number;
  testFine: number;
  carat: number;
  lotId: string;
  partyName: string;
  date: string;
};

export type MetalIssue = {
  id: string;
  bagId: string;
  bagNo: string;
  lotId: string;
  metal: string;
  stamp: string;
  grossWt: number;
  netWt: number;
  tunch: number;
  fineWt: number;
  departmentId: string;
  at: string;
  userName: string;
  rate?: number;
};

export type BagLossBook = {
  id: string;
  bagId: string;
  bagNo: string;
  departmentId: string;
  stage: string;
  lossWt: number;
  lossFine: number;
  inWt: number;
  outWt: number;
  at: string;
};

export type MetalStockPost = {
  id: string;
  source: string;
  sourceId: string;
  metal: string;
  grossWt: number;
  fineWt: number;
  direction: "in" | "out" | "loss";
  at: string;
};

export type AccountPartyCategory = "SUNDRY DEBTORS" | "SUNDRY CREDITORS" | "JOBWORKER" | "RETAIL" | "KARIGAR";

export type AccountParty = {
  id: string;
  name: string;
  category: AccountPartyCategory;
  mobile: string;
  /** Positive: party owes us. Negative: we owe the party. */
  amountDue: number;
  fineGold: number;
  fineSilver: number;
  active: boolean;
  creditLimit?: number;
  creditDays?: number;
  city?: string;
  location?: string;
  accountGroup?: string;
  staff?: boolean;
  staffCategory?: string;
  monthlyTarget?: number;
  closed?: boolean;
  billwiseDue?: number;
};

export type AccountBook = "cash" | "bank" | "journal" | "metal";

export type AccountVoucher = {
  id: string;
  number: string;
  book: AccountBook;
  kind: "receipt" | "payment" | "contra" | "journal" | "metal_issue" | "metal_receive" | "wage" | "movement";
  partyId: string;
  partyName: string;
  contraPartyId: string;
  contraPartyName: string;
  side: "debit" | "credit";
  amount: number;
  fineGold: number;
  fineSilver: number;
  metal: string;
  grossWt: number;
  tunch: number;
  bagId: string;
  bagNo: string;
  jobCardId: string;
  jobNo: string;
  source: string;
  sourceId: string;
  note: string;
  at: string;
  userName: string;
};

export type StockItem = {
  id: string;
  code: string;
  name: string;
  metal: string;
  stamp: string;
  purity: number;
  unit: string;
  active: boolean;
  /** Main master Metal quality this item's stamp points at. */
  qualityId?: string;
  /** Main master Category. */
  categoryId?: string;
  groupName?: string;
  category?: string;
  quality?: string;
  size?: string;
  grade?: string;
  site?: string;
  reorderLevel?: number;
  minStock?: number;
  remark?: string;
  groupCode?: string;
  taggingCode?: string;
};

export type StockTag = {
  id: string;
  tagNo: string;
  itemId: string;
  designId: string;
  designCode: string;
  bagId: string;
  bagNo: string;
  styleNo: string;
  grossWt: number;
  netWt: number;
  tunch: number;
  fineWt: number;
  status: "in_stock" | "issued" | "sold" | "melted";
  partyName: string;
  createdAt: string;
  barcode?: string;
  rfid?: string;
  hallmark?: string;
  site?: string;
  stamp?: string;
  itemName?: string;
  boxNo?: string;
  extraWt?: number;
  costAmount?: number;
  saleAmount?: number;
  supplierName?: string;
  modifiedAt?: string;
  stdWt?: number;
};

export type StockDesign = {
  id: string;
  code: string;
  name: string;
  styleNo: string;
  metal: string;
  stamp: string;
  tunch: number;
  targetWeight: number;
  active: boolean;
};

export type PendingSauda = {
  id: string;
  number: string;
  partyId: string;
  partyName: string;
  metal: string;
  weight: number;
  pendingWt: number;
  tunch: number;
  fineWt: number;
  rate: number;
  amount: number;
  side: "buy" | "sell";
  status: "pending" | "partial" | "settled";
  createdAt: string;
};

export type BullionEntry = {
  id: string;
  number: string;
  side: "purchase" | "sale";
  partyId: string;
  partyName: string;
  metal: string;
  lotId: string;
  grossWt: number;
  lessWt: number;
  netWt: number;
  tunch: number;
  fineWt: number;
  rate: number;
  amount: number;
  saudaId: string;
  at: string;
};

export type TradeMember = {
  id: string;
  code: string;
  name: string;
  phone: string;
  partyId: string;
  partyName: string;
  kind: "customer" | "wholesaler" | "retail";
  city: string;
  active: boolean;
  createdAt: string;
};

export type CustomerOrder = {
  id: string;
  orderNo: string;
  memberId: string;
  memberName: string;
  partyId: string;
  styleNo: string;
  designCode: string;
  qty: number;
  metal: string;
  grossWt: number;
  netWt: number;
  tunch: number;
  fineWt: number;
  dueDate: string;
  advance: number;
  amount: number;
  poId: string;
  poNo: string;
  bagIds: string[];
  status: "open" | "in_production" | "ready" | "delivered" | "cancelled";
  note: string;
  createdAt: string;
  source?: "shop" | "web";
  sundry?: number;
};

export type WholesaleMove = {
  id: string;
  number: string;
  side: "issue" | "receive";
  memberId: string;
  memberName: string;
  partyId: string;
  metal: string;
  grossWt: number;
  lessWt: number;
  netWt: number;
  tunch: number;
  fineWt: number;
  rate: number;
  amount: number;
  lotId: string;
  note: string;
  at: string;
};

export type RetailSale = {
  id: string;
  number: string;
  memberId: string;
  memberName: string;
  partyId: string;
  pieceId: string;
  tagNo: string;
  styleNo: string;
  bagNo: string;
  grossWt: number;
  netWt: number;
  fineWt: number;
  amount: number;
  received: number;
  status: "sold" | "returned";
  at: string;
};

export type GstDoc = {
  id: string;
  number: string;
  kind: "sale" | "purchase";
  partyId: string;
  partyName: string;
  memberId: string;
  memberName: string;
  place: "intra" | "inter";
  hsn: string;
  description: string;
  qty: number;
  grossWt: number;
  netWt: number;
  tunch: number;
  fineWt: number;
  taxable: number;
  gstRate: number;
  cgst: number;
  sgst: number;
  igst: number;
  roundOff: number;
  grandTotal: number;
  paid: number;
  unpaid: number;
  pieceId: string;
  tagNo: string;
  retailSaleId: string;
  lotId: string;
  soldPiece: boolean;
  status: "posted" | "cancelled" | "returned";
  date: string;
  at: string;
  labour?: number;
  polish?: number;
  making?: number;
  wastageAmount?: number;
  wastagePercent?: number;
  discount?: number;
  sundry?: number;
  stamp?: string;
  itemName?: string;
  groupName?: string;
  salesman?: string;
  couponCode?: string;
  couponAmount?: number;
  payMode?: "cash" | "online";
  onlineRef?: string;
  narration?: string;
  delivered?: boolean;
  sundryId?: string;
  commission?: number;
};

export type BillingVoucherKind =
  | "commission"
  | "naam"
  | "naam_sauda"
  | "jama"
  | "jama_sauda"
  | "depreciation"
  | "society"
  | "capital_interest";

export type BillingVoucher = {
  id: string;
  number: string;
  kind: BillingVoucherKind;
  partyId: string;
  partyName: string;
  amount: number;
  saudaId: string;
  saudaNo: string;
  sundryId: string;
  narration: string;
  date: string;
  status: "posted" | "cancelled";
};

export type StampAccount = {
  id: string;
  stamp: string;
  partyId: string;
  partyName: string;
};

export type GirviPledge = {
  id: string;
  number: string;
  memberId: string;
  memberName: string;
  partyId: string;
  description: string;
  metal: "gold" | "silver";
  grossWt: number;
  lessWt: number;
  netWt: number;
  tunch: number;
  fineWt: number;
  estimatedValue: number;
  principal: number;
  principalOpen: number;
  rateMonthly: number;
  startDate: string;
  maturityDate: string;
  months: number;
  interestFrom: string;
  accruedInterest: number;
  interestPaid: number;
  tagId: string;
  tagNo: string;
  status: "pledged" | "redeemed" | "auctioned" | "transferred" | "lost";
  opening?: boolean;
  transferredTo?: string;
  note: string;
  village?: string;
  itemName?: string;
  pcDetail?: string;
  remark?: string;
  openingTransfer?: boolean;
  branchId?: string;
};

export type GirviMovement = {
  id: string;
  pledgeId: string;
  number: string;
  kind: "pledge" | "interest" | "part_payment" | "redeem" | "auction";
  amount: number;
  interestPart: number;
  principalPart: number;
  date: string;
  note: string;
};

export type KittyPlan = {
  id: string;
  name: string;
  months: number;
  monthlyAmount: number;
  bonusMonths: number;
  bonusPercent: number;
  active: boolean;
};

export type KittyAccount = {
  id: string;
  number: string;
  planId: string;
  planName: string;
  memberId: string;
  memberName: string;
  partyId: string;
  startDate: string;
  paidInstallments: number;
  paidAmount: number;
  bonusAmount: number;
  status: "active" | "matured" | "closed" | "defaulted";
  nextDueDate: string;
};

export type KittyInstallment = {
  id: string;
  accountId: string;
  number: string;
  amount: number;
  kind: "installment" | "bonus" | "refund";
  date: string;
  note: string;
};

export type WageRecovery = {
  id: string;
  karigarName: string;
  partyId: string;
  jobCardId: string;
  jobNo: string;
  bagNo: string;
  allowedLossWt: number;
  actualLossWt: number;
  excessWt: number;
  excessFine: number;
  rate: number;
  amount: number;
  recovered: number;
  status: "open" | "partial" | "recovered";
  at: string;
};

export type StoreData = {
  settings: ShopSettings;
  metalRates: MetalRates;
  branches: Branch[];
  users: User[];
  customers: Customer[];
  inventory: InventoryItem[];
  invoices: Invoice[];
  schemePlans: SchemePlan[];
  schemeEnrollments: SchemeEnrollment[];
  karigars: Karigar[];
  karigarJobs: KarigarJob[];
  orders: OrderRepair[];
  girvi: GirviLoan[];
  girviVouchers: GirviVoucher[];
  catalog: CatalogEntry[];
  transfers: StockTransfer[];
  digitalGold: DigitalGoldTxn[];
  alerts: Alert[];
  auditLog: AuditEntry[];
  otpChallenges: OtpChallenge[];
  suppliers: Supplier[];
  purchaseInbox: PurchaseInbox[];
  quotations: Quotation[];
  wholesaleEntries: WholesaleEntry[];
  departments: Department[];
  designs: Design[];
  mfgOrders: MfgOrder[];
  waxLogs: WaxLog[];
  weightTrials: WeightTrial[];
  attendance: Attendance[];
  payroll: PayrollRun[];
  messages: Message[];
  leads: Lead[];
  bullionDeals: BullionDeal[];
  rfidScans: RfidScan[];
  purchaseOrders: PurchaseOrder[];
  bags: Bag[];
  bagMovements: BagMovement[];
  materialLots: MaterialLot[];
  materialTxns: MaterialTxn[];
  dustLogs: DustLog[];
  processes: ProcessMaster[];
  routings: ProductionRouting[];
  bagTypes: BagType[];
  rejectionReasons: RejectionReason[];
  mfgEmployees: MfgEmployee[];
  qcCheckpoints: QcCheckpoint[];
  karigarMetalLedger: KarigarMetalLedger[];
  styleMasters: StyleMaster[];
  manufacturers: Manufacturer[];
  dustCollectorTypes: DustCollectorType[];
  rejectionAllocations: RejectionAllocation[];
  bagTypeDeptMaps: BagTypeDeptMap[];
  workerAttendance: WorkerAttendance[];
  materialRequisitions: MaterialRequisition[];
  recoveryTxns: RecoveryTxn[];
  stockReconciliations: StockReconciliation[];
  metalVouchers: MetalAccountVoucher[];
  jewelryPieces: JewelryPiece[];
  jewelryTxns: JewelryTxn[];
  partyBalances: PartyBalance[];
  waxTrees: WaxTreeCalc[];
  ghatLots: GhatLot[];
  ghatBags: GhatBag[];
  ghatMoves: GhatMove[];
  stamps: StampMaster[];
  alloys: AlloyRow[];
  labourRates: LabourRate[];
  meltRanges: MeltRange[];
  jobMasters: JobMaster[];
  jobItemRules: JobItemRule[];
  jobTransferRules: JobTransferRule[];
  jobCards: JobCard[];
  jobTxns: JobTxn[];
  prodLots: ProdLot[];
  waxFeeds: WaxFeed[];
  kachiEntries: KachiEntry[];
  metalIssues: MetalIssue[];
  bagLossBooks: BagLossBook[];
  metalStockPosts: MetalStockPost[];
  accountParties: AccountParty[];
  accountVouchers: AccountVoucher[];
  wageRecoveries: WageRecovery[];
  stockItems: StockItem[];
  stockTags: StockTag[];
  stockDesigns: StockDesign[];
  pendingSaudas: PendingSauda[];
  bullionEntries: BullionEntry[];
  tradeMembers: TradeMember[];
  customerOrders: CustomerOrder[];
  wholesaleMoves: WholesaleMove[];
  retailSales: RetailSale[];
  gstDocs: GstDoc[];
  billingVouchers: BillingVoucher[];
  stampAccounts: StampAccount[];
  girviPledges: GirviPledge[];
  girviMovements: GirviMovement[];
  kittyPlans: KittyPlan[];
  kittyAccounts: KittyAccount[];
  kittyInstallments: KittyInstallment[];
  accountGroups: AccountGroup[];
  billSundries: BillSundry[];
  itemClasses: ItemClass[];
  openingStocks: OpeningStock[];
  repairJobs: RepairJob[];
  stockTransfers: SiteStockTransfer[];
  physicalCounts: PhysicalCount[];
  girviVillages: GirviVillage[];
  girviItems: GirviItemMaster[];
  memberCards: MemberCard[];
  holidays: Holiday[];
  salarySheets: SalarySheet[];
  voucherSeries: VoucherSeries[];
  sites: SiteMaster[];
  interestPosts: InterestPost[];
  tagPrints: TagPrint[];
  saleReturns: SaleReturn[];
  rfidFeeds: RfidFeed[];
  expenseVouchers: ExpenseVoucher[];
  hallmarkCerts: HallmarkCert[];
  purchaseReturns: PurchaseReturn[];
  cashSales: CashSale[];
  estimates: EstimateDoc[];
  oldGoldExchanges: OldGoldExchange[];
  subAccounts: SubAccount[];
  subAccountEntries: SubAccountEntry[];
  partyRates: PartyRate[];
  cheques: ChequeRow[];
  bankReconciles: BankReconcile[];
  diamondMasters: DiamondMaster[];
  diamondLots: DiamondLot[];
  approvalStocks: ApprovalStock[];
  stockJournals: StockJournal[];
  girviTransfers: GirviTransfer[];
  hindiDates: HindiDate[];
  girviLosses: GirviLoss[];
  onlineKittyGroups: OnlineKittyGroup[];
  onlineKittyMembers: OnlineKittyMember[];
  onlineKittyPays: OnlineKittyPay[];
  badlaEntries: BadlaEntry[];
  mcxSaudas: McxSauda[];
  mcxClearings: McxClearing[];
  girviRemarks: GirviRemark[];
  bullionNames: BullionName[];
  naamJamas: NaamJama[];
  dailyBhavs: DailyBhav[];
  dailySheets: DailySheet[];
  gstrSnapshots: GstrSnapshot[];
  taxDeductions: TaxDeduction[];
  statementRuns: StatementRun[];
  dayCloses: DayClose[];
  yearCloses: YearClose[];
  backupFiles: BackupFile[];
  reminders: ReminderRow[];
  todoItems: TodoItem[];
  catalogueGroups: CatalogueGroup[];
  catalogueItems: CatalogueItem[];
  currencies: CurrencyRow[];
  currencyBooks: CurrencyBook[];
  stockMasters: StockMaster[];
  boxTagMoves: BoxTagMove[];
  clarityRates: ClarityRate[];
  rapaportRates: RapaportRate[];
  dailyStockMoves: DailyStockMove[];
  tagDayCloses: TagDayClose[];
  tagHistories: TagHistory[];
  orderRemarks: OrderRemark[];
  ownerRuns: OwnerRun[];
  reportSaves: ReportSave[];
  mailRequirements: MailRequirement[];
  mobileTransfers: MobileTransfer[];
  bankLinks: BankLink[];
  bankStatements: BankStatementLine[];
  onlinePayments: OnlinePayment[];
  dataCompares: DataCompare[];
  transferFiles: TransferFile[];
  billwiseRows: BillwiseRow[];
  duplicateStudded: DuplicateStudded[];
  dataIds: DataIdRow[];
  mainMasters?: MainMastersData;
  /** Set once Metal Quality purity has been taken from the shop's existing stock items */
  mainMastersStockSynced?: boolean;
  setupNeeded?: boolean;
  loginRequired?: boolean;
  entryRequired?: boolean;
  superAdmin?: boolean;
  deskRole?: string;
  allowedDesks?: string[];
  platformOrgs?: {
    pending: { id: string; orgName: string; ownerName: string; ownerEmail: string; status: string; requestedAt: string; note: string }[];
    approved: { id: string; orgName: string; ownerName: string; ownerEmail: string; status: string; requestedAt: string; note: string }[];
    rejected: { id: string; orgName: string; ownerName: string; ownerEmail: string; status: string; requestedAt: string; note: string }[];
  };
  setup?: {
    setupNeeded: boolean;
    orgSetupComplete: boolean;
    step: string;
    companyName: string;
    branchCount: number;
    departmentCount: number;
    memberCount: number;
    hasOwner: boolean;
    company: {
      name: string;
      gstin: string;
      address: string;
      phone: string;
      pan: string;
      companyEmail: string;
      stateName: string;
      edition: string;
      fyFrom: string;
      fyTo: string;
    };
    branches: { id: string; name: string; city: string; phone: string }[];
    departments: { id: string; name: string; code: string; sequence: number; kind?: string; headName: string; active: boolean }[];
  };
};

export type OwnerRun = {
  id: string;
  kind: string;
  note: string;
  count: number;
  at: string;
};

export type ReportSave = {
  id: string;
  caption: string;
  fromDate: string;
  toDate: string;
  saleCount: number;
  saleTotal: number;
  outstanding: number;
  savedAt: string;
  verified?: boolean;
  verifyNote?: string;
};

export type MailRequirement = {
  id: string;
  partyName: string;
  document: string;
  email: string;
  status: "open" | "sent";
  date: string;
};

export type MobileTransfer = {
  id: string;
  number: string;
  fromDate: string;
  toDate: string;
  billCount: number;
  amount: number;
  fileName: string;
  at: string;
};

export type BankLink = {
  id: string;
  bankName: string;
  accountNo: string;
  ifsc: string;
  holder: string;
  registeredAt: string;
};

export type BankStatementLine = {
  id: string;
  bankId: string;
  date: string;
  narration: string;
  debit: number;
  credit: number;
  balance: number;
};

export type OnlinePayment = {
  id: string;
  number: string;
  bankId: string;
  partyId: string;
  partyName: string;
  amount: number;
  utr: string;
  date: string;
  note: string;
};

export type DataCompare = {
  id: string;
  backupName: string;
  matched: number;
  differed: number;
  lines: { collection: string; current: number; backup: number }[];
  at: string;
};

export type TransferFile = {
  id: string;
  name: string;
  collections: string[];
  createdAt: string;
};

export type BillwiseRow = {
  id: string;
  number: string;
  kind: string;
  partyId: string;
  partyName: string;
  unpaid: number;
  date: string;
};

export type DuplicateStudded = {
  id: string;
  key: string;
  value: string;
  tags: string;
};

export type DataIdRow = {
  collection: string;
  count: number;
  sample: string;
};

export type OrderRemark = {
  id: string;
  text: string;
  active: boolean;
};

export type LabelPrintSetting = {
  shopLine: string;
  copies: number;
  showBarcode: boolean;
  showHallmark: boolean;
};

export type BoxTagMove = {
  id: string;
  number: string;
  boxNo: string;
  tagId: string;
  tagNo: string;
  side: "in" | "out";
  site: string;
  note: string;
  date: string;
};

export type ClarityRate = {
  id: string;
  clarity: string;
  colour: string;
  size: string;
  shape: string;
  rate: number;
};

export type RapaportRate = {
  id: string;
  shape: string;
  colour: string;
  clarity: string;
  sizeFrom: number;
  sizeTo: number;
  rate: number;
};

export type DailyStockMove = {
  id: string;
  number: string;
  itemName: string;
  kind: "in" | "out";
  netWt: number;
  note: string;
  date: string;
  /** Material lot moved through the stock ledger. Older rows only named an item. */
  lotId?: string;
  qty?: number;
};

export type TagDayClose = {
  id: string;
  date: string;
  inStock: number;
  issued: number;
  sold: number;
  melted: number;
  fineWt: number;
  at: string;
};

export type TagHistory = {
  id: string;
  tagId: string;
  tagNo: string;
  action: string;
  note: string;
  at: string;
};

export type RfidFeed = {
  id: string;
  rfid: string;
  tagId: string;
  tagNo: string;
  matched: boolean;
  at: string;
  userName: string;
};

export type ExpenseVoucher = {
  id: string;
  number: string;
  head: string;
  book: "cash" | "bank";
  amount: number;
  partyName: string;
  note: string;
  date: string;
  userName: string;
};

export type HallmarkCert = {
  id: string;
  number: string;
  tagId: string;
  tagNo: string;
  hallmark: string;
  huid: string;
  issuedAt: string;
};

export type AccountGroup = {
  id: string;
  name: string;
  parentId: string;
  nature: "asset" | "liability" | "income" | "expense";
};

export type BillSundry = {
  id: string;
  name: string;
  kind: "discount" | "charge";
  amount: number;
  percent: number;
  active: boolean;
  appliesTo?: "sale" | "purchase" | "order" | "expense";
};

export type ItemClass = {
  id: string;
  kind: "group" | "category" | "quality" | "size" | "grade";
  name: string;
};

export type OpeningStock = {
  id: string;
  kind: "loose" | "metal" | "diamond" | "tagged" | "approval" | "account" | "job";
  name: string;
  site: string;
  stamp: string;
  grossWt: number;
  netWt: number;
  tunch: number;
  fineWt: number;
  qty: number;
  amount: number;
  partyName: string;
  date: string;
  jobNo?: string;
  jobId?: string;
  jobName?: string;
  /** Stock this row put somewhere, so deleting the row can take exactly that back. */
  lotId?: string;
  tagId?: string;
  partyId?: string;
  metal?: "gold" | "silver";
};

export type RepairJob = {
  id: string;
  number: string;
  memberId: string;
  memberName: string;
  partyId: string;
  description: string;
  grossWt: number;
  netWt: number;
  advance: number;
  amount: number;
  dueDate: string;
  status: "open" | "ready" | "delivered" | "cancelled";
  note: string;
  createdAt: string;
};

export type SiteStockTransfer = {
  id: string;
  number: string;
  tagId: string;
  tagNo: string;
  fromSite: string;
  toSite: string;
  kind: "site" | "branch" | "ho";
  grossWt: number;
  netWt: number;
  date: string;
  note: string;
};

export type PhysicalCount = {
  id: string;
  tagNo: string;
  bookWt: number;
  countedWt: number;
  diffWt: number;
  site: string;
  date: string;
  note: string;
};

export type GirviVillage = { id: string; name: string; city: string };
export type GirviItemMaster = { id: string; name: string; metal: string; pcDetail?: string };
export type GirviRemark = { id: string; text: string; active: boolean };
export type BullionName = { id: string; name: string; metal: string; active: boolean };
export type NaamJama = {
  id: string;
  number: string;
  partyId: string;
  partyName: string;
  metal: string;
  side: "naam" | "jama";
  weight: number;
  tunch: number;
  fineWt: number;
  date: string;
  note: string;
};
export type MemberCard = {
  id: string;
  memberId: string;
  memberName: string;
  cardNo: string;
  points: number;
  active: boolean;
};
export type Holiday = { id: string; date: string; name: string };
export type SalarySheet = {
  id: string;
  employeeId: string;
  employeeName: string;
  month: string;
  daysPresent: number;
  dailyRate: number;
  holidayDays: number;
  netPay: number;
};
export type VoucherSeries = { id: string; kind: string; prefix: string; nextNo: number };
export type SiteMaster = { id: string; name: string; branchId: string; kind: "site" | "branch" | "ho" };
export type InterestPost = {
  id: string;
  partyId: string;
  partyName: string;
  on: "amount" | "gold" | "silver";
  base: number;
  rate: number;
  days: number;
  interest: number;
  date: string;
};
export type TagPrint = {
  id: string;
  tagId: string;
  tagNo: string;
  barcode: string;
  rfid: string;
  hallmark: string;
  printedAt: string;
};
export type SaleReturn = {
  id: string;
  number: string;
  gstId: string;
  gstNo: string;
  partyName: string;
  amount: number;
  date: string;
};

export type PurchaseReturn = {
  id: string;
  number: string;
  gstId: string;
  gstNo: string;
  partyName: string;
  amount: number;
  netWt: number;
  date: string;
};

export type CashSale = {
  id: string;
  number: string;
  partyId: string;
  partyName: string;
  description: string;
  taxable: number;
  gstRate: number;
  cgst: number;
  sgst: number;
  igst: number;
  grandTotal: number;
  oldGoldValue: number;
  received: number;
  tagNo: string;
  place: "intra" | "inter";
  date: string;
  status: "posted" | "cancelled";
};

export type EstimateDoc = {
  id: string;
  number: string;
  partyId: string;
  partyName: string;
  description: string;
  amount: number;
  validUntil: string;
  status: "open" | "converted" | "expired";
  date: string;
};

export type OldGoldExchange = {
  id: string;
  number: string;
  partyId: string;
  partyName: string;
  metal: "gold" | "silver";
  netWt: number;
  tunch: number;
  fineWt: number;
  rate: number;
  value: number;
  gstNo: string;
  date: string;
};

export type SubAccount = {
  id: string;
  partyId: string;
  partyName: string;
  name: string;
  amountDue: number;
};

export type SubAccountEntry = {
  id: string;
  subAccountId: string;
  name: string;
  amount: number;
  note: string;
  date: string;
};

export type PartyRate = {
  id: string;
  partyName: string;
  itemName: string;
  groupName: string;
  stamp: string;
  rate: number;
  labour: number;
  scope?: string;
  accountGroup?: string;
  rateType?: string;
  tagCode?: string;
  diamondSize?: string;
  wastage?: number;
};

export type StockMaster = {
  id: string;
  kind: "groupCode" | "unit" | "remark" | "taggingCode" | "extraField" | "itemRate" | "stampRate";
  name: string;
  code: string;
  itemName: string;
  stamp: string;
  rate: number;
};

export type ChequeRow = {
  id: string;
  number: string;
  chequeNo: string;
  partyId: string;
  partyName: string;
  kind: "receipt" | "payment";
  amount: number;
  chequeDate: string;
  pdc: boolean;
  status: "pending" | "cleared" | "bounced";
  date: string;
};

export type BankReconcile = {
  id: string;
  statementBalance: number;
  bookBalance: number;
  difference: number;
  date: string;
  note: string;
};

export type DiamondMaster = {
  id: string;
  kind: "clarity" | "shape" | "size" | "colour" | "lab";
  name: string;
};

export type DiamondLot = {
  id: string;
  name: string;
  clarity: string;
  shape: string;
  size: string;
  colour: string;
  lab: string;
  carat: number;
  rate: number;
  value: number;
};

export type ApprovalStock = {
  id: string;
  number: string;
  tagId: string;
  tagNo: string;
  partyName: string;
  partyId?: string;
  netWt: number;
  status: "out" | "returned";
  date: string;
  returnedAt?: string;
};

export type StockJournalLine = { side: "from" | "to"; lotId: string; lotCode: string; weight: number; qty: number };

export type StockJournal = {
  id: string;
  number: string;
  fromItem: string;
  toItem: string;
  netWt: number;
  note: string;
  date: string;
  /** Lot journals only; older rows were item names with no stock effect. */
  lines?: StockJournalLine[];
  unit?: string;
  fromWt?: number;
  lossWt?: number;
  fineOut?: number;
  fineIn?: number;
  status?: "posted" | "cancelled";
  cancelledAt?: string;
  userId?: string;
};

export type GirviTransfer = {
  id: string;
  number: string;
  pledgeId: string;
  pledgeNo: string;
  toName: string;
  kind: "transfer" | "return";
  date: string;
};

export type HindiDate = {
  id: string;
  englishDate: string;
  hindiDate: string;
};

export type GirviLoss = {
  id: string;
  pledgeId: string;
  pledgeNo: string;
  reason: string;
  date: string;
};

export type OnlineKittyGroup = {
  id: string;
  name: string;
  monthlyAmount: number;
};

export type OnlineKittyMember = {
  id: string;
  groupId: string;
  groupName: string;
  memberId: string;
  memberName: string;
  paidAmount: number;
  status: "active" | "closed";
};

export type OnlineKittyPay = {
  id: string;
  onlineMemberId: string;
  memberName: string;
  amount: number;
  date: string;
};

export type BadlaEntry = {
  id: string;
  number: string;
  partyName: string;
  metal: string;
  weight: number;
  rate: number;
  settleRate: number;
  difference: number;
  status: "open" | "settled";
  date: string;
};

export type McxSauda = {
  id: string;
  number: string;
  partyId: string;
  partyName: string;
  metal: string;
  qty: number;
  rate: number;
  side: "buy" | "sell";
  status: "open" | "cleared";
  date: string;
};

export type McxClearing = {
  id: string;
  saudaId: string;
  saudaNo: string;
  clearRate: number;
  difference: number;
  date: string;
};

export type DailyBhav = {
  id: string;
  date: string;
  gold: number;
  silver: number;
  changeGold: number;
};

export type DailySheet = {
  id: string;
  date: string;
  sales: number;
  purchases: number;
  receipts: number;
  payments: number;
  expenses: number;
  cashClose: number;
};

export type GstrSnapshot = {
  id: string;
  kind: "gstr1" | "gstr2" | "gstr3b";
  from: string;
  to: string;
  taxable: number;
  tax: number;
  rows: number;
  createdAt: string;
};

export type TaxDeduction = {
  id: string;
  kind: "tds" | "tcs";
  partyName: string;
  amount: number;
  rate: number;
  tax: number;
  date: string;
};

export type StatementRun = {
  id: string;
  kind: "trial" | "weight" | "pnl" | "balance" | "capital" | "funds";
  debit: number;
  credit: number;
  note: string;
  date: string;
};

export type DayClose = {
  id: string;
  date: string;
  cashClose: number;
  closedAt: string;
};

export type YearClose = {
  id: string;
  year: string;
  closedAt: string;
};

export type BackupFile = {
  id: string;
  name: string;
  createdAt: string;
};

export type ReminderRow = {
  id: string;
  title: string;
  partyName: string;
  dueDate: string;
  done: boolean;
};

export type TodoItem = {
  id: string;
  title: string;
  done: boolean;
};

export type CatalogueGroup = {
  id: string;
  name: string;
};

export type CatalogueItem = {
  id: string;
  groupId: string;
  groupName: string;
  designCode: string;
  title: string;
  price: number;
};

export type CurrencyRow = {
  id: string;
  code: string;
  name: string;
  rate: number;
};

export type CurrencyBook = {
  id: string;
  code: string;
  amount: number;
  rate: number;
  rupees: number;
  note: string;
  date: string;
};

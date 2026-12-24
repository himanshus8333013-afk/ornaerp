import { fineFrom } from "./gst";
import { addMonths, round2, todayISO, uid } from "./money";
import { normalizeMainMasters, qualityForStamp } from "./main-masters";
import { stageFromDeptName } from "./pipeline";
import type { Bag, InventoryItem, MetalBlock, PipelineStage, PurchaseOrder, StoneBlock, StoreData, User, WaxTreeCalc } from "./types";
import { ensureFloorDepartments, seedGhatDemo, syncLotsFromCastings } from "./ghat";
import { ensureProduction } from "./production";
import { ensureAccounts } from "./accounts";
import { ensureStock } from "./stock";
import { ensureTrade } from "./trade";
import { ensureBooks } from "./books";
import { ensureCompletion } from "./completion";
import { calculateSimpleWax, newLeftoverLot } from "./wax-tree";

function demoCasting(partial: {
  number: string;
  name: string;
  date: string;
  item: string;
  quantity: number;
  colour: string;
  partyName: string;
  bagQty: number;
  waxWeightG: number;
  metalCode: string;
  leftovers: { weightG: number; metalCode: string; note: string }[];
  receiveGhatG: number;
  receiveScrapG: number;
  receiveDustG: number;
  dmMissing?: number;
  note?: string;
}): WaxTreeCalc {
  const leftovers = partial.leftovers.map((l) => newLeftoverLot(l));
  const calc = calculateSimpleWax({
    name: partial.name,
    date: partial.date,
    item: partial.item,
    quantity: partial.quantity,
    colour: partial.colour,
    partyName: partial.partyName,
    bagQty: partial.bagQty,
    waxWeightG: partial.waxWeightG,
    metalCode: partial.metalCode,
    factorOverride: 0,
    lossPct: 2,
    leftoverMode: "balance",
    leftovers,
    issueScrapG: -1,
    issuePureG: -1,
    issueAlloyG: -1,
    issueDmWtG: 0,
    receiveGhatG: partial.receiveGhatG,
    receiveScrapG: partial.receiveScrapG,
    receiveDustG: partial.receiveDustG,
    dmMissing: partial.dmMissing || 0,
    note: partial.note || "",
  });
  return {
    id: uid("wt"),
    number: partial.number,
    name: partial.name,
    date: partial.date,
    item: partial.item,
    quantity: partial.quantity,
    colour: partial.colour,
    partyName: partial.partyName,
    bagQty: partial.bagQty,
    waxWeightG: partial.waxWeightG,
    metalCode: partial.metalCode,
    factorOverride: 0,
    lossPct: 2,
    leftoverMode: "balance",
    leftovers,
    issueScrapG: -1,
    issuePureG: -1,
    issueAlloyG: -1,
    issueDmWtG: 0,
    receiveGhatG: partial.receiveGhatG,
    receiveScrapG: partial.receiveScrapG,
    receiveDustG: partial.receiveDustG,
    dmMissing: partial.dmMissing || 0,
    result: {
      metalWithLossG: calc.reqMetalG,
      metalToAddG: calc.metalToAddG,
      fineNeededG: calc.fineNeededG,
      alloyNeededG: calc.alloyNeededG,
      leftoverUsedG: calc.leftoverUsedG,
      leftoverUsedFineG: calc.leftoverUsedFineG,
      leftoverSurplusG: calc.leftoverSurplusG,
      expectedTouch: calc.expectedTouch,
      factor: calc.factor,
      issueTotalG: calc.issueTotalG,
      receiveTotalG: calc.receiveTotalG,
      castingLossG: calc.castingLossG,
    },
    note: partial.note || "",
    createdAt: partial.date,
    updatedAt: partial.date,
  };
}

function seedWaxTrees(today: string): WaxTreeCalc[] {
  const d = new Date(today + "T12:00:00");
  const day = (offset: number) => {
    const x = new Date(d);
    x.setDate(x.getDate() + offset);
    return x.toISOString().slice(0, 10);
  };
  return [
    demoCasting({
      number: "CD-001",
      name: "897",
      date: day(-2),
      item: "Ladies ring",
      quantity: 24,
      colour: "YELLOW",
      partyName: "A- NR. JEWELLER",
      bagQty: 2,
      waxWeightG: 12.4,
      metalCode: "G14K",
      leftovers: [
        { weightG: 28, metalCode: "G14K", note: "old stem" },
        { weightG: 12, metalCode: "G18K", note: "button" },
      ],
      receiveGhatG: 118,
      receiveScrapG: 32,
      receiveDustG: 0.4,
    }),
    demoCasting({
      number: "CD-002",
      name: "898",
      date: day(-5),
      item: "Hoop earrings",
      quantity: 40,
      colour: "WHITE",
      partyName: "R- RATAN LAL JEWELLER",
      bagQty: 3,
      waxWeightG: 9.2,
      metalCode: "G18K",
      leftovers: [{ weightG: 35, metalCode: "G18K", note: "stem" }],
      receiveGhatG: 95,
      receiveScrapG: 22,
      receiveDustG: 0.25,
    }),
    demoCasting({
      number: "CD-003",
      name: "899",
      date: day(-8),
      item: "Pendant set",
      quantity: 12,
      colour: "ROSE",
      partyName: "MP SO",
      bagQty: 1,
      waxWeightG: 15.1,
      metalCode: "G14K",
      leftovers: [{ weightG: 20, metalCode: "G14K", note: "scrap mix" }],
      receiveGhatG: 140,
      receiveScrapG: 40,
      receiveDustG: 0.6,
      dmMissing: 1,
    }),
    demoCasting({
      number: "CD-004",
      name: "900",
      date: day(-12),
      item: "Bangle",
      quantity: 8,
      colour: "YELLOW",
      partyName: "A- NR. JEWELLER",
      bagQty: 1,
      waxWeightG: 22,
      metalCode: "G22K",
      leftovers: [
        { weightG: 50, metalCode: "G22K", note: "stem" },
        { weightG: 10, metalCode: "G18K", note: "button" },
      ],
      receiveGhatG: 280,
      receiveScrapG: 55,
      receiveDustG: 0.8,
    }),
    demoCasting({
      number: "CD-005",
      name: "901",
      date: day(-18),
      item: "Nose pin",
      quantity: 60,
      colour: "YELLOW",
      partyName: "SH- RAJMAHAL",
      bagQty: 2,
      waxWeightG: 4.5,
      metalCode: "G14K",
      leftovers: [{ weightG: 15, metalCode: "SAME", note: "leftover" }],
      receiveGhatG: 42,
      receiveScrapG: 12,
      receiveDustG: 0.15,
    }),
    demoCasting({
      number: "CD-006",
      name: "902",
      date: day(-22),
      item: "Chain",
      quantity: 6,
      colour: "YELLOW",
      partyName: "R- RATAN LAL JEWELLER",
      bagQty: 1,
      waxWeightG: 18.8,
      metalCode: "G18K",
      leftovers: [{ weightG: 40, metalCode: "G14K", note: "mixed stem" }],
      receiveGhatG: 210,
      receiveScrapG: 48,
      receiveDustG: 0.5,
    }),
    demoCasting({
      number: "CD-007",
      name: "903",
      date: day(-28),
      item: "Studs",
      quantity: 50,
      colour: "WHITE",
      partyName: "Jobwork Partner A",
      bagQty: 2,
      waxWeightG: 7.1,
      metalCode: "SILVER",
      leftovers: [{ weightG: 30, metalCode: "SILVER", note: "silver scrap" }],
      receiveGhatG: 55,
      receiveScrapG: 18,
      receiveDustG: 0.2,
    }),
    demoCasting({
      number: "CD-008",
      name: "904",
      date: day(-35),
      item: "Ladies ring",
      quantity: 20,
      colour: "YELLOW",
      partyName: "A- NR. JEWELLER",
      bagQty: 1,
      waxWeightG: 11,
      metalCode: "G14K",
      leftovers: [{ weightG: 22, metalCode: "G18K", note: "rich scrap" }],
      receiveGhatG: 105,
      receiveScrapG: 28,
      receiveDustG: 0.3,
    }),
    demoCasting({
      number: "CD-009",
      name: "905",
      date: day(-40),
      item: "Bracelet",
      quantity: 4,
      colour: "TWO TONE",
      partyName: "MP SO",
      bagQty: 1,
      waxWeightG: 16.5,
      metalCode: "G18K",
      leftovers: [
        { weightG: 25, metalCode: "G18K", note: "stem" },
        { weightG: 15, metalCode: "G14K", note: "button" },
      ],
      receiveGhatG: 175,
      receiveScrapG: 45,
      receiveDustG: 0.45,
    }),
    demoCasting({
      number: "CD-010",
      name: "906",
      date: day(-3),
      item: "Mangalsutra",
      quantity: 10,
      colour: "YELLOW",
      partyName: "R- AKASH JI",
      bagQty: 2,
      waxWeightG: 14.2,
      metalCode: "G22K",
      leftovers: [{ weightG: 60, metalCode: "G22K", note: "stem" }],
      receiveGhatG: 190,
      receiveScrapG: 50,
      receiveDustG: 0.7,
    }),
    demoCasting({
      number: "CD-011",
      name: "907",
      date: day(-1),
      item: "Earrings",
      quantity: 30,
      colour: "ROSE",
      partyName: "A- NR. JEWELLER",
      bagQty: 2,
      waxWeightG: 8.6,
      metalCode: "G14K",
      leftovers: [{ weightG: 18, metalCode: "G14K", note: "scrap" }],
      receiveGhatG: 78,
      receiveScrapG: 20,
      receiveDustG: 0.22,
    }),
    demoCasting({
      number: "CD-012",
      name: "908",
      date: day(-15),
      item: "Lockets",
      quantity: 16,
      colour: "GREEN",
      partyName: "SH- RAJMAHAL",
      bagQty: 1,
      waxWeightG: 10.3,
      metalCode: "G18K",
      leftovers: [{ weightG: 0, metalCode: "SAME", note: "" }],
      receiveGhatG: 120,
      receiveScrapG: 25,
      receiveDustG: 0.35,
      note: "Fresh melt — no leftover",
    }),
  ];
}

function stone(pcs = 0, wt = 0, amount = 0): StoneBlock {
  return { pcs, wt, amount };
}

function metal(partial: Partial<MetalBlock> = {}): MetalBlock {
  return {
    tagWt: 0,
    grossWt: 0,
    netWt: 0,
    netWtB: 0,
    netWtNb: 0,
    pureWt: 0,
    pureWtB: 0,
    lossWt: 0,
    pureLoss: 0,
    ...partial,
  };
}

function tagHist(userName: string, action: string, detail: string) {
  return [{ id: uid("th"), at: new Date().toISOString(), userId: "seed", userName, action, detail }];
}

function item(partial: Omit<InventoryItem, "fineWeight" | "tagHistory" | "polishCharge"> & { polishCharge?: number }): InventoryItem {
  const fineWeight = fineFrom(partial.netWeight, partial.purity);
  return {
    polishCharge: partial.polishCharge ?? 150,
    fineWeight,
    tagHistory: tagHist("System", "created", "Seed tag"),
    ...partial,
  };
}

export function createSeed(): StoreData {
  const b1 = uid("br");
  const b2 = uid("br");
  const c1 = uid("cu");
  const c2 = uid("cu");
  const c3 = uid("cu");
  const i1 = uid("it");
  const i2 = uid("it");
  const i3 = uid("it");
  const i4 = uid("it");
  const i5 = uid("it");
  const plan1 = uid("sp");
  const k1 = uid("kg");
  const uOwner = uid("us");
  const uCash = uid("us");
  const uMgr = uid("us");
  const depCad = uid("dp");
  const depCam = uid("dp");
  const depDia = uid("dp");
  const depPrePol = uid("dp");
  const depSetting = uid("dp");
  const depPolish = uid("dp");
  const des1 = uid("ds");
  const sid = uid("su");
  const today = todayISO();
  const overdue = "2026-11-17";
  const soon = "2026-12-20";
  const btOrder = uid("bt");
  const btRepair = uid("bt");
  const emp1 = uid("me");
  const emp2 = uid("me");
  const emp3 = uid("me");
  const emp4 = uid("me");
  const proc1 = uid("pr");
  const proc2 = uid("pr");
  const proc3 = uid("pr");
  const route1 = uid("rt");
  const po1 = uid("po");
  const po2 = uid("po");
  const po3 = uid("po");
  const line1 = uid("pl");
  const line2 = uid("pl");
  const line3 = uid("pl");
  const line4 = uid("pl");
  const line5 = uid("pl");
  const line6 = uid("pl");

  const bagIds = {
    b8115: uid("bg"),
    b8116: uid("bg"),
    b7240: uid("bg"),
    b6961: uid("bg"),
    b7047: uid("bg"),
    b7048: uid("bg"),
    b6760: uid("bg"),
    b5736: uid("bg"),
    b7783: uid("bg"),
    b7784: uid("bg"),
    b7804: uid("bg"),
    b7805: uid("bg"),
  };
  const lotGold = uid("ml");
  const lotDia = uid("ml");

  const bag = (
    id: string,
    bagNo: string,
    partial: Omit<Bag, "id" | "bagNo" | "createdAt" | "lastProcessDays" | "notes" | "bQty" | "stampInstruction" | "employeeName" | "pipelineStage"> &
      Partial<Pick<Bag, "lastProcessDays" | "notes" | "bQty" | "stampInstruction" | "employeeName" | "imageNote" | "expDelDate" | "prdDelDate" | "bagTypeId" | "employeeId" | "poId" | "poLineId" | "pipelineStage">>,
  ): Bag => {
    const pure = partial.pureWt ?? 0;
    const dia = partial.diaWt ?? 0;
    const metalCost = round2(pure * 5430);
    const stoneCost = round2(dia * 48000);
    const labourCost = 2800;
    return {
      id,
      bagNo,
      bQty: 1,
      stampInstruction: "ORDER",
      employeeName: "",
      notes: "",
      lastProcessDays: 1,
      pipelineStage: "cad_wax" as PipelineStage,
      metalCost,
      stoneCost,
      labourCost,
      estimatedCost: round2(metalCost + stoneCost + labourCost),
      createdAt: today,
      ...partial,
    };
  };

  const owner: User = {
    id: uOwner,
    name: "Asha Owner",
    email: "owner@ornaerp.local",
    role: "owner",
    branchId: b1,
    active: true,
    permissions: ["*"],
  };

  const seed: StoreData = {
    settings: {
      name: "Orna Jewels — Demo Showroom",
      gstin: "09ABCDE1234F1Z5",
      address: "NH-19, Mathura, India",
      phone: "+91 90000 00001",
      hsnDefault: "7113",
      gstPercent: 3,
      loyaltyEarnPer100: 1,
      loyaltyRedeemValue: 1,
      insuranceDefaultPercent: 0.5,
      edition: "retail",
      currentUserId: uOwner,
      orgSetupComplete: true,
      orgBlank: false,
      orgSetupStep: "done",
    },
    metalRates: {
      gold24k: 7250,
      gold22k: 6640,
      gold18k: 5430,
      silver: 92,
      updatedAt: new Date().toISOString(),
    },
    branches: [
      { id: b1, name: "Main Showroom", city: "Mathura", phone: "+91 90000 00001" },
      { id: b2, name: "City Branch", city: "Agra", phone: "+91 90000 00002" },
    ],
    users: [
      owner,
      {
        id: uCash,
        name: "Ravi Cashier",
        email: "cashier@ornaerp.local",
        role: "cashier",
        branchId: b1,
        active: true,
        permissions: ["pos", "customers", "catalog"],
      },
      {
        id: uMgr,
        name: "Neha Manager",
        email: "manager@ornaerp.local",
        role: "manager",
        branchId: b2,
        active: true,
        permissions: ["inventory", "reports", "schemes", "girvi", "pos"],
      },
    ],
    customers: [
      {
        id: c1,
        name: "Priya Sharma",
        phone: "9876500001",
        email: "priya@example.com",
        address: "Govardhan Road, Mathura",
        birthday: "1992-03-18",
        loyaltyPoints: 420,
        notes: "Prefers 22K light sets",
        branchId: b1,
        kycIdType: "Aadhaar",
        kycIdNumber: "XXXX-XXXX-1234",
        pricing: { wastagePercent: 7, labourFixed: 800 },
        createdAt: today,
      },
      {
        id: c2,
        name: "Amit Verma Wholesale",
        phone: "9876500002",
        address: "Agra Mandi",
        birthday: "1985-11-02",
        loyaltyPoints: 150,
        notes: "Wholesale buyer — auto labour",
        branchId: b1,
        kycIdType: "GSTIN",
        kycIdNumber: "09AAAAA0000A1Z5",
        pricing: { wastagePercent: 5, labourFixed: 400, makingChargePerGram: 350 },
        createdAt: today,
      },
      {
        id: c3,
        name: "Sunita Devi",
        phone: "9876500003",
        loyaltyPoints: 80,
        notes: "Active kitty + girvi customer",
        branchId: b2,
        kycIdType: "PAN",
        kycIdNumber: "ABCDE1234F",
        pricing: {},
        createdAt: today,
      },
    ],
    inventory: [
      item({
        id: i1,
        name: "22K Flower Necklace",
        category: "Necklace",
        metal: "gold",
        purity: "22K",
        grossWeight: 28.4,
        netWeight: 27.1,
        stoneWeight: 1.3,
        makingChargePerGram: 450,
        wastagePercent: 8,
        labourFixed: 1200,
        ratePerGram: 6640,
        qty: 2,
        barcode: "ORN-NK-22001",
        rfid: "RFID-A1001",
        huid: "HUIDDEMO01",
        polyNo: "P-12",
        boxNo: "B-3",
        polyWeight: 0.4,
        boxWeight: 1.2,
        supplierId: sid,
        branchId: b1,
        imageNote: "Yellow gold floral",
        status: "in_stock",
        createdAt: today,
        polishCharge: 200,
      }),
      item({
        id: i2,
        name: "18K Diamond Studs",
        category: "Earrings",
        metal: "diamond",
        purity: "18K",
        grossWeight: 4.2,
        netWeight: 3.8,
        stoneWeight: 0.4,
        makingChargePerGram: 800,
        wastagePercent: 5,
        labourFixed: 2500,
        ratePerGram: 5430,
        qty: 5,
        barcode: "ORN-ER-18002",
        rfid: "RFID-A1002",
        branchId: b1,
        status: "in_stock",
        createdAt: today,
      }),
      item({
        id: i3,
        name: "Silver Anklet Pair",
        category: "Anklet",
        metal: "silver",
        purity: "925",
        grossWeight: 42,
        netWeight: 42,
        stoneWeight: 0,
        makingChargePerGram: 12,
        wastagePercent: 0,
        labourFixed: 200,
        ratePerGram: 92,
        qty: 12,
        barcode: "ORN-AN-92503",
        branchId: b2,
        polyNo: "P-88",
        boxNo: "B-1",
        status: "in_stock",
        createdAt: today,
      }),
      item({
        id: i4,
        name: "22K Plain Bangle",
        category: "Bangle",
        metal: "gold",
        purity: "22K",
        grossWeight: 16.2,
        netWeight: 16.2,
        stoneWeight: 0,
        makingChargePerGram: 380,
        wastagePercent: 6,
        labourFixed: 600,
        ratePerGram: 6640,
        qty: 1,
        barcode: "ORN-BG-22004",
        huid: "HUIDDEMO04",
        branchId: b1,
        status: "dead",
        createdAt: "2024-01-10",
      }),
      item({
        id: i5,
        name: "22K Chain (loose convertible)",
        category: "Chain",
        metal: "gold",
        purity: "22K",
        grossWeight: 12,
        netWeight: 12,
        stoneWeight: 0,
        makingChargePerGram: 300,
        wastagePercent: 4,
        labourFixed: 400,
        ratePerGram: 6640,
        qty: 3,
        barcode: "ORN-CH-22005",
        rfid: "RFID-A1005",
        huid: "HUIDDEMO05",
        branchId: b1,
        status: "in_stock",
        createdAt: today,
      }),
    ],
    invoices: [],
    schemePlans: [
      { id: plan1, name: "Akshaya Monthly Gold", months: 11, monthlyAmount: 5000, bonusPercent: 5, active: true },
      { id: uid("sp"), name: "Diwali Silver Kitty", months: 6, monthlyAmount: 2000, bonusPercent: 3, active: true },
    ],
    schemeEnrollments: [
      {
        id: uid("se"),
        planId: plan1,
        customerId: c3,
        startDate: today,
        paidInstallments: 2,
        status: "active",
        nextDueDate: addMonths(today, 1),
        payments: [
          { date: today, amount: 5000 },
          { date: today, amount: 5000 },
        ],
      },
    ],
    karigars: [
      {
        id: k1,
        name: "Ramesh Karigar",
        phone: "9811100001",
        specialty: "Casting & setting",
        biometricId: "BIO-44",
        wageBalance: 8500,
        goldBalanceGrams: 6.5,
        active: true,
      },
      {
        id: uid("kg"),
        name: "Imran Polisher",
        phone: "9811100002",
        specialty: "Polishing",
        wageBalance: 2200,
        goldBalanceGrams: 0,
        active: true,
      },
    ],
    karigarJobs: [
      {
        id: uid("kj"),
        karigarId: k1,
        customerId: c1,
        departmentId: depSetting,
        title: "Custom engagement ring",
        stage: "setting",
        metalIssuedGrams: 6.5,
        metalReturnedGrams: 0,
        lossGrams: 0,
        wage: 3500,
        notes: "Princess cut, size 12",
        createdAt: today,
        updatedAt: today,
      },
    ],
    orders: [
      {
        id: uid("or"),
        type: "order",
        customerId: c1,
        description: "Custom engagement ring — white gold",
        status: "in_progress",
        promisedDate: addMonths(today, 1),
        advance: 15000,
        estimatedTotal: 85000,
        alertSent: false,
        createdAt: today,
      },
      {
        id: uid("or"),
        type: "repair",
        customerId: c2,
        description: "Resize necklace clasp",
        status: "received",
        promisedDate: today,
        advance: 500,
        estimatedTotal: 1200,
        alertSent: false,
        createdAt: today,
      },
    ],
    girvi: [
      {
        id: uid("gv"),
        customerId: c2,
        branchId: b1,
        items: [
          {
            id: uid("gi"),
            description: "22K chain + pendant",
            metal: "gold",
            purity: "22K",
            grossWeight: 22.5,
            netWeight: 21.8,
            estimatedValue: 140000,
            photoNote: "Hallmark visible",
          },
        ],
        principal: 95000,
        interestRateMonthly: 1.25,
        startDate: today,
        maturityDate: addMonths(today, 6),
        calendarMode: "both",
        status: "active",
        kycIdType: "GSTIN",
        kycIdNumber: "09AAAAA0000A1Z5",
        receiptNo: "GV-1001",
        interestPaid: 0,
        notes: "Witness: Shop manager",
      },
    ],
    girviVouchers: [
      {
        id: uid("gvv"),
        loanId: "pending",
        type: "receipt",
        amount: 95000,
        at: new Date().toISOString(),
        note: "Initial pledge",
        userName: "Asha Owner",
      },
    ],
    catalog: [
      {
        id: uid("ca"),
        itemId: i1,
        title: "Flower Necklace — Festive",
        priceLabel: "On request · 22K",
        tags: ["wedding", "22k", "necklace", "diwali"],
        published: true,
      },
      {
        id: uid("ca"),
        itemId: i2,
        title: "Diamond Studs Everyday",
        priceLabel: "Starting showcase",
        tags: ["diamond", "earrings"],
        published: true,
      },
    ],
    transfers: [],
    digitalGold: [
      { id: uid("dg"), customerId: c3, type: "buy", grams: 2.5, ratePerGram: 7250, amount: 18125, createdAt: today },
    ],
    alerts: [
      {
        id: uid("al"),
        type: "low_stock",
        title: "Dead stock: 22K Plain Bangle",
        body: "Review for melting or festival promo.",
        createdAt: new Date().toISOString(),
        read: false,
      },
      {
        id: uid("al"),
        type: "scheme_due",
        title: "Kitty installment due",
        body: "Sunita Devi — Akshaya Monthly Gold.",
        createdAt: new Date().toISOString(),
        read: false,
      },
      {
        id: uid("al"),
        type: "birthday",
        title: "Customer birthday soon",
        body: "Priya Sharma — send WhatsApp offer.",
        createdAt: new Date().toISOString(),
        read: false,
      },
    ],
    auditLog: [
      {
        id: uid("au"),
        at: new Date().toISOString(),
        userId: uOwner,
        userName: "Asha Owner",
        action: "seed",
        entity: "store",
        entityId: "root",
        detail: "Demo store initialized (OrnaERP v2)",
      },
    ],
    otpChallenges: [],
    suppliers: [
      { id: sid, name: "Mathura Bullion House", phone: "9011100001", gstin: "09BBBBB1111B1Z5", city: "Mathura", notes: "Primary gold supplier" },
      { id: uid("su"), name: "Agra Silver Works", phone: "9011100002", city: "Agra", notes: "925 silver" },
    ],
    purchaseInbox: [],
    quotations: [],
    wholesaleEntries: [],
    departments: [
      { id: depCad, name: "CAD", sequence: 1 },
      { id: depCam, name: "CAM", sequence: 2 },
      { id: depDia, name: "DIA", sequence: 3 },
      { id: depPrePol, name: "PRE POL", sequence: 4 },
      { id: depSetting, name: "SETTING", sequence: 5 },
      { id: depPolish, name: "POLISH", sequence: 6 },
    ],
    designs: [
      {
        id: des1,
        code: "NS00574E",
        name: "Diamond Necklace Set",
        metal: "gold",
        targetWeight: 28.5,
        bom: [
          { material: "14K gold", qty: 26, unit: "g" },
          { material: "Diamond", qty: 2.4, unit: "ct" },
        ],
        imageNote: "Necklace set CAD render",
      },
      {
        id: uid("ds"),
        code: "BR00303",
        name: "Diamond Bracelet",
        metal: "gold",
        targetWeight: 12.2,
        bom: [
          { material: "14K gold", qty: 11.5, unit: "g" },
          { material: "Diamond", qty: 0.9, unit: "ct" },
        ],
        imageNote: "Tennis bracelet",
      },
    ],
    mfgOrders: [
      {
        id: uid("mo"),
        designId: des1,
        customerId: c1,
        karigarId: k1,
        departmentId: depCad,
        qty: 1,
        status: "in_process",
        inputWeight: 28.5,
        outputWeight: 0,
        lossWeight: 0,
        createdAt: today,
      },
    ],
    waxLogs: [],
    weightTrials: [],
    attendance: [],
    payroll: [],
    messages: [
      {
        id: uid("msg"),
        channel: "whatsapp",
        to: "9876500001",
        body: "Welcome to Orna Jewels — your kitty & invoice alerts will arrive here.",
        status: "sent",
        createdAt: new Date().toISOString(),
      },
    ],
    leads: [
      {
        id: uid("ld"),
        name: "Wedding enquiry — Gupta",
        phone: "9999900001",
        source: "whatsapp",
        stage: "new",
        notes: "Wants full bridal set quote",
        createdAt: today,
      },
    ],
    bullionDeals: [],
    rfidScans: [],
    purchaseOrders: [
      {
        id: po1,
        orderNo: "PO7818/1",
        clientName: "ABC Jewellers",
        customerId: c1,
        orderDate: "2026-11-10",
        remarks: "Festival rush — necklace set",
        status: "in_process",
        branchId: b1,
        lines: [
          {
            id: line1,
            styleNo: "NS00574E",
            category: "DIAMOND NECKLACE SETS",
            size: "Std",
            qty: 1,
            metal: "G14K",
            color: "YG",
            priority: "High",
            stockType: "Make",
            stampInstruction: "ORDER",
            diamond: stone(94, 11.58, 0),
            clientDiamond: stone(0, 0, 0),
            metalWeights: metal({ grossWt: 32.4, netWt: 28.1, netWtB: 28.1, pureWt: 16.42 }),
            notes: "CAD approved",
          },
          {
            id: line2,
            styleNo: "NS00358PA",
            category: "DIAMOND CHAIN PENDANT SET",
            qty: 1,
            metal: "G14K",
            color: "YG",
            priority: "Normal",
            stockType: "Make",
            stampInstruction: "ORDER",
            diamond: stone(42, 3.2, 0),
            clientDiamond: stone(0, 0, 0),
            metalWeights: metal({ grossWt: 14.2, netWt: 12.8, netWtB: 12.8, pureWt: 7.48 }),
          },
        ],
        documents: [{ id: uid("doc"), name: "Client sketch.pdf", note: "Approved design" }],
        createdAt: today,
      },
      {
        id: po2,
        orderNo: "PO7808/1",
        clientName: "W-5050",
        orderDate: "2026-11-08",
        remarks: "Bracelets batch",
        status: "in_process",
        branchId: b1,
        lines: [
          {
            id: line3,
            styleNo: "BR00303",
            category: "DIAMOND BRACELET",
            qty: 2,
            metal: "G14K",
            color: "WG",
            priority: "Normal",
            stockType: "Make",
            stampInstruction: "W - AP JEWELLER",
            diamond: stone(28, 2.1, 0),
            clientDiamond: stone(0, 0, 0),
            metalWeights: metal({ grossWt: 18.6, netWt: 16.9, netWtB: 16.9, pureWt: 9.87 }),
          },
          {
            id: line4,
            styleNo: "NS01196P",
            category: "DIAMOND NECKLACE SETS",
            qty: 1,
            metal: "G14K",
            color: "YG",
            priority: "High",
            stockType: "Make",
            stampInstruction: "ORDER",
            diamond: stone(60, 5.4, 0),
            clientDiamond: stone(8, 0.91, 0),
            metalWeights: metal({ grossWt: 22.1, netWt: 19.4, netWtB: 19.4, pureWt: 11.33 }),
          },
        ],
        documents: [],
        createdAt: today,
      },
      {
        id: po3,
        orderNo: "PO7743/1",
        clientName: "MP SO",
        orderDate: "2026-10-28",
        remarks: "Pending mix order",
        status: "pending",
        branchId: b1,
        lines: [
          {
            id: line5,
            styleNo: "MIX00002",
            category: "MIX",
            qty: 2,
            metal: "G14K",
            color: "YG",
            priority: "Low",
            stockType: "Make",
            stampInstruction: "ORDER",
            diamond: stone(12, 0.8, 0),
            clientDiamond: stone(0, 0, 0),
            metalWeights: metal({ grossWt: 4.156, netWt: 3.8, netWtB: 3.8, pureWt: 2.22 }),
          },
          {
            id: line6,
            styleNo: "LR00024",
            category: "LADIES RING",
            qty: 1,
            metal: "G14K",
            color: "RG",
            priority: "Normal",
            stockType: "Make",
            stampInstruction: "ORDER",
            diamond: stone(8, 0.45, 0),
            clientDiamond: stone(0, 0, 0),
            metalWeights: metal({ grossWt: 5.48, netWt: 4.9, netWtB: 4.9, pureWt: 2.86 }),
          },
        ],
        documents: [],
        createdAt: today,
      },
    ] satisfies PurchaseOrder[],
    bags: [
      bag(bagIds.b8115, "8115", {
        poId: po1,
        poLineId: line1,
        orderNo: "PO7818/1",
        styleNo: "NS00574E",
        clientName: "ABC Jewellers",
        category: "DIAMOND NECKLACE SETS",
        bagTypeId: btOrder,
        departmentId: depCad,
        employeeId: emp1,
        employeeName: "W-POORANMAL JEWELL",
        goldQty: "G14K",
        grossWt: 32.4,
        netWtB: 28.1,
        pureWt: 16.42,
        diaPcs: 94,
        diaWt: 11.58,
        csPcs: 0,
        csWt: 0,
        status: "active",
        repairing: false,
        unacknowledged: false,
        watchList: true,
        expDelDate: overdue,
        imageNote: "NS00574E CAD",
      }),
      bag(bagIds.b8116, "8116", {
        poId: po1,
        poLineId: line2,
        orderNo: "PO7818/1",
        styleNo: "NS00358PA",
        clientName: "ABC Jewellers",
        category: "DIAMOND CHAIN PENDANT SET",
        bagTypeId: btOrder,
        departmentId: depCad,
        employeeId: emp2,
        employeeName: "W-DH",
        goldQty: "G14K",
        grossWt: 14.2,
        netWtB: 12.8,
        pureWt: 7.48,
        diaPcs: 42,
        diaWt: 3.2,
        csPcs: 2,
        csWt: 0.3,
        status: "active",
        repairing: false,
        unacknowledged: true,
        watchList: false,
        expDelDate: soon,
      }),
      bag(bagIds.b7240, "7240", {
        poId: po2,
        poLineId: line3,
        orderNo: "PO7808/1",
        styleNo: "BR00303",
        clientName: "W-5050",
        category: "DIAMOND BRACELET",
        bagTypeId: btOrder,
        departmentId: depCam,
        stampInstruction: "W - AP JEWELLER",
        goldQty: "G14K",
        grossWt: 18.6,
        netWtB: 16.9,
        pureWt: 9.87,
        diaPcs: 28,
        diaWt: 2.1,
        csPcs: 0,
        csWt: 0,
        status: "active",
        repairing: false,
        unacknowledged: false,
        watchList: false,
        expDelDate: overdue,
        bQty: 2,
      }),
      bag(bagIds.b6961, "6961", {
        poId: po2,
        poLineId: line4,
        orderNo: "PO7808/1",
        styleNo: "NS01196P",
        clientName: "ABC",
        category: "DIAMOND NECKLACE SETS",
        bagTypeId: btOrder,
        departmentId: depCam,
        goldQty: "G14K",
        grossWt: 22.1,
        netWtB: 19.4,
        pureWt: 11.33,
        diaPcs: 60,
        diaWt: 5.4,
        csPcs: 4,
        csWt: 0.6,
        status: "active",
        repairing: false,
        unacknowledged: false,
        watchList: true,
        expDelDate: overdue,
      }),
      bag(bagIds.b7047, "7047", {
        orderNo: "PO7720/119",
        styleNo: "C.PS00447E",
        clientName: "ABC",
        category: "PENDANT SET",
        bagTypeId: btOrder,
        departmentId: depDia,
        goldQty: "G14K",
        grossWt: 5.48,
        netWtB: 4.9,
        pureWt: 0,
        diaPcs: 12,
        diaWt: 0.8,
        csPcs: 0,
        csWt: 0,
        status: "active",
        repairing: false,
        unacknowledged: false,
        watchList: false,
        expDelDate: soon,
      }),
      bag(bagIds.b7048, "7048", {
        orderNo: "PO7642/6",
        styleNo: "NS01177E",
        clientName: "W- 5050",
        category: "DIAMOND NECKLACE SETS",
        bagTypeId: btOrder,
        departmentId: depDia,
        goldQty: "G14K",
        grossWt: 16.49,
        netWtB: 14.2,
        pureWt: 8.3,
        diaPcs: 48,
        diaWt: 4.1,
        csPcs: 6,
        csWt: 0.9,
        status: "active",
        repairing: false,
        unacknowledged: false,
        watchList: false,
        expDelDate: overdue,
      }),
      bag(bagIds.b6760, "6760", {
        orderNo: "PO7642/7",
        styleNo: "NS01067P",
        clientName: "ABC",
        category: "PENDANT",
        bagTypeId: btOrder,
        departmentId: depDia,
        goldQty: "G14K",
        grossWt: 8.2,
        netWtB: 7.1,
        pureWt: 4.15,
        diaPcs: 18,
        diaWt: 1.2,
        csPcs: 0,
        csWt: 0,
        status: "repair",
        repairing: true,
        unacknowledged: false,
        watchList: true,
        expDelDate: soon,
        imageNote: "NS01067P",
        notes: "Stone reset pending",
      }),
      bag(bagIds.b5736, "5736", {
        poId: po3,
        poLineId: line5,
        orderNo: "PO7180/1",
        styleNo: "MIX00002",
        clientName: "MP SO",
        category: "MIX",
        bagTypeId: btOrder,
        departmentId: depPrePol,
        employeeId: emp3,
        employeeName: "SUBOJIT",
        goldQty: "G14K",
        grossWt: 4.156,
        netWtB: 3.8,
        pureWt: 2.22,
        diaPcs: 12,
        diaWt: 0.8,
        csPcs: 0,
        csWt: 0,
        status: "active",
        repairing: false,
        unacknowledged: false,
        watchList: false,
        expDelDate: overdue,
        bQty: 2,
      }),
      bag(bagIds.b7783, "7783", {
        orderNo: "PO7813/1",
        styleNo: "LR00024",
        clientName: "ABC",
        category: "LADIES RING",
        bagTypeId: btOrder,
        departmentId: depPrePol,
        employeeId: emp4,
        employeeName: "VISHWAJEET DAS",
        goldQty: "G14K",
        grossWt: 5.48,
        netWtB: 4.9,
        pureWt: 2.86,
        diaPcs: 8,
        diaWt: 0.45,
        csPcs: 0,
        csWt: 0,
        status: "active",
        repairing: false,
        unacknowledged: false,
        watchList: false,
        expDelDate: overdue,
      }),
      bag(bagIds.b7784, "7784", {
        orderNo: "PO7813/2",
        styleNo: "LR00343",
        clientName: "ABC",
        category: "LADIES RING",
        bagTypeId: btOrder,
        departmentId: depPrePol,
        employeeId: emp4,
        employeeName: "VISHWAJEET DAS",
        goldQty: "G14K",
        grossWt: 6.1,
        netWtB: 5.4,
        pureWt: 3.15,
        diaPcs: 10,
        diaWt: 0.55,
        csPcs: 2,
        csWt: 0.2,
        status: "active",
        repairing: false,
        unacknowledged: false,
        watchList: false,
        expDelDate: overdue,
      }),
      bag(bagIds.b7804, "7804", {
        orderNo: "PO7813/3",
        styleNo: "BR00299A",
        clientName: "ABC",
        category: "DIAMOND BRACELET",
        bagTypeId: btRepair,
        departmentId: depSetting,
        goldQty: "G14K",
        grossWt: 11.2,
        netWtB: 10.1,
        pureWt: 5.9,
        diaPcs: 22,
        diaWt: 1.8,
        csPcs: 0,
        csWt: 0,
        status: "repair",
        repairing: true,
        unacknowledged: false,
        watchList: true,
        expDelDate: soon,
        notes: "Clasp repair",
      }),
      bag(bagIds.b7805, "7805", {
        orderNo: "PO7814/1",
        styleNo: "NS00543PA",
        clientName: "W-5050",
        category: "DIAMOND NECKLACE SETS",
        bagTypeId: btOrder,
        departmentId: depPolish,
        employeeName: "R-SHUBHANGI JI",
        goldQty: "G14K",
        grossWt: 24.5,
        netWtB: 21.8,
        pureWt: 12.74,
        diaPcs: 70,
        diaWt: 6.2,
        csPcs: 8,
        csWt: 1.1,
        status: "active",
        repairing: false,
        unacknowledged: true,
        watchList: false,
        expDelDate: soon,
      }),
    ],
    bagMovements: [
      {
        id: uid("bm"),
        bagId: bagIds.b8115,
        bagNo: "8115",
        fromDeptId: depCad,
        toDeptId: depCam,
        inWt: 32.4,
        outWt: 32.1,
        lossWt: 0.3,
        note: "CAD → CAM handoff (sample)",
        at: new Date().toISOString(),
        userId: uOwner,
        userName: "Asha Owner",
      },
      {
        id: uid("bm"),
        bagId: bagIds.b7048,
        bagNo: "7048",
        fromDeptId: depCam,
        toDeptId: depDia,
        inWt: 16.49,
        outWt: 16.4,
        lossWt: 0.09,
        note: "Into diamond setting",
        at: new Date().toISOString(),
        userId: uOwner,
        userName: "Asha Owner",
      },
    ],
    materialLots: [
      {
        id: lotGold,
        code: "AU14-LOT-01",
        name: "14K Yellow Gold Grain",
        type: "metal",
        qty: 1,
        weight: 1250.5,
        unit: "g",
        departmentId: depCam,
        location: "Vault A",
        certBatchNo: "CERT-14K-8891",
        purity: "58.5",
        slab: "A1",
        updatedAt: today,
        rawMaterialId: "rm_gold",
        qualityId: "mq_14k",
        colorId: "mc_yl",
      },
      {
        id: lotDia,
        code: "DIA-MELEE-02",
        name: "Melee diamonds 1.0–1.5mm",
        type: "diamond",
        qty: 420,
        weight: 18.6,
        unit: "ct",
        departmentId: depDia,
        location: "Stone room",
        certBatchNo: "IGI-BATCH-220",
        slab: "S2",
        updatedAt: today,
        rawMaterialId: "rm_d",
        shapeId: "ssh_rd",
      },
      {
        id: uid("ml"),
        code: "FIND-CLASP",
        name: "Box clasps",
        type: "finding",
        qty: 85,
        weight: 42,
        unit: "pcs",
        location: "Findings shelf",
        slab: "F1",
        updatedAt: today,
      },
      {
        id: uid("ml"),
        code: "DUST-POL-01",
        name: "Polish floor dust",
        type: "dust",
        qty: 1,
        weight: 12.4,
        unit: "g",
        departmentId: depPolish,
        location: "Recovery bin",
        updatedAt: today,
      },
    ],
    materialTxns: [
      {
        id: uid("mt"),
        lotId: lotGold,
        kind: "in",
        qty: 1,
        weight: 500,
        toDeptId: depCam,
        note: "Bullion inward",
        at: new Date().toISOString(),
        userId: uOwner,
      },
      {
        id: uid("mt"),
        lotId: lotDia,
        kind: "out",
        qty: 40,
        weight: 1.8,
        fromDeptId: depDia,
        note: "Issued to bag 7048",
        at: new Date().toISOString(),
        userId: uOwner,
      },
    ],
    dustLogs: [
      {
        id: uid("du"),
        departmentId: depPolish,
        grams: 2.4,
        note: "Daily sweep",
        at: new Date().toISOString(),
        userId: uOwner,
      },
      {
        id: uid("du"),
        departmentId: depPrePol,
        grams: 1.1,
        note: "Filing recovery",
        at: new Date().toISOString(),
        userId: uOwner,
      },
    ],
    processes: [
      { id: proc1, name: "CAD Design", code: "CAD", defaultDeptId: depCad, sequence: 1, active: true },
      { id: proc2, name: "CAM / Wax", code: "CAM", defaultDeptId: depCam, sequence: 2, active: true },
      { id: proc3, name: "Diamond Setting", code: "DIA", defaultDeptId: depDia, sequence: 3, active: true },
      { id: uid("pr"), name: "Pre Polish", code: "PPOL", defaultDeptId: depPrePol, sequence: 4, active: true },
      { id: uid("pr"), name: "Final Polish", code: "FPOL", defaultDeptId: depPolish, sequence: 5, active: true },
    ],
    routings: [
      {
        id: route1,
        name: "Standard diamond jewellery",
        bagTypeId: btOrder,
        steps: [
          { id: uid("rs"), processId: proc1, departmentId: depCad, sequence: 1, name: "CAD" },
          { id: uid("rs"), processId: proc2, departmentId: depCam, sequence: 2, name: "CAM" },
          { id: uid("rs"), processId: proc3, departmentId: depDia, sequence: 3, name: "DIA" },
          { id: uid("rs"), processId: "", departmentId: depPrePol, sequence: 4, name: "PRE POL" },
          { id: uid("rs"), processId: "", departmentId: depPolish, sequence: 5, name: "POLISH" },
        ],
      },
    ],
    bagTypes: [
      { id: btOrder, name: "Order bag", code: "ORD", defaultDeptId: depCad, active: true },
      { id: btRepair, name: "Repair bag", code: "REP", defaultDeptId: depSetting, active: true },
    ],
    rejectionReasons: [
      { id: uid("rj"), name: "Stone mismatch", code: "STN", active: true },
      { id: uid("rj"), name: "Weight out of tolerance", code: "WGT", active: true },
      { id: uid("rj"), name: "Finish defect", code: "FIN", active: true },
    ],
    mfgEmployees: [
      { id: emp1, name: "W-POORANMAL JEWELL", code: "E101", departmentId: depCad, role: "CAD", active: true },
      { id: emp2, name: "W-DH", code: "E102", departmentId: depCad, role: "CAD", active: true },
      { id: emp3, name: "SUBOJIT", code: "E201", departmentId: depPrePol, role: "Polisher", active: true },
      { id: emp4, name: "VISHWAJEET DAS", code: "E202", departmentId: depPrePol, role: "Polisher", active: true, phone: "9876500999" },
      { id: uid("me"), name: "R-SHUBHANGI JI", code: "E301", departmentId: depPolish, role: "Finisher", active: true },
    ],
    qcCheckpoints: [],
    karigarMetalLedger: [],
    manufacturers: [
      { id: uid("mf"), code: "1234", name: "Self (Orna)", self: true, active: true },
      { id: uid("mf"), code: "JW01", name: "Jobwork Partner A", self: false, active: true },
    ],
    styleMasters: [
      {
        id: uid("st"),
        styleNo: "NS00574E",
        name: "Diamond Necklace Set",
        category: "DIAMOND NECKLACE SETS",
        metal: "G14K",
        color: "YG",
        defaultGrossWt: 32.4,
        defaultNetWt: 28.1,
        defaultPureWt: 16.42,
        defaultDiaPcs: 94,
        defaultDiaWt: 11.58,
        sizes: [
          { size: "Std", metalWt: 28.1, stoneWt: 11.58 },
          { size: "Short", metalWt: 26.5, stoneWt: 10.8 },
        ],
        imageNote: "Necklace CAD",
        active: true,
      },
      {
        id: uid("st"),
        styleNo: "BR00303",
        name: "Diamond Bracelet",
        category: "DIAMOND BRACELET",
        metal: "G14K",
        color: "WG",
        defaultGrossWt: 18.6,
        defaultNetWt: 16.9,
        defaultPureWt: 9.87,
        defaultDiaPcs: 28,
        defaultDiaWt: 2.1,
        sizes: [{ size: "Std", metalWt: 16.9, stoneWt: 2.1 }],
        active: true,
      },
    ],
    dustCollectorTypes: [
      { id: uid("dc"), code: "FLOOR", name: "Floor sweep", active: true },
      { id: uid("dc"), code: "BENCH", name: "Bench pan", active: true },
    ],
    rejectionAllocations: [],
    bagTypeDeptMaps: [],
    workerAttendance: [],
    materialRequisitions: [],
    recoveryTxns: [],
    stockReconciliations: [],
    metalVouchers: [
      {
        id: uid("mv"),
        number: "MV-001",
        type: "issue",
        partyName: "A- NR. JEWELLER",
        metal: "G14K",
        grossWt: 120,
        pureWt: 70.2,
        amount: 0,
        note: "Metal issue",
        at: today,
        userId: owner.id,
        userName: owner.name,
      },
      {
        id: uid("mv"),
        number: "MV-002",
        type: "receipt",
        partyName: "R- RATAN LAL JEWELLER",
        metal: "G14K",
        grossWt: 40,
        pureWt: 23.4,
        amount: 185000,
        note: "Receipt against sale",
        at: today,
        userId: owner.id,
        userName: owner.name,
      },
    ],
    jewelryPieces: [
      {
        id: uid("jp"),
        tagNo: "TG-1001",
        styleNo: "NS00574E",
        category: "DIAMOND NECKLACE SETS",
        metal: "G14K",
        color: "YG",
        grossWt: 32.4,
        netWt: 28.1,
        pureWt: 16.42,
        diaPcs: 94,
        diaWt: 11.58,
        amount: 485000,
        partyName: "Self stock",
        branchId: b1,
        status: "stock",
        acknowledged: true,
        imageNote: "Necklace",
        createdAt: today,
      },
      {
        id: uid("jp"),
        tagNo: "TG-1002",
        styleNo: "BR00303",
        category: "DIAMOND BRACELET",
        metal: "G14K",
        color: "WG",
        grossWt: 18.6,
        netWt: 16.9,
        pureWt: 9.87,
        diaPcs: 28,
        diaWt: 2.1,
        amount: 162000,
        partyName: "Self stock",
        branchId: b1,
        status: "stock",
        acknowledged: true,
        createdAt: today,
      },
      {
        id: uid("jp"),
        tagNo: "TG-1003",
        styleNo: "ER-MEMO-01",
        category: "DIAMOND EARRINGS",
        metal: "G18K",
        color: "YG",
        grossWt: 6.2,
        netWt: 5.8,
        pureWt: 4.35,
        diaPcs: 12,
        diaWt: 0.9,
        amount: 78000,
        partyName: "Memo — Rajan Jewels",
        branchId: b1,
        status: "memo_out",
        acknowledged: true,
        createdAt: today,
      },
    ],
    jewelryTxns: [],
    waxTrees: seedWaxTrees(today),
    ghatLots: [],
    ghatBags: [],
    ghatMoves: [],
    stamps: [],
    alloys: [],
    labourRates: [],
    meltRanges: [],
    jobMasters: [],
    jobItemRules: [],
    jobTransferRules: [],
    jobCards: [],
    jobTxns: [],
    prodLots: [],
    waxFeeds: [],
    kachiEntries: [],
    metalIssues: [],
    bagLossBooks: [],
    metalStockPosts: [],
    accountParties: [],
    accountVouchers: [],
    wageRecoveries: [],
    stockItems: [],
    stockTags: [],
    stockDesigns: [],
    pendingSaudas: [],
    bullionEntries: [],
    tradeMembers: [],
    customerOrders: [],
    wholesaleMoves: [],
    retailSales: [],
    gstDocs: [],
    billingVouchers: [],
    stampAccounts: [],
    girviPledges: [],
    girviMovements: [],
    kittyPlans: [],
    kittyAccounts: [],
    kittyInstallments: [],
    accountGroups: [],
    billSundries: [],
    itemClasses: [],
    openingStocks: [],
    orderRemarks: [],
    ownerRuns: [],
    reportSaves: [],
    mailRequirements: [],
    mobileTransfers: [],
    bankLinks: [],
    bankStatements: [],
    onlinePayments: [],
    dataCompares: [],
    transferFiles: [],
    billwiseRows: [],
    duplicateStudded: [],
    dataIds: [],
    girviRemarks: [],
    bullionNames: [],
    naamJamas: [],
    repairJobs: [],
    stockTransfers: [],
    physicalCounts: [],
    girviVillages: [],
    girviItems: [],
    memberCards: [],
    holidays: [],
    salarySheets: [],
    voucherSeries: [],
    sites: [],
    interestPosts: [],
    tagPrints: [],
    saleReturns: [],
    rfidFeeds: [],
    expenseVouchers: [],
    hallmarkCerts: [],
    purchaseReturns: [],
    cashSales: [],
    estimates: [],
    oldGoldExchanges: [],
    subAccounts: [],
    subAccountEntries: [],
    partyRates: [],
    cheques: [],
    bankReconciles: [],
    diamondMasters: [],
    diamondLots: [],
    approvalStocks: [],
    stockJournals: [],
    girviTransfers: [],
    hindiDates: [],
    girviLosses: [],
    onlineKittyGroups: [],
    onlineKittyMembers: [],
    onlineKittyPays: [],
    badlaEntries: [],
    mcxSaudas: [],
    mcxClearings: [],
    dailyBhavs: [],
    dailySheets: [],
    gstrSnapshots: [],
    taxDeductions: [],
    statementRuns: [],
    dayCloses: [],
    yearCloses: [],
    backupFiles: [],
    reminders: [],
    todoItems: [],
    catalogueGroups: [],
    catalogueItems: [],
    currencies: [],
    currencyBooks: [],
    stockMasters: [],
    boxTagMoves: [],
    clarityRates: [],
    rapaportRates: [],
    dailyStockMoves: [],
    tagDayCloses: [],
    tagHistories: [],
    partyBalances: [
      { id: uid("pb"), name: "A- NR. JEWELLER", category: "SUNDRY DEBTORS", mobile: "9811100001", amountDue: 158491, metalDue: 245.2 },
      { id: uid("pb"), name: "R- RATAN LAL JEWELLER", category: "SUNDRY DEBTORS", subCategory: "Retail Customer", mobile: "9811100002", amountDue: 13903896, metalDue: 1820.5 },
      { id: uid("pb"), name: "MP SO", category: "SUNDRY DEBTORS", amountDue: 545665, metalDue: 88.4 },
      { id: uid("pb"), name: "R- AKASH JI", category: "SUNDRY CREDITORS", mobile: "9811100010", amountDue: 8183709, metalDue: -5457.3 },
      { id: uid("pb"), name: "SH- RAJMAHAL", category: "SUNDRY CREDITORS", amountDue: 2204500, metalDue: -29.54 },
      { id: uid("pb"), name: "Jobwork Partner A", category: "JOBWORKER", amountDue: 0, metalDue: -412.8 },
    ],
  };

  // Assign pipeline stages from department (Avyanna 7-stage map) + seed QC / metal ledger
  const deptMap = new Map(seed.departments.map((d) => [d.id, d.name]));
  seed.bags = seed.bags.map((b) => ({
    ...b,
    pipelineStage: b.pipelineStage && b.pipelineStage !== "cad_wax"
      ? b.pipelineStage
      : stageFromDeptName(deptMap.get(b.departmentId) || ""),
  }));
  // Force variety across stages for dashboard/kanban demo
  const stageCycle: PipelineStage[] = [
    "cad_wax",
    "cad_wax",
    "tree_casting",
    "filing",
    "diamond_setting",
    "diamond_setting",
    "diamond_setting",
    "polish_rhodium",
    "polish_rhodium",
    "qc_hallmark",
    "qc_hallmark",
    "vault_inward",
  ];
  seed.bags = seed.bags.map((b, i) => ({ ...b, pipelineStage: stageCycle[i % stageCycle.length] }));

  const b0 = seed.bags[0];
  const bDia = seed.bags.find((b) => b.pipelineStage === "diamond_setting") || seed.bags[4];
  seed.qcCheckpoints = [
    {
      id: uid("qc"),
      bagId: bDia.id,
      bagNo: bDia.bagNo,
      stage: "qc_hallmark",
      result: "pending",
      checklist: [
        { item: "Dimensions vs style", ok: true },
        { item: "Stone setting secure", ok: true },
        { item: "Finish / polish", ok: false },
        { item: "Hallmark / stamp", ok: false },
        { item: "Weight tolerance", ok: true },
        { item: "Packaging ready", ok: false },
      ],
      notes: "Awaiting final polish sign-off",
      at: new Date().toISOString(),
      userId: uOwner,
      userName: "Asha Owner",
    },
    {
      id: uid("qc"),
      bagId: seed.bags[seed.bags.length - 1].id,
      bagNo: seed.bags[seed.bags.length - 1].bagNo,
      stage: "qc_hallmark",
      result: "pass",
      checklist: [
        { item: "Dimensions vs style", ok: true },
        { item: "Stone setting secure", ok: true },
        { item: "Finish / polish", ok: true },
        { item: "Hallmark / stamp", ok: true },
        { item: "Weight tolerance", ok: true },
        { item: "Packaging ready", ok: true },
      ],
      notes: "Ready for vault",
      at: new Date().toISOString(),
      userId: uOwner,
      userName: "Asha Owner",
    },
  ];
  seed.karigarMetalLedger = [
    {
      id: uid("km"),
      employeeId: emp1,
      employeeName: "W-POORANMAL JEWELL",
      bagId: b0.id,
      bagNo: b0.bagNo,
      kind: "issue",
      metal: "G14K",
      grams: b0.grossWt,
      pureGrams: b0.pureWt,
      at: new Date().toISOString(),
      note: "Issued for CAD/wax",
    },
    {
      id: uid("km"),
      employeeId: emp3,
      employeeName: "SUBOJIT",
      bagId: seed.bags[7]?.id,
      bagNo: seed.bags[7]?.bagNo,
      kind: "loss",
      metal: "G14K",
      grams: 0.18,
      pureGrams: 0.105,
      at: new Date().toISOString(),
      note: "Filing loss within tolerance",
    },
    {
      id: uid("km"),
      employeeId: emp4,
      employeeName: "VISHWAJEET DAS",
      kind: "recovery",
      metal: "G14K",
      grams: 1.1,
      pureGrams: 0.64,
      at: new Date().toISOString(),
      note: "Dust recovery PRE POL",
    },
  ];

  const mfgSelf = seed.manufacturers.find((m) => m.self) || seed.manufacturers[0];
  seed.bagTypeDeptMaps = [
    { id: uid("bd"), bagTypeId: btOrder, manufacturerId: mfgSelf.id, departmentId: depCad },
    { id: uid("bd"), bagTypeId: btRepair, manufacturerId: mfgSelf.id, departmentId: depSetting },
  ];
  if (seed.rejectionReasons[0]) {
    seed.rejectionAllocations = [
      {
        id: uid("ra"),
        rejectionReasonId: seed.rejectionReasons[0].id,
        manufacturerId: mfgSelf.id,
        departmentId: depDia,
      },
    ];
  }
  // Tree bag: first bag is master, second is child
  if (seed.bags[0] && seed.bags[1]) {
    seed.bags[0] = {
      ...seed.bags[0],
      isMaster: true,
      manufacturerId: mfgSelf.id,
      shapes: [
        { shape: "Round", pcs: 60, wt: 7.2 },
        { shape: "Marquise", pcs: 34, wt: 4.38 },
      ],
    };
    seed.bags[1] = {
      ...seed.bags[1],
      parentBagId: seed.bags[0].id,
      manufacturerId: mfgSelf.id,
      shapes: [{ shape: "Round", pcs: 42, wt: 3.2 }],
    };
  }
  seed.workerAttendance = [
    {
      id: uid("wa"),
      employeeId: emp1,
      employeeName: "W-POORANMAL JEWELL",
      departmentId: depCad,
      date: today,
      inAt: new Date().toISOString(),
      present: true,
      note: "On floor",
    },
  ];
  seed.materialRequisitions = [
    {
      id: uid("rq"),
      number: "REQ-001",
      departmentId: depDia,
      bagId: seed.bags[4]?.id,
      bagNo: seed.bags[4]?.bagNo,
      lotId: seed.materialLots[1]?.id,
      materialName: "Melee diamonds",
      qty: 40,
      weight: 1.8,
      status: "pending",
      requestedAt: today,
      note: "For setting",
    },
  ];
  seed.recoveryTxns = [
    {
      id: uid("rc"),
      departmentId: depPolish,
      dustCollectorTypeId: seed.dustCollectorTypes[0]?.id,
      grams: 2.4,
      pureGrams: 1.4,
      at: new Date().toISOString(),
      note: "Daily recovery",
      userId: uOwner,
    },
  ];
  seed.metalVouchers = [
    {
      id: uid("mv"),
      number: "MV-001",
      type: "issue",
      partyName: "W-POORANMAL JEWELL",
      metal: "G14K",
      grossWt: b0.grossWt,
      pureWt: b0.pureWt,
      amount: round2(b0.pureWt * 5430),
      bagId: b0.id,
      bagNo: b0.bagNo,
      employeeId: emp1,
      note: "Metal issue to CAD",
      at: new Date().toISOString(),
      userId: uOwner,
      userName: "Asha Owner",
    },
  ];
  seed.purchaseOrders = seed.purchaseOrders.map((po) => ({
    ...po,
    manufacturerId: po.manufacturerId || mfgSelf.id,
  }));
  if (seed.materialLots[0]) seed.materialLots[0].slab = "SLAB-A1";
  if (seed.materialLots[1]) seed.materialLots[1].slab = "SLAB-D2";
  return seed;
}

/** Fix botched supplier placeholder from builder — recreate clean seed suppliers */
export function normalizeSeed(data: StoreData): StoreData {
  if (!data.suppliers?.length || data.suppliers[0]?.name === "placeholder") {
    const sid = uid("su");
    data.suppliers = [
      { id: sid, name: "Mathura Bullion House", phone: "9011100001", gstin: "09BBBBB1111B1Z5", city: "Mathura", notes: "Primary gold supplier" },
      { id: uid("su"), name: "Agra Silver Works", phone: "9011100002", city: "Agra", notes: "925 silver" },
    ];
    data.inventory = data.inventory.map((it, idx) => (idx === 0 ? { ...it, supplierId: sid } : it));
  }
  // Fix girvi voucher loanId if seed mismatch
  if (data.girvi[0] && data.girviVouchers[0]?.loanId === "pending") {
    data.girviVouchers[0].loanId = data.girvi[0].id;
  }
  data.customers = data.customers.map((c) => ({
    ...c,
    pricing: c.pricing || {},
  }));
  data.inventory = data.inventory.map((it) => ({
    ...it,
    fineWeight: it.fineWeight || fineFrom(it.netWeight, it.purity),
    polishCharge: it.polishCharge ?? 0,
    tagHistory: it.tagHistory || [],
  }));
  data.karigars = data.karigars.map((k) => ({
    ...k,
    goldBalanceGrams: k.goldBalanceGrams ?? 0,
  }));
  data.users = data.users.map((u) => ({
    ...u,
    permissions: u.permissions || [],
  }));
  data.mainMasters = normalizeMainMasters(data.mainMasters);
  if (!data.mainMastersStockSynced) {
    const mm = data.mainMasters;
    mm.metalQualities = mm.metalQualities.map((q) => {
      const item = (data.stockItems || []).find((i) => qualityForStamp(mm, i.stamp)?.id === q.id && i.purity > 0 && i.purity <= 100);
      return item ? { ...q, clarityPct: item.purity, eximClarityPct: item.purity } : q;
    });
    data.mainMastersStockSynced = true;
  }
  data.settings = {
    ...data.settings,
    loyaltyEarnPer100: data.settings.loyaltyEarnPer100 ?? 1,
    loyaltyRedeemValue: data.settings.loyaltyRedeemValue ?? 1,
    insuranceDefaultPercent: data.settings.insuranceDefaultPercent ?? 0.5,
    edition: data.settings.edition ?? "retail",
    currentUserId: data.settings.currentUserId || (data.settings.orgSetupComplete === false ? "" : data.users[0]?.id || ""),
  };
  data.girviVouchers = data.girviVouchers || [];
  data.auditLog = data.auditLog || [];
  data.otpChallenges = data.otpChallenges || [];
  data.suppliers = data.suppliers || [];
  data.purchaseInbox = data.purchaseInbox || [];
  data.quotations = data.quotations || [];
  data.wholesaleEntries = data.wholesaleEntries || [];
  data.departments = data.departments || [];
  data.designs = data.designs || [];
  data.mfgOrders = data.mfgOrders || [];
  data.waxLogs = data.waxLogs || [];
  data.weightTrials = data.weightTrials || [];
  data.attendance = data.attendance || [];
  data.payroll = data.payroll || [];
  data.messages = data.messages || [];
  if (data.messages.length > 5000) data.messages.length = 5000;
  data.leads = data.leads || [];
  data.bullionDeals = data.bullionDeals || [];
  data.rfidScans = data.rfidScans || [];
  data.purchaseOrders = data.purchaseOrders || [];
  data.bags = data.bags || [];
  data.bagMovements = data.bagMovements || [];
  data.materialLots = data.materialLots || [];
  data.materialTxns = data.materialTxns || [];
  data.dustLogs = data.dustLogs || [];
  data.processes = data.processes || [];
  data.routings = data.routings || [];
  data.bagTypes = data.bagTypes || [];
  data.rejectionReasons = data.rejectionReasons || [];
  data.mfgEmployees = data.mfgEmployees || [];
  data.qcCheckpoints = data.qcCheckpoints || [];
  data.karigarMetalLedger = data.karigarMetalLedger || [];
  data.styleMasters = data.styleMasters || [];
  data.manufacturers = data.manufacturers || [];
  data.dustCollectorTypes = data.dustCollectorTypes || [];
  data.rejectionAllocations = data.rejectionAllocations || [];
  data.bagTypeDeptMaps = data.bagTypeDeptMaps || [];
  data.workerAttendance = data.workerAttendance || [];
  data.materialRequisitions = data.materialRequisitions || [];
  data.recoveryTxns = data.recoveryTxns || [];
  data.stockReconciliations = data.stockReconciliations || [];
  data.metalVouchers = data.metalVouchers || [];
  data.jewelryPieces = data.jewelryPieces || [];
  data.jewelryTxns = data.jewelryTxns || [];
  data.partyBalances = data.partyBalances || [];
  data.waxTrees = data.waxTrees || [];
  ensureProduction(data);
  ensureAccounts(data);
  ensureStock(data);
  ensureTrade(data);
  ensureBooks(data);
  ensureCompletion(data);
  const blankShop = data.settings.orgBlank === true;
  if (!blankShop && !data.waxTrees.length) data.waxTrees = seedWaxTrees(todayISO());
  ensureFloorDepartments(data);
  const ghatFresh = !Array.isArray(data.ghatBags);
  data.ghatLots = data.ghatLots || [];
  data.ghatBags = data.ghatBags || [];
  data.ghatMoves = data.ghatMoves || [];
  syncLotsFromCastings(data);
  if (!blankShop && (ghatFresh || data.ghatBags.length === 0)) seedGhatDemo(data);
  data.schemeEnrollments = data.schemeEnrollments.map((e) => ({
    ...e,
    payments: e.payments || [],
  }));
  data.orders = data.orders.map((o) => ({ ...o, alertSent: o.alertSent ?? false }));
  data.girvi = data.girvi.map((g) => ({
    ...g,
    items: g.items || [],
    branchId: g.branchId || data.branches[0]?.id,
    calendarMode: g.calendarMode || "english",
    receiptNo: g.receiptNo || `GV-${g.id.slice(-4)}`,
    interestPaid: g.interestPaid || 0,
  }));
  data.purchaseOrders = data.purchaseOrders.map((po) => ({
    ...po,
    lines: (po.lines || []).map((ln) => ({
      ...ln,
      diamond: ln.diamond || { pcs: 0, wt: 0, amount: 0 },
      clientDiamond: ln.clientDiamond || { pcs: 0, wt: 0, amount: 0 },
      metalWeights: ln.metalWeights || {
        tagWt: 0,
        grossWt: 0,
        netWt: 0,
        netWtB: 0,
        netWtNb: 0,
        pureWt: 0,
        pureWtB: 0,
        lossWt: 0,
        pureLoss: 0,
      },
    })),
    documents: po.documents || [],
  }));
  const deptNames = new Map(data.departments.map((d) => [d.id, d.name]));
  data.bags = data.bags.map((b) => {
    const pure = b.pureWt ?? 0;
    const dia = b.diaWt ?? 0;
    const metalCost = b.metalCost ?? round2(pure * 5430);
    const stoneCost = b.stoneCost ?? round2(dia * 48000);
    const labourCost = b.labourCost ?? 2800;
    return {
      ...b,
      repairing: b.repairing ?? b.status === "repair",
      unacknowledged: b.unacknowledged ?? false,
      watchList: b.watchList ?? false,
      notes: b.notes || "",
      employeeName: b.employeeName || "",
      stampInstruction: b.stampInstruction || "ORDER",
      lastProcessDays: b.lastProcessDays ?? 0,
      pipelineStage: b.pipelineStage || stageFromDeptName(deptNames.get(b.departmentId) || ""),
      metalCost,
      stoneCost,
      labourCost,
      estimatedCost: b.estimatedCost ?? round2(metalCost + stoneCost + labourCost),
    };
  });
  return data;
}

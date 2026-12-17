/** Wax-tree casting calculator: wax → metal → fine + alloy, with mixed leftover stem */

import { round2 } from "./money";

export const METAL_OPTIONS: {
  code: string;
  label: string;
  /** metal grams per 1 g wax (density factor) */
  factor: number;
  /** fine portion 0–1 (e.g. 14K ≈ 0.585) */
  fineRatio: number;
  family: "gold" | "silver";
}[] = [
  { code: "G14K", label: "Gold 14K (585)", factor: 13.5, fineRatio: 0.585, family: "gold" },
  { code: "G18K", label: "Gold 18K (750)", factor: 15.5, fineRatio: 0.75, family: "gold" },
  { code: "G22K", label: "Gold 22K (916)", factor: 17.5, fineRatio: 0.916, family: "gold" },
  { code: "G24K", label: "Gold 24K (999)", factor: 19.3, fineRatio: 0.999, family: "gold" },
  { code: "SILVER", label: "Silver 925", factor: 10.5, fineRatio: 0.925, family: "silver" },
];

/** One piece / lot of leftover stem or scrap (may differ in karat) */
export type LeftoverLot = {
  id: string;
  weightG: number;
  /**
   * Metal of this leftover:
   * - preset code (G14K…)
   * - "SAME" = same as target pour
   * - "CUSTOM" = use customPurity / customTouch
   */
  metalCode: string;
  /** When CUSTOM: purity 0–1. Ignored if customTouch > 0. */
  customPurity: number;
  /** When CUSTOM: touch like 585 / 750 / 916 (preferred shop input) */
  customTouch: number;
  note: string;
};

export const COLOUR_OPTIONS = ["YELLOW", "WHITE", "ROSE", "GREEN", "TWO TONE"] as const;

export type SimpleWaxInput = {
  name: string;
  date: string;
  item: string;
  quantity: number;
  colour: string;
  partyName: string;
  bagQty: number;
  /** Total wax weight of the tree / patterns (g) */
  waxWeightG: number;
  metalCode: string;
  /** Override density factor; 0 = use metal default */
  factorOverride: number;
  /** Extra casting loss % on top of wax→metal (for req. metal) */
  lossPct: number;
  /**
   * How to use leftover when karat differs from target:
   * - balance: use as much leftover as purity allows, then fine+alloy
   * - weight: use leftover by weight first, then correct fine/alloy (may warn over-karat)
   */
  leftoverMode: "balance" | "weight";
  leftovers: LeftoverLot[];
  /** Manual issue overrides — use -1 or leave calc; page uses nullish with calc */
  issueScrapG: number;
  issuePureG: number;
  issueAlloyG: number;
  issueDmWtG: number;
  receiveGhatG: number;
  receiveScrapG: number;
  receiveDustG: number;
  dmMissing: number;
  note: string;
};

export type SimpleWaxResult = {
  factor: number;
  fineRatio: number;
  targetTouch: number;
  metalForWaxG: number;
  metalWithLossG: number;
  /** Total leftover available (all lots) */
  leftoverAvailableG: number;
  leftoverAvailableFineG: number;
  leftoverUsedG: number;
  leftoverUsedFineG: number;
  leftoverSurplusG: number;
  /** Average purity of leftover used (0–1) */
  leftoverUsedPurity: number;
  metalToAddG: number;
  fineNeededG: number;
  alloyNeededG: number;
  /** Fine already coming from leftover into the pour */
  fineFromLeftoverG: number;
  /** Target fine in final pour */
  targetFineG: number;
  /** Expected final touch after mix (may differ if mode=weight + rich scrap) */
  expectedTouch: number;
  /** Req. metal (= metalWithLossG) */
  reqMetalG: number;
  /** Issue column (after overrides) */
  issueScrapG: number;
  issuePureG: number;
  issueAlloyG: number;
  issueDmWtG: number;
  issueTotalG: number;
  receiveGhatG: number;
  receiveScrapG: number;
  receiveDustG: number;
  receiveTotalG: number;
  castingLossG: number;
  pcsPerWt: number;
  warnings: string[];
};

export function metalOption(code: string) {
  return METAL_OPTIONS.find((m) => m.code === code) || METAL_OPTIONS[0];
}

export function newLeftoverLot(partial?: Partial<LeftoverLot>): LeftoverLot {
  return {
    id: `ll-${Math.random().toString(36).slice(2, 9)}`,
    weightG: 0,
    metalCode: "SAME",
    customPurity: 0,
    customTouch: 0,
    note: "",
    ...partial,
  };
}

/** Resolve lot purity against target pour */
export function lotPurity(lot: LeftoverLot, targetFineRatio: number): number {
  if (lot.metalCode === "SAME") return targetFineRatio;
  if (lot.metalCode === "CUSTOM") {
    if (lot.customTouch > 0) return Math.min(1, Math.max(0, lot.customTouch / 1000));
    if (lot.customPurity > 0) return Math.min(1, Math.max(0, lot.customPurity));
    return targetFineRatio;
  }
  return metalOption(lot.metalCode).fineRatio;
}

export function lotFamily(lot: LeftoverLot, targetCode: string): "gold" | "silver" {
  if (lot.metalCode === "SAME") return metalOption(targetCode).family;
  if (lot.metalCode === "CUSTOM") return metalOption(targetCode).family;
  return metalOption(lot.metalCode).family;
}

function touchOf(purity: number) {
  return Math.round(purity * 1000);
}

export function calculateSimpleWax(input: SimpleWaxInput): SimpleWaxResult {
  const opt = metalOption(input.metalCode);
  const factor = input.factorOverride > 0 ? input.factorOverride : opt.factor;
  const fineRatio = opt.fineRatio;
  const wax = Math.max(0, Number(input.waxWeightG) || 0);
  const lossF = 1 + Math.max(0, Number(input.lossPct) || 0) / 100;
  const mode = input.leftoverMode === "weight" ? "weight" : "balance";
  const warnings: string[] = [];

  const metalForWaxG = round2(wax * factor);
  const metalWithLossG = round2(metalForWaxG * lossF);
  const targetFineG = round2(metalWithLossG * fineRatio);

  const lots = (input.leftovers || []).filter((l) => (Number(l.weightG) || 0) > 0);
  const leftoverAvailableG = round2(lots.reduce((s, l) => s + Math.max(0, Number(l.weightG) || 0), 0));
  const leftoverAvailableFineG = round2(
    lots.reduce((s, l) => {
      const w = Math.max(0, Number(l.weightG) || 0);
      return s + w * lotPurity(l, fineRatio);
    }, 0),
  );

  for (const lot of lots) {
    if (lotFamily(lot, input.metalCode) !== opt.family) {
      warnings.push(
        `Leftover lot (${lot.metalCode === "CUSTOM" ? "custom" : lot.metalCode}) is a different metal family than target ${opt.label}.`,
      );
    }
  }

  if (wax <= 0) warnings.push("Wax weight is 0 — enter wax wt to get req. metal.");
  if (metalWithLossG <= 0) {
    const r = emptyResult(factor, fineRatio, warnings);
    r.issueDmWtG = round2(Math.max(0, Number(input.issueDmWtG) || 0));
    r.receiveGhatG = round2(Math.max(0, Number(input.receiveGhatG) || 0));
    r.receiveScrapG = round2(Math.max(0, Number(input.receiveScrapG) || 0));
    r.receiveDustG = round2(Math.max(0, Number(input.receiveDustG) || 0));
    r.receiveTotalG = round2(r.receiveGhatG + r.receiveScrapG + r.receiveDustG);
    return r;
  }

  // Expand lots into consumable units (preserve order)
  type Unit = { weightG: number; fineG: number; purity: number };
  const units: Unit[] = lots.map((l) => {
    const w = Math.max(0, Number(l.weightG) || 0);
    const p = lotPurity(l, fineRatio);
    return { weightG: w, fineG: w * p, purity: p };
  });

  let leftoverUsedG = 0;
  let leftoverUsedFineG = 0;

  if (mode === "weight") {
    // Use leftover by weight up to need; purity corrected afterward (may overshoot karat)
    let remain = metalWithLossG;
    for (const u of units) {
      if (remain <= 0) break;
      const take = Math.min(u.weightG, remain);
      const ratio = u.weightG > 0 ? take / u.weightG : 0;
      leftoverUsedG += take;
      leftoverUsedFineG += u.fineG * ratio;
      remain -= take;
    }
  } else {
    // Purity-aware: never pull more fine from leftover than the pour needs
    let remainWt = metalWithLossG;
    let remainFine = targetFineG;
    for (const u of units) {
      if (remainWt <= 0 || remainFine <= 0) break;
      let take = Math.min(u.weightG, remainWt);
      if (u.purity > fineRatio + 1e-9) {
        // Richer scrap: limit so fine from this lot ≤ remaining fine budget
        const maxByFine = u.purity > 0 ? remainFine / u.purity : take;
        take = Math.min(take, maxByFine);
      }
      if (take <= 0) continue;
      const ratio = u.weightG > 0 ? take / u.weightG : 0;
      leftoverUsedG += take;
      leftoverUsedFineG += u.fineG * ratio;
      remainWt -= take;
      remainFine -= u.fineG * ratio;
    }
  }

  leftoverUsedG = round2(leftoverUsedG);
  leftoverUsedFineG = round2(leftoverUsedFineG);
  const leftoverSurplusG = round2(Math.max(0, leftoverAvailableG - leftoverUsedG));
  const leftoverUsedPurity = leftoverUsedG > 0 ? leftoverUsedFineG / leftoverUsedG : 0;

  const metalToAddG = round2(Math.max(0, metalWithLossG - leftoverUsedG));
  let fineNeededG = round2(Math.max(0, targetFineG - leftoverUsedFineG));
  let alloyNeededG = round2(metalToAddG - fineNeededG);

  // Edge: weight mode with rich leftover can make alloy negative (over-fine)
  if (alloyNeededG < -0.005) {
    const excessFine = round2(-alloyNeededG);
    warnings.push(
      `Leftover is richer than ${opt.label}. Mix would be ~${touchOf((leftoverUsedFineG + fineNeededG) / metalWithLossG)} touch unless you dilute. Excess fine ≈ ${excessFine} g — add alloy or use less leftover.`,
    );
    // Dilute suggestion: need extra alloy to bring purity down (beyond metalToAdd)
    // Keep fineNeeded at 0 and report alloy as metalToAdd (user must decide to dilute more)
    fineNeededG = 0;
    alloyNeededG = round2(Math.max(0, metalToAddG));
  } else if (alloyNeededG < 0) {
    alloyNeededG = 0;
  }

  // If balance mode left unused richer scrap, explain
  if (mode === "balance" && leftoverSurplusG > 0.05) {
    const avgAvail = leftoverAvailableG > 0 ? leftoverAvailableFineG / leftoverAvailableG : 0;
    if (avgAvail > fineRatio + 0.01) {
      warnings.push(
        `Richer leftover limited by purity: used ${leftoverUsedG} g of ${leftoverAvailableG} g. Rest (${leftoverSurplusG} g) kept aside so pour stays ${touchOf(fineRatio)}.`,
      );
    }
  }

  if (leftoverUsedG > 0 && Math.abs(leftoverUsedPurity - fineRatio) > 0.02) {
    // informational — not always a problem
  }

  const finalFine = leftoverUsedFineG + fineNeededG;
  const finalWt = leftoverUsedG + metalToAddG;
  const expectedTouch = finalWt > 0 ? touchOf(finalFine / finalWt) : touchOf(fineRatio);

  if (mode === "weight" && expectedTouch > touchOf(fineRatio) + 2) {
    warnings.push(`Expected pour touch ~${expectedTouch} (target ${touchOf(fineRatio)}). Switch to “balance” mode or add alloy to dilute.`);
  }

  // Issue column — allow manual override when > 0 or explicitly set via negative sentinel skip:
  // page passes calculated defaults; if user typed values on input.issue*, prefer those when >= 0 and "locked"
  // Simpler: if input.issueScrapG >= 0 use it only when input has useIssueOverride — actually page stores
  // overrides as -1 meaning "auto". Positive/zero means manual.
  const autoScrap = leftoverUsedG;
  const autoPure = fineNeededG;
  const autoAlloy = alloyNeededG;
  const issueScrapG = input.issueScrapG >= 0 ? round2(input.issueScrapG) : autoScrap;
  const issuePureG = input.issuePureG >= 0 ? round2(input.issuePureG) : autoPure;
  const issueAlloyG = input.issueAlloyG >= 0 ? round2(input.issueAlloyG) : autoAlloy;
  const issueDmWtG = round2(Math.max(0, Number(input.issueDmWtG) || 0));
  const issueTotalG = round2(issueScrapG + issuePureG + issueAlloyG + issueDmWtG);

  const receiveGhatG = round2(Math.max(0, Number(input.receiveGhatG) || 0));
  const receiveScrapG = round2(Math.max(0, Number(input.receiveScrapG) || 0));
  const receiveDustG = round2(Math.max(0, Number(input.receiveDustG) || 0));
  const receiveTotalG = round2(receiveGhatG + receiveScrapG + receiveDustG);
  const castingLossG = round2(Math.max(0, issueTotalG - receiveTotalG));
  const qty = Math.max(0, Number(input.quantity) || 0);
  const pcsPerWt = receiveGhatG > 0 && qty > 0 ? round2(qty / receiveGhatG) : 0;

  if (receiveTotalG > 0 && castingLossG > issueTotalG * 0.05) {
    warnings.push(`Casting loss ${castingLossG} g is high vs issue ${issueTotalG} g.`);
  }

  return {
    factor: round2(factor * 100) / 100,
    fineRatio,
    targetTouch: touchOf(fineRatio),
    metalForWaxG,
    metalWithLossG,
    leftoverAvailableG,
    leftoverAvailableFineG: round2(leftoverAvailableFineG),
    leftoverUsedG,
    leftoverUsedFineG,
    leftoverSurplusG,
    leftoverUsedPurity: round2(leftoverUsedPurity * 1000) / 1000,
    metalToAddG,
    fineNeededG,
    alloyNeededG,
    fineFromLeftoverG: leftoverUsedFineG,
    targetFineG,
    expectedTouch,
    reqMetalG: metalWithLossG,
    issueScrapG,
    issuePureG,
    issueAlloyG,
    issueDmWtG,
    issueTotalG,
    receiveGhatG,
    receiveScrapG,
    receiveDustG,
    receiveTotalG,
    castingLossG,
    pcsPerWt,
    warnings,
  };
}

function emptyResult(factor: number, fineRatio: number, warnings: string[]): SimpleWaxResult {
  return {
    factor: round2(factor * 100) / 100,
    fineRatio,
    targetTouch: touchOf(fineRatio),
    metalForWaxG: 0,
    metalWithLossG: 0,
    leftoverAvailableG: 0,
    leftoverAvailableFineG: 0,
    leftoverUsedG: 0,
    leftoverUsedFineG: 0,
    leftoverSurplusG: 0,
    leftoverUsedPurity: 0,
    metalToAddG: 0,
    fineNeededG: 0,
    alloyNeededG: 0,
    fineFromLeftoverG: 0,
    targetFineG: 0,
    expectedTouch: touchOf(fineRatio),
    reqMetalG: 0,
    issueScrapG: 0,
    issuePureG: 0,
    issueAlloyG: 0,
    issueDmWtG: 0,
    issueTotalG: 0,
    receiveGhatG: 0,
    receiveScrapG: 0,
    receiveDustG: 0,
    receiveTotalG: 0,
    castingLossG: 0,
    pcsPerWt: 0,
    warnings,
  };
}

export function defaultSimpleWaxInput(): SimpleWaxInput {
  const today = new Date().toISOString().slice(0, 10);
  return {
    name: "",
    date: today,
    item: "",
    quantity: 0,
    colour: "YELLOW",
    partyName: "",
    bagQty: 0,
    waxWeightG: 0,
    metalCode: "G14K",
    factorOverride: 0,
    lossPct: 0,
    leftoverMode: "balance",
    leftovers: [newLeftoverLot({ weightG: 0, metalCode: "SAME", note: "" })],
    issueScrapG: -1,
    issuePureG: -1,
    issueAlloyG: -1,
    issueDmWtG: 0,
    receiveGhatG: 0,
    receiveScrapG: 0,
    receiveDustG: 0,
    dmMissing: 0,
    note: "",
  };
}

/** Back-compat aliases */
export const METAL_DENSITY = Object.fromEntries(
  METAL_OPTIONS.map((m) => [m.code, { label: m.label, density: m.factor, karatHint: String(Math.round(m.fineRatio * 1000)) }]),
);
export const calculateWaxTree = (input: SimpleWaxInput) => calculateSimpleWax(input);
export const defaultWaxTreeInput = defaultSimpleWaxInput;
export const metalFromWax = (waxG: number, metalCode: string) => round2(waxG * metalOption(metalCode).factor);
export const waxFromMetal = (metalG: number, metalCode: string) => round2(metalG / metalOption(metalCode).factor);

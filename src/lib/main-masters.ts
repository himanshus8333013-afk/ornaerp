import { round2, uid } from "./money";
import type { StoreData, StyleMaster } from "./types";

export type CategoryGroupMaster = {
  id: string;
  code: string;
  name: string;
  alias: string;
};

export type CategoryMaster = {
  id: string;
  groupNo: number;
  categoryGroupId: string;
  code: string;
  name: string;
  alias: string;
  unit: "Pcs" | "Pair" | "Set";
  bagQty: number;
  excludeFromLabourChart: boolean;
};

export type SubCategoryMaster = {
  id: string;
  groupNo: number;
  categoryId: string;
  code: string;
  name: string;
  alias: string;
};

export type CollectionGroupMaster = {
  id: string;
  code: string;
  name: string;
  notAllowDuplicate: boolean;
  categoryIds: string[];
};

export type CollectionMaster = {
  id: string;
  collectionGroupId: string;
  code: string;
  name: string;
  alias: string;
};

export type ItemSizeMaster = {
  id: string;
  code: string;
  name: string;
  alias: string;
  country: string;
  showInPos: boolean;
  categoryIds: string[];
};

export type SimpleCodeMaster = {
  id: string;
  code: string;
  name: string;
  alias: string;
  /** Picture of the shape as a data URL. Only metal and stone shapes keep one. */
  image?: string;
};

export type MetalSettingMaster = {
  id: string;
  settingGroupId: string;
  code: string;
  name: string;
  alias: string;
  /** Labour charged per gram of metal set this way */
  ratePerGram: number;
};

export type CurrencyMaster = {
  id: string;
  code: string;
  name: string;
  valueDecimal: number;
  currencyValue: number;
  symbol: string;
  valueFormat: string;
  smallUnit: string;
  decimalRate: number;
  decimalAmt: number;
  jewelDecimalRate: number;
  jewelDecimalAmt: number;
  operationWithBase: "*" | "/";
  baseCurrency: boolean;
  amountInMillion: boolean;
  exportBase: boolean;
  maintainExchange: boolean;
};

export type RawMaterialType =
  | "Diamond"
  | "Client Diamond"
  | "Cubic Zirconia(Cz)"
  | "Stone(Color Stone)"
  | "Metal"
  | "Other Material"
  | "X-Charges";

export type RawFormulaMode = "Rate*Weight" | "Rate*Pc" | "Fixed";
export type MinusRule = "Allow" | "Warn" | "Block";

export type RawMaterialMaster = {
  id: string;
  rawType: RawMaterialType;
  code: string;
  name: string;
  alias: string;
  materialGroup: string;
  fields: {
    pieces: boolean;
    weight: boolean;
    rate: boolean;
    shape: boolean;
    quality: boolean;
    color: boolean;
    size: boolean;
    accessories: boolean;
    description: boolean;
  };
  stockMaintain: boolean;
  weightMinus: MinusRule;
  clientWtMinus: MinusRule;
  pcsMinus: MinusRule;
  decimals: number;
  weightInCarat: boolean;
  considerForSetting: boolean;
  wtRangeWiseRate: boolean;
  considerForMaking: boolean;
  considerForHandling: boolean;
  allowItemWiseFormula: boolean;
  formula: RawFormulaMode;
  makingFormula: RawFormulaMode;
  handlingFormula: RawFormulaMode;
  hsnId: string;
  showInPos: boolean;
  exportFlag: boolean;
  /** Alert on Material lots when open stock falls below these, in the material's own unit. */
  minWeight?: number;
  minPcs?: number;
};

export type MetalQualityMaster = {
  id: string;
  code: string;
  name: string;
  alias: string;
  isBase: boolean;
  clarityPct: number;
  mfgClarityPct: number;
  eximClarityPct: number;
  eximMfgPct: number;
  waxDensity: number;
  defaultAlias: boolean;
  excludeFromLabourChart: boolean;
  showInPos: boolean;
  showInDensityMaster: boolean;
};

export type MetalSizeMaster = {
  id: string;
  groupId: string;
  code: string;
  name: string;
  sizeMm: string;
  defaultWt: number;
};

export type MetalAccessoryMaster = {
  id: string;
  code: string;
  name: string;
};

export type StoneQualityGroupMaster = {
  id: string;
  code: string;
  name: string;
};

export type StoneQualityMaster = {
  id: string;
  qualityGroupId: string;
  code: string;
  name: string;
  alias: string;
  defaultAlias: boolean;
  category: string;
  cut: string;
  color: string;
  clarity: string;
  eximPct: number;
  showInPos: boolean;
  shapeIds: string[];
  rawMaterialIds: string[];
};

export type StoneSizeMaster = {
  id: string;
  groupId: string;
  code: string;
  name: string;
  sizeMm: string;
  pointer: number;
  stockSize: string;
};

export type StoneSettingMaster = {
  id: string;
  gSettingCode: string;
  code: string;
  name: string;
  showIn: string;
  alias: string;
  settingGroupType: string;
  waxSettingFinishing: boolean;
  rawWeights: { rawCode: string; rawName: string; weightage: number }[];
  allShapes: boolean;
  shapeIds: string[];
};

export type BaseMetalCalcMaster = {
  id: string;
  name: string;
  onGrossWt: boolean;
  onNetWt: boolean;
  includedRawCodes: string[];
};

export type MainMastersData = {
  categoryGroups: CategoryGroupMaster[];
  categories: CategoryMaster[];
  subCategories: SubCategoryMaster[];
  collectionGroups: CollectionGroupMaster[];
  collections: CollectionMaster[];
  itemSizes: ItemSizeMaster[];
  brandMasters: SimpleCodeMaster[];
  genderMasters: SimpleCodeMaster[];
  makeTypes: SimpleCodeMaster[];
  stockTypes: SimpleCodeMaster[];
  currencyMasters: CurrencyMaster[];
  rawMaterials: RawMaterialMaster[];
  metalShapes: SimpleCodeMaster[];
  metalQualities: MetalQualityMaster[];
  metalColors: SimpleCodeMaster[];
  metalSizeGroups: SimpleCodeMaster[];
  metalSizes: MetalSizeMaster[];
  settingGroups: SimpleCodeMaster[];
  metalSettings: MetalSettingMaster[];
  metalAccessories: MetalAccessoryMaster[];
  stoneShapes: SimpleCodeMaster[];
  stoneQualityGroups: StoneQualityGroupMaster[];
  stoneQualities: StoneQualityMaster[];
  stoneColors: SimpleCodeMaster[];
  stoneSizeGroups: SimpleCodeMaster[];
  stoneSizes: StoneSizeMaster[];
  stoneSettings: StoneSettingMaster[];
  stoneAccessories: MetalAccessoryMaster[];
  stonePositions: SimpleCodeMaster[];
  baseMetalCalcs: BaseMetalCalcMaster[];
};

export type MainMasterSection = keyof MainMastersData;

export const SECTION_LABELS: Record<MainMasterSection, string> = {
  categoryGroups: "Category group",
  categories: "Category",
  subCategories: "Sub category",
  collectionGroups: "Collection group",
  collections: "Collection",
  itemSizes: "Item size",
  brandMasters: "Brand",
  genderMasters: "Gender",
  makeTypes: "Make type",
  stockTypes: "Stock type",
  currencyMasters: "Currency",
  rawMaterials: "Raw material",
  metalShapes: "Metal shape",
  metalQualities: "Metal quality",
  metalColors: "Metal colour",
  metalSizeGroups: "Metal size group",
  metalSizes: "Metal size",
  settingGroups: "Setting group",
  metalSettings: "Metal setting",
  metalAccessories: "Metal accessory",
  stoneShapes: "Stone shape",
  stoneQualityGroups: "Stone quality group",
  stoneQualities: "Stone quality",
  stoneColors: "Stone colour",
  stoneSizeGroups: "Stone size group",
  stoneSizes: "Stone size",
  stoneSettings: "Stone setting",
  stoneAccessories: "Stone accessory",
  stonePositions: "Stone position",
  baseMetalCalcs: "Base metal calculation",
};

/** One carat is 0.2 gram */
export const CARAT_TO_GRAM = 0.2;

/** Stock item stamps match a Metal Quality by exact code, e.g. stamp "18K" uses the 18K purity. */
export function qualityForStamp(mm: MainMastersData | undefined, stamp: string): MetalQualityMaster | undefined {
  const key = String(stamp || "").trim().toUpperCase();
  if (!mm || !key) return undefined;
  return mm.metalQualities.find((q) => q.code.trim().toUpperCase() === key);
}

/**
 * Match a free-text metal ("G14K", "18K YG", "22K") to a Metal Quality.
 * The longest quality code found inside the text wins, so "G14K" picks 14K.
 */
export function qualityForMetal(mm: MainMastersData | undefined, metal: string): MetalQualityMaster | undefined {
  if (!mm) return undefined;
  const hay = String(metal || "").toUpperCase().replace(/\s+/g, "");
  if (!hay) return undefined;
  const exact = mm.metalQualities.find((q) => q.code.toUpperCase() === hay || q.alias.toUpperCase() === hay);
  if (exact) return exact;
  return [...mm.metalQualities]
    .filter((q) => q.code && hay.includes(q.code.toUpperCase().replace(/\s+/g, "")))
    .sort((a, b) => b.code.length - a.code.length)[0];
}

export const MAIN_MASTER_ACTIONS = new Set([
  "main_master_save",
  "main_master_delete",
  "main_master_move",
  "main_master_import",
]);

/** Largest shape picture accepted, as a data URL length (about 300 KB of image). */
export const MAX_SHAPE_IMAGE = 400_000;

function text(v: unknown) {
  return String(v ?? "").trim();
}

function numVal(v: unknown, fallback = 0) {
  const parsed = Number(v);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function boolVal(v: unknown, fallback = false) {
  if (typeof v === "boolean") return v;
  if (v === "true" || v === "1" || v === 1) return true;
  if (v === "false" || v === "0" || v === 0) return false;
  return fallback;
}

function strArr(v: unknown): string[] {
  return Array.isArray(v) ? [...new Set(v.map((x) => text(x)).filter(Boolean))] : [];
}

export function defaultMainMasters(): MainMastersData {
  return {
    categoryGroups: [
      { id: "cg_bg", code: "BG", name: "DIAMOND BANGLE", alias: "DIAMOND BANGLE" },
      { id: "cg_gr", code: "GR", name: "DIAMOND GENTS RING", alias: "DIAMOND GENTS RING" },
      { id: "cg_lr", code: "LR", name: "DIAMOND LADIES RING", alias: "DIAMOND LADIES RING" },
      { id: "cg_ps", code: "PS", name: "DIAMOND PENDANT SET", alias: "DIAMOND PENDANT SET" },
      { id: "cg_ns", code: "NS", name: "DIAMOND NECKLACE SETS", alias: "DIAMOND NECKLACE SETS" },
      { id: "cg_er", code: "ER", name: "DIAMOND EARRING", alias: "DIAMOND EARRING" },
      { id: "cg_br", code: "BR", name: "DIAMOND BRACELET", alias: "DIAMOND BRACELET" },
      { id: "cg_np", code: "NP", name: "DIAMOND NOSE PIN", alias: "DIAMOND NOSE PIN" },
    ],
    categories: [
      { id: "cat_slr", groupNo: 30, categoryGroupId: "cg_lr", code: "S.LR", name: "DIAMOND SOLITAIRE LADIES RING", alias: "DIAMOND SOLITAIRE LADIES RING", unit: "Pcs", bagQty: 1, excludeFromLabourChart: false },
      { id: "cat_gr", groupNo: 32, categoryGroupId: "cg_gr", code: "GR", name: "DIAMOND GENTS RING", alias: "DIAMOND GENTS RING", unit: "Pcs", bagQty: 1, excludeFromLabourChart: false },
      { id: "cat_ps", groupNo: 36, categoryGroupId: "cg_ps", code: "PS", name: "DIAMOND PENDANT SET", alias: "DIAMOND PENDANT SET", unit: "Set", bagQty: 1, excludeFromLabourChart: false },
      { id: "cat_bg", groupNo: 18, categoryGroupId: "cg_bg", code: "BG", name: "DIAMOND BANGLE", alias: "DIAMOND BANGLE", unit: "Pair", bagQty: 2, excludeFromLabourChart: false },
      { id: "cat_ns", groupNo: 51, categoryGroupId: "cg_ns", code: "NS", name: "DIAMOND NECKLACE SETS", alias: "DIAMOND NECKLACE SETS", unit: "Set", bagQty: 1, excludeFromLabourChart: false },
      { id: "cat_er", groupNo: 64, categoryGroupId: "cg_er", code: "ER", name: "DIAMOND EARRING", alias: "DIAMOND EARRING", unit: "Pair", bagQty: 2, excludeFromLabourChart: false },
    ],
    subCategories: [
      { id: "sub_ner", groupNo: 46, categoryId: "cat_ns", code: "NER", name: "NECKLACE SET EARRING", alias: "NECKLACE SET EARRING" },
      { id: "sub_npt", groupNo: 46, categoryId: "cat_ns", code: "NPT", name: "NECKLACE SET PENDANT", alias: "NECKLACE SET PENDANT" },
      { id: "sub_pt", groupNo: 31, categoryId: "cat_ps", code: "PT", name: "PENDANT SET PENDANT", alias: "PENDANT SET PENDANT" },
      { id: "sub_er", groupNo: 31, categoryId: "cat_ps", code: "ER", name: "PENDANT SET EARRING", alias: "PENDANT SET EARRING" },
    ],
    collectionGroups: [
      { id: "colg_pw", code: "PINK+WHITE", name: "PINK+WHITE", notAllowDuplicate: false, categoryIds: [] },
      { id: "colg_yl", code: "YELLOW", name: "YELLOW", notAllowDuplicate: false, categoryIds: [] },
      { id: "colg_hm", code: "HM", name: "DIAMOND HANDMADE", notAllowDuplicate: false, categoryIds: [] },
    ],
    collections: [
      { id: "col_pw", collectionGroupId: "colg_pw", code: "PINK+WHITE", name: "PINK+WHITE", alias: "PINK+WHITE" },
      { id: "col_yl", collectionGroupId: "colg_yl", code: "YELLOW", name: "YELLOW", alias: "YELLOW" },
    ],
    itemSizes: [
      { id: "isz_6", code: "6", name: "6", alias: "6", country: "IN", showInPos: true, categoryIds: ["cat_slr", "cat_gr"] },
      { id: "isz_8", code: "8", name: "8", alias: "8", country: "IN", showInPos: true, categoryIds: ["cat_slr", "cat_gr"] },
      { id: "isz_10", code: "10", name: "10", alias: "10", country: "IN", showInPos: true, categoryIds: ["cat_slr", "cat_gr"] },
      { id: "isz_12", code: "12", name: "12", alias: "12", country: "IN", showInPos: true, categoryIds: ["cat_slr", "cat_gr"] },
      { id: "isz_14", code: "14", name: "14", alias: "14", country: "IN", showInPos: true, categoryIds: ["cat_slr", "cat_gr"] },
      { id: "isz_16", code: "16", name: "16", alias: "16", country: "IN", showInPos: true, categoryIds: ["cat_bg"] },
    ],
    brandMasters: [
      { id: "br_orna", code: "ORNA", name: "Orna Signature", alias: "Orna" },
    ],
    genderMasters: [
      { id: "gn_f", code: "LADIES", name: "Ladies", alias: "Ladies" },
      { id: "gn_m", code: "GENTS", name: "Gents", alias: "Gents" },
      { id: "gn_u", code: "UNISEX", name: "Unisex", alias: "Unisex" },
    ],
    makeTypes: [
      { id: "mk_cast", code: "CAST", name: "Casting", alias: "Casting" },
      { id: "mk_hm", code: "HM", name: "Handmade", alias: "Handmade" },
    ],
    stockTypes: [
      { id: "st_stock", code: "STOCK", name: "STOCK", alias: "STOCK" },
      { id: "st_order", code: "ORDER", name: "ORDER", alias: "ORDER" },
      { id: "st_sample", code: "SAMPLE", name: "SAMPLE", alias: "SAMPLE" },
    ],
    currencyMasters: [
      {
        id: "cur_inr",
        code: "INR",
        name: "INR",
        valueDecimal: 2,
        currencyValue: 1,
        symbol: "₹",
        valueFormat: "#0.00",
        smallUnit: "Paise",
        decimalRate: 2,
        decimalAmt: 2,
        jewelDecimalRate: 0,
        jewelDecimalAmt: 0,
        operationWithBase: "*",
        baseCurrency: true,
        amountInMillion: false,
        exportBase: true,
        maintainExchange: false,
      },
    ],
    rawMaterials: [
      {
        id: "rm_d",
        rawType: "Diamond",
        code: "D",
        name: "DIAMOND",
        alias: "DIAMOND",
        materialGroup: "As It Is",
        fields: { pieces: true, weight: true, rate: true, shape: true, quality: true, color: true, size: true, accessories: false, description: true },
        stockMaintain: true,
        weightMinus: "Allow",
        clientWtMinus: "Allow",
        pcsMinus: "Allow",
        decimals: 3,
        weightInCarat: true,
        considerForSetting: true,
        wtRangeWiseRate: false,
        considerForMaking: false,
        considerForHandling: false,
        allowItemWiseFormula: false,
        formula: "Rate*Weight",
        makingFormula: "Rate*Weight",
        handlingFormula: "Rate*Pc",
        hsnId: "7102",
        showInPos: true,
        exportFlag: false,
      },
      {
        id: "rm_p",
        rawType: "Diamond",
        code: "P",
        name: "POLKI",
        alias: "POLKI",
        materialGroup: "As It Is",
        fields: { pieces: true, weight: true, rate: true, shape: true, quality: true, color: true, size: true, accessories: false, description: true },
        stockMaintain: true,
        weightMinus: "Allow",
        clientWtMinus: "Allow",
        pcsMinus: "Allow",
        decimals: 3,
        weightInCarat: true,
        considerForSetting: true,
        wtRangeWiseRate: false,
        considerForMaking: false,
        considerForHandling: false,
        allowItemWiseFormula: false,
        formula: "Rate*Weight",
        makingFormula: "Rate*Weight",
        handlingFormula: "Rate*Pc",
        hsnId: "7102",
        showInPos: true,
        exportFlag: false,
      },
      {
        id: "rm_pd",
        rawType: "Client Diamond",
        code: "PD",
        name: "Party Diamond",
        alias: "Party Diamond",
        materialGroup: "As It Is",
        fields: { pieces: true, weight: true, rate: true, shape: true, quality: true, color: true, size: true, accessories: false, description: true },
        stockMaintain: true,
        weightMinus: "Allow",
        clientWtMinus: "Allow",
        pcsMinus: "Allow",
        decimals: 3,
        weightInCarat: true,
        considerForSetting: true,
        wtRangeWiseRate: false,
        considerForMaking: false,
        considerForHandling: true,
        allowItemWiseFormula: false,
        formula: "Rate*Weight",
        makingFormula: "Rate*Weight",
        handlingFormula: "Rate*Pc",
        hsnId: "7102",
        showInPos: false,
        exportFlag: false,
      },
      {
        id: "rm_cz",
        rawType: "Cubic Zirconia(Cz)",
        code: "CZ",
        name: "Cubic Zirconia",
        alias: "CZ",
        materialGroup: "As It Is",
        fields: { pieces: true, weight: true, rate: true, shape: true, quality: true, color: true, size: true, accessories: false, description: false },
        stockMaintain: true,
        weightMinus: "Allow",
        clientWtMinus: "Allow",
        pcsMinus: "Allow",
        decimals: 3,
        weightInCarat: false,
        considerForSetting: true,
        wtRangeWiseRate: false,
        considerForMaking: false,
        considerForHandling: false,
        allowItemWiseFormula: false,
        formula: "Rate*Weight",
        makingFormula: "Rate*Weight",
        handlingFormula: "Rate*Pc",
        hsnId: "7104",
        showInPos: true,
        exportFlag: false,
      },
      {
        id: "rm_cs",
        rawType: "Stone(Color Stone)",
        code: "CS",
        name: "Color Stone",
        alias: "CS",
        materialGroup: "As It Is",
        fields: { pieces: true, weight: true, rate: true, shape: true, quality: true, color: true, size: true, accessories: false, description: true },
        stockMaintain: true,
        weightMinus: "Allow",
        clientWtMinus: "Allow",
        pcsMinus: "Allow",
        decimals: 3,
        weightInCarat: false,
        considerForSetting: true,
        wtRangeWiseRate: false,
        considerForMaking: false,
        considerForHandling: false,
        allowItemWiseFormula: false,
        formula: "Rate*Weight",
        makingFormula: "Rate*Weight",
        handlingFormula: "Rate*Pc",
        hsnId: "7103",
        showInPos: true,
        exportFlag: false,
      },
      {
        id: "rm_gold",
        rawType: "Metal",
        code: "GOLD",
        name: "GOLD",
        alias: "GOLD",
        materialGroup: "As It Is",
        fields: { pieces: false, weight: true, rate: true, shape: true, quality: true, color: true, size: false, accessories: true, description: true },
        stockMaintain: true,
        weightMinus: "Allow",
        clientWtMinus: "Allow",
        pcsMinus: "Allow",
        decimals: 3,
        weightInCarat: false,
        considerForSetting: false,
        wtRangeWiseRate: false,
        considerForMaking: true,
        considerForHandling: false,
        allowItemWiseFormula: true,
        formula: "Rate*Weight",
        makingFormula: "Rate*Weight",
        handlingFormula: "Rate*Pc",
        hsnId: "7113",
        showInPos: true,
        exportFlag: false,
      },
      {
        id: "rm_alloy",
        rawType: "Other Material",
        code: "ALLOY",
        name: "Alloy",
        alias: "Alloy",
        materialGroup: "As It Is",
        fields: { pieces: false, weight: true, rate: true, shape: false, quality: false, color: true, size: false, accessories: false, description: true },
        stockMaintain: true,
        weightMinus: "Allow",
        clientWtMinus: "Allow",
        pcsMinus: "Allow",
        decimals: 3,
        weightInCarat: false,
        considerForSetting: false,
        wtRangeWiseRate: false,
        considerForMaking: false,
        considerForHandling: false,
        allowItemWiseFormula: false,
        formula: "Rate*Weight",
        makingFormula: "Rate*Weight",
        handlingFormula: "Rate*Pc",
        hsnId: "7108",
        showInPos: false,
        exportFlag: false,
      },
    ],
    metalShapes: [
      { id: "msh_coin", code: "COIN", name: "COIN", alias: "COIN" },
      { id: "msh_bar", code: "BAR", name: "BAR", alias: "BAR" },
    ],
    metalQualities: [
      { id: "mq_24k", code: "24K", name: "24K [Base]", alias: "24K", isBase: true, clarityPct: 100, mfgClarityPct: 100, eximClarityPct: 100, eximMfgPct: 100, waxDensity: 19.3, defaultAlias: true, excludeFromLabourChart: false, showInPos: true, showInDensityMaster: true },
      { id: "mq_22k", code: "22K", name: "22K", alias: "22K", isBase: false, clarityPct: 91.85, mfgClarityPct: 96, eximClarityPct: 91.85, eximMfgPct: 92, waxDensity: 17.8, defaultAlias: true, excludeFromLabourChart: false, showInPos: true, showInDensityMaster: true },
      { id: "mq_18k", code: "18K", name: "18K", alias: "18K", isBase: false, clarityPct: 75, mfgClarityPct: 87, eximClarityPct: 75, eximMfgPct: 77, waxDensity: 15.6, defaultAlias: true, excludeFromLabourChart: false, showInPos: true, showInDensityMaster: true },
      { id: "mq_14k", code: "14K", name: "14K", alias: "14K", isBase: false, clarityPct: 58.5, mfgClarityPct: 70, eximClarityPct: 58.5, eximMfgPct: 60, waxDensity: 13.4, defaultAlias: true, excludeFromLabourChart: false, showInPos: true, showInDensityMaster: true },
      { id: "mq_10k", code: "10K", name: "10K", alias: "10K", isBase: false, clarityPct: 43, mfgClarityPct: 53, eximClarityPct: 43, eximMfgPct: 43, waxDensity: 11.6, defaultAlias: true, excludeFromLabourChart: false, showInPos: true, showInDensityMaster: true },
      { id: "mq_9k", code: "9K", name: "9K", alias: "9K", isBase: false, clarityPct: 37.5, mfgClarityPct: 49, eximClarityPct: 37.5, eximMfgPct: 39, waxDensity: 11.2, defaultAlias: true, excludeFromLabourChart: false, showInPos: true, showInDensityMaster: true },
      { id: "mq_995", code: "995", name: "995", alias: "995", isBase: false, clarityPct: 99.5, mfgClarityPct: 99.5, eximClarityPct: 99.5, eximMfgPct: 99.5, waxDensity: 19.2, defaultAlias: true, excludeFromLabourChart: false, showInPos: true, showInDensityMaster: true },
      { id: "mq_s100", code: "S100", name: "Silver 100", alias: "S100", isBase: false, clarityPct: 100, mfgClarityPct: 100, eximClarityPct: 100, eximMfgPct: 100, waxDensity: 10.5, defaultAlias: true, excludeFromLabourChart: false, showInPos: true, showInDensityMaster: true },
    ],
    metalColors: [
      { id: "mc_yl", code: "Y", name: "Yellow", alias: "Yellow" },
      { id: "mc_wh", code: "W", name: "White", alias: "White" },
      { id: "mc_rs", code: "R", name: "Rose", alias: "Rose" },
      { id: "mc_pw", code: "PW", name: "Pink+White", alias: "Pink+White" },
    ],
    metalSizeGroups: [
      { id: "msg_wire", code: "WIRE", name: "Wire Gauge", alias: "Wire" },
    ],
    metalSizes: [
      { id: "msz_1", groupId: "msg_wire", code: "0.80", name: "0.80 MM", sizeMm: "0.80 MM", defaultWt: 0.45 },
    ],
    settingGroups: [
      { id: "sg_regular", code: "Regular", name: "Regular", alias: "Regular" },
      { id: "sg_fancy", code: "Fancy", name: "Fancy", alias: "Fancy" },
    ],
    metalSettings: [
      { id: "mset_bezel", settingGroupId: "sg_regular", code: "BEZEL", name: "Bezel", alias: "Bezel", ratePerGram: 0 },
      { id: "mset_filigree", settingGroupId: "sg_fancy", code: "FILIGREE", name: "Filigree", alias: "Filigree", ratePerGram: 0 },
    ],
    metalAccessories: [
      { id: "ma_dust", code: "DUST", name: "Dust" },
      { id: "ma_scrap", code: "SCRAP", name: "Scrap" },
      { id: "ma_wire", code: "WIRE", name: "Wire" },
      { id: "ma_kdm", code: "KDM", name: "KDM" },
      { id: "ma_lwire", code: "LWIRE", name: "LASER WIRE" },
      { id: "ma_ghat", code: "GHAT", name: "GHAT" },
      { id: "ma_chain", code: "CHAIN", name: "CHAIN" },
      { id: "ma_loop", code: "LOOP", name: "LOOP" },
      { id: "ma_cdust", code: "CASTING DUST", name: "CASTING DUST" },
      { id: "ma_lock", code: "FISH LOCK", name: "FISH LOCK" },
    ],
    stoneShapes: [
      { id: "ssh_rd", code: "RD", name: "ROUND", alias: "ROUND" },
      { id: "ssh_bg", code: "BG", name: "BAGUETTE", alias: "BAGUETTE" },
      { id: "ssh_pr", code: "PR", name: "PRINCESS", alias: "PRINCESS" },
      { id: "ssh_hr", code: "HR", name: "HEART", alias: "HEART" },
      { id: "ssh_pe", code: "PE", name: "PEAR", alias: "PEAR" },
      { id: "ssh_ov", code: "OV", name: "OVAL", alias: "OVAL" },
      { id: "ssh_mq", code: "MQ", name: "MARQUISE", alias: "MARQUISE" },
      { id: "ssh_em", code: "EM", name: "EMERALD", alias: "EMERALD" },
      { id: "ssh_sol", code: "SOL", name: "SOLITAIRE", alias: "SOLITAIRE" },
      { id: "ssh_plk", code: "PLK", name: "POLKI", alias: "POLKI" },
      { id: "ssh_nav", code: "NAV", name: "NAVRATAN", alias: "NAVRATAN" },
    ],
    stoneQualityGroups: [
      { id: "sqg_dqly", code: "DQLY", name: "Diamond Quality" },
      { id: "sqg_csqly", code: "CSQLY", name: "Color Stone Quality" },
      { id: "sqg_czqly", code: "CZQLY", name: "CZ Quality" },
      { id: "sqg_pdqly", code: "PDQLY", name: "Party Diamond Quality" },
      { id: "sqg_plk", code: "PLK", name: "POLKI QUALITY" },
    ],
    stoneQualities: [
      { id: "sq_mtv", qualityGroupId: "sqg_dqly", code: "MTV", name: "MTV", alias: "MTV", defaultAlias: true, category: "Diamond", cut: "EX", color: "EF", clarity: "VVS", eximPct: 0, showInPos: true, shapeIds: ["ssh_rd"], rawMaterialIds: ["rm_d"] },
      { id: "sq_vvs", qualityGroupId: "sqg_dqly", code: "VVS-EF", name: "VVS-EF", alias: "VVS-EF", defaultAlias: true, category: "Diamond", cut: "EX", color: "EF", clarity: "VVS", eximPct: 0, showInPos: true, shapeIds: ["ssh_rd", "ssh_pr"], rawMaterialIds: ["rm_d"] },
      { id: "sq_cs", qualityGroupId: "sqg_csqly", code: "CS", name: "Color Stone", alias: "CS", defaultAlias: true, category: "Color Stone", cut: "VG", color: "MIX", clarity: "A", eximPct: 0, showInPos: true, shapeIds: ["ssh_ov", "ssh_pe"], rawMaterialIds: ["rm_cs"] },
    ],
    stoneColors: [
      { id: "sc_ef", code: "EF", name: "EF", alias: "EF" },
      { id: "sc_fg", code: "FG", name: "FG", alias: "FG" },
      { id: "sc_gh", code: "GH", name: "GH", alias: "GH" },
      { id: "sc_ij", code: "IJ", name: "IJ", alias: "IJ" },
    ],
    stoneSizeGroups: [
      { id: "ssg_rd", code: "ROUND", name: "ROUND", alias: "ROUND" },
    ],
    stoneSizes: [
      { id: "ssz_000", groupId: "ssg_rd", code: "000-00", name: "000-00", sizeMm: "0.90 MM", pointer: 0.004, stockSize: "As It Is" },
      { id: "ssz_00", groupId: "ssg_rd", code: "00-0", name: "00-0", sizeMm: "1.00 MM", pointer: 0.005, stockSize: "As It Is" },
      { id: "ssz_01", groupId: "ssg_rd", code: "0-1", name: "0-1", sizeMm: "1.10 MM", pointer: 0.006, stockSize: "As It Is" },
      { id: "ssz_115", groupId: "ssg_rd", code: "1-1.5", name: "1-1.5", sizeMm: "1.15 MM", pointer: 0.007, stockSize: "As It Is" },
      { id: "ssz_152", groupId: "ssg_rd", code: "1.5-2", name: "1.5-2", sizeMm: "1.20 MM", pointer: 0.008, stockSize: "As It Is" },
      { id: "ssz_225", groupId: "ssg_rd", code: "2-2.5", name: "2-2.5", sizeMm: "1.25 MM", pointer: 0.009, stockSize: "As It Is" },
      { id: "ssz_253", groupId: "ssg_rd", code: "2.5-3", name: "2.5-3", sizeMm: "1.30 MM", pointer: 0.01, stockSize: "As It Is" },
      { id: "ssz_555", groupId: "ssg_rd", code: "5-5.5", name: "5-5.5", sizeMm: "1.60 MM", pointer: 0.018, stockSize: "As It Is" },
    ],
    stoneSettings: [
      { id: "sset_micro", gSettingCode: "Regular", code: "MICRO", name: "Micro", showIn: "[ALL]", alias: "Micro", settingGroupType: "Micro", waxSettingFinishing: false, rawWeights: [{ rawCode: "D", rawName: "DIAMOND", weightage: 0 }], allShapes: true, shapeIds: [] },
      { id: "sset_prong", gSettingCode: "Regular", code: "PRONG", name: "Prong", showIn: "[ALL]", alias: "Prong", settingGroupType: "Prong", waxSettingFinishing: false, rawWeights: [{ rawCode: "D", rawName: "DIAMOND", weightage: 0 }], allShapes: true, shapeIds: [] },
      { id: "sset_hand", gSettingCode: "Regular", code: "HAND SET", name: "Hand Set", showIn: "[ALL]", alias: "Hand Set", settingGroupType: "Hand Set", waxSettingFinishing: false, rawWeights: [{ rawCode: "D", rawName: "DIAMOND", weightage: 0 }], allShapes: true, shapeIds: [] },
      { id: "sset_chan", gSettingCode: "Regular", code: "CHANNEL", name: "Channel Set", showIn: "[ALL]", alias: "Channel Set", settingGroupType: "Channel", waxSettingFinishing: false, rawWeights: [{ rawCode: "D", rawName: "DIAMOND", weightage: 0 }], allShapes: true, shapeIds: [] },
      { id: "sset_wax", gSettingCode: "Regular", code: "WAX SETTING", name: "Wax Setting", showIn: "[ALL]", alias: "Wax Setting", settingGroupType: "Wax", waxSettingFinishing: true, rawWeights: [{ rawCode: "D", rawName: "DIAMOND", weightage: 0 }], allShapes: true, shapeIds: [] },
      { id: "sset_polki", gSettingCode: "Regular", code: "POLKI SETTING", name: "Polki Setting", showIn: "[ALL]", alias: "Polki Setting", settingGroupType: "Polki", waxSettingFinishing: false, rawWeights: [{ rawCode: "P", rawName: "POLKI", weightage: 0 }], allShapes: false, shapeIds: ["ssh_plk"] },
    ],
    stoneAccessories: [
      { id: "sa_string", code: "STRING", name: "String" },
      { id: "sa_box", code: "BOX", name: "Stone box" },
    ],
    stonePositions: [
      { id: "sp_center", code: "CENTER", name: "Center", alias: "Center" },
      { id: "sp_side", code: "SIDE", name: "Side", alias: "Side" },
      { id: "sp_halo", code: "HALO", name: "Halo", alias: "Halo" },
      { id: "sp_shank", code: "SHANK", name: "Shank", alias: "Shank" },
    ],
    baseMetalCalcs: [
      { id: "bmc_net", name: "On Net Wt", onGrossWt: false, onNetWt: true, includedRawCodes: [] },
      { id: "bmc_gross", name: "On Gross Wt", onGrossWt: true, onNetWt: false, includedRawCodes: [] },
      { id: "bmc_net_cz", name: "Net+cz", onGrossWt: false, onNetWt: true, includedRawCodes: ["CZ"] },
      { id: "bmc_net_dia", name: "On Net Wt + Diamond + Client Diamond", onGrossWt: false, onNetWt: true, includedRawCodes: ["D", "P", "PD"] },
    ],
  };
}

export function normalizeMainMasters(input?: Partial<MainMastersData> | null): MainMastersData {
  const base = defaultMainMasters();
  if (!input || typeof input !== "object") return base;
  return {
    categoryGroups: Array.isArray(input.categoryGroups) ? input.categoryGroups : base.categoryGroups,
    categories: Array.isArray(input.categories) ? input.categories : base.categories,
    subCategories: Array.isArray(input.subCategories) ? input.subCategories : base.subCategories,
    collectionGroups: Array.isArray(input.collectionGroups) ? input.collectionGroups : base.collectionGroups,
    collections: Array.isArray(input.collections) ? input.collections : base.collections,
    itemSizes: Array.isArray(input.itemSizes) ? input.itemSizes : base.itemSizes,
    brandMasters: Array.isArray(input.brandMasters) ? input.brandMasters : base.brandMasters,
    genderMasters: Array.isArray(input.genderMasters) ? input.genderMasters : base.genderMasters,
    makeTypes: Array.isArray(input.makeTypes) ? input.makeTypes : base.makeTypes,
    stockTypes: Array.isArray(input.stockTypes) ? input.stockTypes : base.stockTypes,
    currencyMasters: Array.isArray(input.currencyMasters) ? input.currencyMasters : base.currencyMasters,
    rawMaterials: Array.isArray(input.rawMaterials) ? input.rawMaterials : base.rawMaterials,
    metalShapes: Array.isArray(input.metalShapes) ? input.metalShapes : base.metalShapes,
    metalQualities: Array.isArray(input.metalQualities) ? input.metalQualities : base.metalQualities,
    metalColors: Array.isArray(input.metalColors) ? input.metalColors : base.metalColors,
    metalSizeGroups: Array.isArray(input.metalSizeGroups) ? input.metalSizeGroups : base.metalSizeGroups,
    metalSizes: Array.isArray(input.metalSizes) ? input.metalSizes : base.metalSizes,
    settingGroups: Array.isArray(input.settingGroups) ? input.settingGroups : base.settingGroups,
    metalSettings: Array.isArray(input.metalSettings) ? input.metalSettings : base.metalSettings,
    metalAccessories: Array.isArray(input.metalAccessories) ? input.metalAccessories : base.metalAccessories,
    stoneShapes: Array.isArray(input.stoneShapes) ? input.stoneShapes : base.stoneShapes,
    stoneQualityGroups: Array.isArray(input.stoneQualityGroups) ? input.stoneQualityGroups : base.stoneQualityGroups,
    stoneQualities: Array.isArray(input.stoneQualities) ? input.stoneQualities : base.stoneQualities,
    stoneColors: Array.isArray(input.stoneColors) ? input.stoneColors : base.stoneColors,
    stoneSizeGroups: Array.isArray(input.stoneSizeGroups) ? input.stoneSizeGroups : base.stoneSizeGroups,
    stoneSizes: Array.isArray(input.stoneSizes) ? input.stoneSizes : base.stoneSizes,
    stoneSettings: Array.isArray(input.stoneSettings) ? input.stoneSettings : base.stoneSettings,
    stoneAccessories: Array.isArray(input.stoneAccessories) ? input.stoneAccessories : base.stoneAccessories,
    stonePositions: Array.isArray(input.stonePositions) ? input.stonePositions : base.stonePositions,
    baseMetalCalcs: Array.isArray(input.baseMetalCalcs) ? input.baseMetalCalcs : base.baseMetalCalcs,
  };
}

/** Evaluate setting, making, and handling charges for a raw material using its configured formulas */
export function evaluateRawMaterialCharge(
  raw: RawMaterialMaster,
  input: { weight: number; pcs: number; rate: number; makingRate: number; handlingRate: number },
) {
  const apply = (mode: RawFormulaMode, rate: number) => {
    if (mode === "Rate*Weight") return rate * Math.max(0, input.weight);
    if (mode === "Rate*Pc") return rate * Math.max(0, input.pcs);
    return rate;
  };
  const settingAmt = raw.considerForSetting ? round2(apply(raw.formula, input.rate)) : 0;
  const makingAmt = raw.considerForMaking ? round2(apply(raw.makingFormula, input.makingRate)) : 0;
  const handlingAmt = raw.considerForHandling ? round2(apply(raw.handlingFormula, input.handlingRate)) : 0;
  return {
    settingAmt,
    makingAmt,
    handlingAmt,
    total: round2(settingAmt + makingAmt + handlingAmt),
  };
}

/**
 * Evaluate Base Metal Calculation weight (grams) for the selected rule.
 * Raw weights are entered in each material's own unit; carat materials convert to grams first.
 */
export function evaluateBaseMetalWeight(
  rule: BaseMetalCalcMaster,
  input: { grossWt: number; netWt: number; rawWeightsByCode: Record<string, number> },
  rawMaterials: RawMaterialMaster[] = [],
) {
  const base = rule.onGrossWt ? Math.max(0, input.grossWt) : rule.onNetWt ? Math.max(0, input.netWt) : 0;
  const caratCodes = new Set(rawMaterials.filter((r) => r.weightInCarat).map((r) => r.code));
  const parts = rule.includedRawCodes.map((code) => {
    const entered = Math.max(0, numVal(input.rawWeightsByCode[code], 0));
    const grams = caratCodes.has(code) ? entered * CARAT_TO_GRAM : entered;
    return { code, entered, grams, carat: caratCodes.has(code) };
  });
  const extras = parts.reduce((sum, part) => sum + part.grams, 0);
  return {
    base: Math.round((base + Number.EPSILON) * 1000) / 1000,
    parts,
    total: Math.round((base + extras + Number.EPSILON) * 1000) / 1000,
  };
}

function upsertById<T extends { id: string }>(rows: T[], item: T): T[] {
  const idx = rows.findIndex((r) => r.id === item.id);
  if (idx >= 0) {
    const next = [...rows];
    next[idx] = item;
    return next;
  }
  return [item, ...rows];
}

function assertUniqueCode<T extends { id: string; code?: string }>(rows: T[], id: string, code: string, label: string) {
  const norm = code.trim().toLowerCase();
  if (!norm) throw new Error(`Enter the ${label.toLowerCase()} code`);
  const dup = rows.find((r) => r.id !== id && (r.code || "").trim().toLowerCase() === norm);
  if (dup) throw new Error(`${label} code "${code}" is already used. Pick another code or edit the existing row.`);
}

function inUse(label: string, count: number, where: string) {
  return new Error(`This ${label.toLowerCase()} is used by ${count} ${where}. Change or delete those first.`);
}

const same = (a: unknown, b: unknown) => text(a).toLowerCase() === text(b).toLowerCase() && text(a) !== "";

function plural(n: number, one: string, many: string) {
  return n === 1 ? one : many;
}

const LOT_LINKS: Partial<Record<MainMasterSection, "rawMaterialId" | "qualityId" | "shapeId" | "colorId" | "sizeId">> = {
  rawMaterials: "rawMaterialId",
  metalQualities: "qualityId",
  stoneQualities: "qualityId",
  metalShapes: "shapeId",
  stoneShapes: "shapeId",
  metalColors: "colorId",
  stoneColors: "colorId",
  metalSizes: "sizeId",
  stoneSizes: "sizeId",
};

/** Count styles, order lines, lots, and pieces that still point at a master row, so it cannot be deleted from under them. */
function usageOf(store: StoreData, mm: MainMastersData, section: MainMasterSection, id: string): string[] {
  const styles = store.styleMasters || [];
  const lines = (store.purchaseOrders || []).flatMap((po) => po.lines || []);
  const out: string[] = [];
  const add = (n: number, one: string, many: string) => {
    if (n) out.push(`${n} ${plural(n, one, many)}`);
  };
  const row = (mm[section] as { id: string; code?: string; name?: string }[]).find((r) => r.id === id);
  if (!row) return out;
  const byCodeOrName = (v: unknown) => same(v, row.code) || same(v, row.name);
  const lotField = LOT_LINKS[section];
  if (lotField) add((store.materialLots || []).filter((l) => l[lotField] === id).length, "material lot", "material lots");
  const pieces = (store.jewelryPieces || []).filter((p) => p.status !== "sold");
  switch (section) {
    case "categories":
      add(styles.filter((s) => byCodeOrName(s.category)).length, "style", "styles");
      add(lines.filter((l) => byCodeOrName(l.category)).length, "order line", "order lines");
      add(pieces.filter((p) => byCodeOrName(p.category)).length, "jewellery piece", "jewellery pieces");
      add((store.stockItems || []).filter((i) => i.active !== false && (i.categoryId === id || byCodeOrName(i.category))).length, "stock item", "stock items");
      break;
    case "subCategories":
      add(styles.filter((s) => byCodeOrName(s.subCategory)).length, "style", "styles");
      break;
    case "collections":
      add(styles.filter((s) => (s.collectionIds || []).includes(id)).length, "style", "styles");
      break;
    case "brandMasters":
      add(styles.filter((s) => byCodeOrName(s.brand)).length, "style", "styles");
      break;
    case "genderMasters":
      add(styles.filter((s) => byCodeOrName(s.gender)).length, "style", "styles");
      break;
    case "makeTypes":
      add(styles.filter((s) => byCodeOrName(s.makeType)).length, "style", "styles");
      break;
    case "itemSizes":
      add(styles.filter((s) => (s.sizes || []).some((z) => byCodeOrName(z.size))).length, "style", "styles");
      add(lines.filter((l) => byCodeOrName(l.size)).length, "order line", "order lines");
      break;
    case "stockTypes":
      add(lines.filter((l) => byCodeOrName(l.stockType)).length, "order line", "order lines");
      break;
    case "metalQualities":
      add(styles.filter((s) => qualityForMetal(mm, s.metal)?.id === id).length, "style", "styles");
      add(lines.filter((l) => qualityForMetal(mm, l.metal)?.id === id).length, "order line", "order lines");
      add(pieces.filter((p) => qualityForMetal(mm, p.metal)?.id === id).length, "jewellery piece", "jewellery pieces");
      add((store.stockItems || []).filter((i) => i.active !== false && (i.qualityId === id || same(i.stamp, row.code))).length, "stock item", "stock items");
      break;
    case "metalColors":
      add(styles.filter((s) => byCodeOrName(s.color)).length, "style", "styles");
      add(lines.filter((l) => byCodeOrName(l.color)).length, "order line", "order lines");
      add(pieces.filter((p) => byCodeOrName(p.color)).length, "jewellery piece", "jewellery pieces");
      break;
    case "settingGroups":
      add(mm.stoneSettings.filter((s) => same(s.gSettingCode, row.code)).length, "stone setting", "stone settings");
      add(mm.metalSettings.filter((s) => s.settingGroupId === id).length, "metal setting", "metal settings");
      break;
  }
  return out;
}

/** When a master's code or name changes, rewrite the text copies held on styles and order lines. */
function renameRefs(store: StoreData, section: MainMasterSection, from: { code: string; name: string }, to: { code: string; name: string }) {
  if (from.code === to.code && from.name === to.name) return;
  const swap = (v: string | undefined) => {
    if (!v) return v;
    if (from.name && v === from.name) return to.name;
    if (from.code && v === from.code) return to.code;
    return v;
  };
  const styleField: Partial<Record<MainMasterSection, "category" | "subCategory" | "brand" | "gender" | "makeType" | "color">> = {
    categories: "category",
    subCategories: "subCategory",
    brandMasters: "brand",
    genderMasters: "gender",
    makeTypes: "makeType",
    metalColors: "color",
  };
  const lineField: Partial<Record<MainMasterSection, "category" | "size" | "stockType" | "color">> = {
    categories: "category",
    itemSizes: "size",
    stockTypes: "stockType",
    metalColors: "color",
  };
  const sf = styleField[section];
  if (sf) store.styleMasters = (store.styleMasters || []).map((s) => ({ ...s, [sf]: swap(s[sf]) }));
  if (section === "itemSizes") {
    store.styleMasters = (store.styleMasters || []).map((s) => ({ ...s, sizes: (s.sizes || []).map((z) => ({ ...z, size: swap(z.size) || z.size })) }));
  }
  const lf = lineField[section];
  if (lf) {
    store.purchaseOrders = (store.purchaseOrders || []).map((po) => ({
      ...po,
      lines: (po.lines || []).map((l) => ({ ...l, [lf]: swap(l[lf]) })),
    }));
  }
  const pf = section === "categories" ? "category" : section === "metalColors" ? "color" : undefined;
  if (pf) store.jewelryPieces = (store.jewelryPieces || []).map((p) => ({ ...p, [pf]: swap(p[pf]) || p[pf] }));
  if (section === "categories") store.stockItems = (store.stockItems || []).map((i) => ({ ...i, category: swap(i.category) }));
  if (section === "metalQualities" && from.code !== to.code) {
    const code = (v: string | undefined) => (v && same(v, from.code) ? to.code : v);
    store.styleMasters = (store.styleMasters || []).map((s) => ({ ...s, metal: code(s.metal) || s.metal }));
    store.purchaseOrders = (store.purchaseOrders || []).map((po) => ({ ...po, lines: (po.lines || []).map((l) => ({ ...l, metal: code(l.metal) || l.metal })) }));
    store.jewelryPieces = (store.jewelryPieces || []).map((p) => ({ ...p, metal: code(p.metal) || p.metal }));
    store.stockItems = (store.stockItems || []).map((i) => ({ ...i, stamp: code(i.stamp) || i.stamp }));
    store.stockTags = (store.stockTags || []).map((t) => ({ ...t, stamp: code(t.stamp) }));
  }
}

/** Check a style against the Main master and return it with names tidied to the master spelling. */
export function validateStyleAgainstMasters(mm: MainMastersData, style: StyleMaster): StyleMaster {
  const find = <T extends { code: string; name: string }>(rows: T[], v: unknown) => rows.find((r) => same(r.code, v) || same(r.name, v));
  const category = find(mm.categories, style.category);
  if (!category) throw new Error(`Category "${text(style.category)}" is not in the Main master. Pick one from the list.`);
  const out: StyleMaster = { ...style, category: category.name };

  if (text(style.subCategory)) {
    const sub = find(mm.subCategories, style.subCategory);
    if (!sub) throw new Error(`Sub category "${text(style.subCategory)}" is not in the Main master`);
    if (sub.categoryId !== category.id) throw new Error(`Sub category ${sub.name} belongs to another category, not ${category.name}`);
    out.subCategory = sub.name;
  } else out.subCategory = "";

  for (const [key, rows, title] of [
    ["brand", mm.brandMasters, "Brand"],
    ["gender", mm.genderMasters, "Gender"],
    ["makeType", mm.makeTypes, "Make type"],
  ] as const) {
    const v = text(style[key]);
    if (!v) {
      out[key] = "";
      continue;
    }
    const hit = find(rows, v);
    if (!hit) throw new Error(`${title} "${v}" is not in the Main master`);
    out[key] = hit.code;
  }

  if (text(style.color)) {
    const color = find(mm.metalColors, style.color);
    if (!color) throw new Error(`Metal colour "${text(style.color)}" is not in the Main master`);
    out.color = color.code;
  }
  if (!qualityForMetal(mm, style.metal)) throw new Error(`Metal "${text(style.metal)}" does not match any Metal Quality in the Main master`);

  const collectionIds = strArr(style.collectionIds);
  const perGroup = new Map<string, number>();
  for (const cid of collectionIds) {
    const col = mm.collections.find((c) => c.id === cid);
    if (!col) throw new Error("A chosen collection no longer exists. Pick the collections again.");
    const group = mm.collectionGroups.find((g) => g.id === col.collectionGroupId);
    if (!group) throw new Error(`Collection ${col.name} has no collection group`);
    if (group.categoryIds.length && !group.categoryIds.includes(category.id)) {
      throw new Error(`Collection group ${group.name} is not used for ${category.name}`);
    }
    perGroup.set(group.id, (perGroup.get(group.id) || 0) + 1);
    if (group.notAllowDuplicate && (perGroup.get(group.id) || 0) > 1) {
      throw new Error(`Collection group ${group.name} allows only one collection per style`);
    }
  }
  out.collectionIds = collectionIds;

  const seenSizes = new Set<string>();
  out.sizes = (style.sizes || []).map((z) => {
    const size = find(mm.itemSizes, z.size);
    if (!size) throw new Error(`Size "${text(z.size)}" is not in the Item Size master`);
    if (size.categoryIds.length && !size.categoryIds.includes(category.id)) throw new Error(`Size ${size.code} is not used for ${category.name}`);
    if (seenSizes.has(size.id)) throw new Error(`Size ${size.code} is listed twice`);
    seenSizes.add(size.id);
    return { size: size.code, metalWt: Math.max(0, numVal(z.metalWt)), stoneWt: Math.max(0, numVal(z.stoneWt)) };
  });
  return out;
}

function cleanImage(v: unknown): string | undefined {
  const img = text(v);
  if (!img) return undefined;
  if (!/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(img)) throw new Error("The picture must be a PNG, JPG, WEBP, or GIF image");
  if (img.length > MAX_SHAPE_IMAGE) throw new Error("The picture is too large. Use one under 300 KB.");
  return img;
}

export function applyMainMasterAction(
  store: StoreData,
  action: string,
  payload: Record<string, unknown>,
): boolean {
  if (!MAIN_MASTER_ACTIONS.has(action)) return false;
  store.mainMasters = normalizeMainMasters(store.mainMasters);
  const mm = store.mainMasters;
  const section = text(payload.section) as MainMasterSection;
  if (!section || !(section in mm)) throw new Error("Choose a valid master section");

  const label = SECTION_LABELS[section];

  if (action === "main_master_move") {
    const id = text(payload.id);
    const dir = text(payload.dir) === "up" ? -1 : text(payload.dir) === "down" ? 1 : 0;
    if (!dir) throw new Error("Choose up or down");
    const list = [...(mm[section] as { id: string }[])];
    const from = list.findIndex((r) => r.id === id);
    if (from < 0) throw new Error("That row no longer exists. Refresh the list.");
    const to = from + dir;
    if (to < 0 || to >= list.length) throw new Error(dir < 0 ? "This row is already first" : "This row is already last");
    [list[from], list[to]] = [list[to], list[from]];
    (mm as Record<string, unknown>)[section] = list;
    return true;
  }

  if (action === "main_master_import") {
    if (section !== "stoneSizes") throw new Error("Import is available for stone sizes only");
    const groupId = text(payload.groupId);
    if (!mm.stoneSizeGroups.some((g) => g.id === groupId)) throw new Error("Select a Stone Size Group to import into");
    const rows = Array.isArray(payload.rows) ? payload.rows : [];
    if (!rows.length) throw new Error("Nothing to import. Paste at least one row.");
    if (rows.length > 2000) throw new Error("Import at most 2000 rows at a time");
    const next = [...mm.stoneSizes];
    const seen = new Set<string>();
    let added = 0;
    let updated = 0;
    rows.forEach((value, i) => {
      const r = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
      const code = text(r.code);
      if (!code) throw new Error(`Row ${i + 1}: size code is empty`);
      const key = code.toLowerCase();
      if (seen.has(key)) throw new Error(`Row ${i + 1}: size code "${code}" is listed twice`);
      seen.add(key);
      const pointer = numVal(r.pointer, NaN);
      if (r.pointer !== undefined && text(r.pointer) !== "" && !(pointer >= 0)) throw new Error(`Row ${i + 1}: pointer must be a number`);
      const idx = next.findIndex((s) => s.code.trim().toLowerCase() === key);
      if (idx >= 0 && next[idx].groupId !== groupId) {
        throw new Error(`Row ${i + 1}: size code "${code}" already belongs to another size group`);
      }
      const item: StoneSizeMaster = {
        id: idx >= 0 ? next[idx].id : uid("ssz"),
        groupId,
        code,
        name: text(r.name) || (idx >= 0 ? next[idx].name : code),
        sizeMm: text(r.sizeMm) || (idx >= 0 ? next[idx].sizeMm : ""),
        pointer: Number.isFinite(pointer) ? Math.max(0, pointer) : idx >= 0 ? next[idx].pointer : 0,
        stockSize: text(r.stockSize) || (idx >= 0 ? next[idx].stockSize : "As It Is"),
      };
      if (idx >= 0) {
        next[idx] = item;
        updated += 1;
      } else {
        next.push(item);
        added += 1;
      }
    });
    mm.stoneSizes = next;
    payload.result = { added, updated };
    return true;
  }

  if (action === "main_master_delete") {
    const id = text(payload.id);
    if (!id) throw new Error("Select a row to delete");
    const used = usageOf(store, mm, section, id);
    if (used.length) throw new Error(`This ${label.toLowerCase()} is used by ${used.join(" and ")}. Change those first.`);
    if (section === "categoryGroups") {
      const n = mm.categories.filter((c) => c.categoryGroupId === id).length;
      if (n) throw inUse(label, n, n === 1 ? "category" : "categories");
    }
    if (section === "categories") {
      const n = mm.subCategories.filter((s) => s.categoryId === id).length;
      if (n) throw inUse(label, n, n === 1 ? "sub category" : "sub categories");
    }
    if (section === "collectionGroups") {
      const n = mm.collections.filter((c) => c.collectionGroupId === id).length;
      if (n) throw inUse(label, n, n === 1 ? "collection" : "collections");
    }
    if (section === "stoneQualityGroups") {
      const n = mm.stoneQualities.filter((q) => q.qualityGroupId === id).length;
      if (n) throw inUse(label, n, n === 1 ? "stone quality" : "stone qualities");
    }
    if (section === "metalSizeGroups") {
      const n = mm.metalSizes.filter((s) => s.groupId === id).length;
      if (n) throw inUse(label, n, n === 1 ? "metal size" : "metal sizes");
    }
    if (section === "stoneSizeGroups") {
      const n = mm.stoneSizes.filter((s) => s.groupId === id).length;
      if (n) throw inUse(label, n, n === 1 ? "stone size" : "stone sizes");
    }
    if (section === "currencyMasters" && mm.currencyMasters.find((c) => c.id === id)?.baseCurrency) {
      throw new Error("The base currency cannot be deleted. Mark another currency as base first.");
    }
    if (section === "metalQualities" && mm.metalQualities.find((q) => q.id === id)?.isBase) {
      throw new Error("The base metal quality cannot be deleted. Mark another quality as base first.");
    }
    if (section === "rawMaterials") {
      const rawCode = mm.rawMaterials.find((r) => r.id === id)?.code || "";
      const n = mm.baseMetalCalcs.filter((b) => b.includedRawCodes.includes(rawCode)).length;
      if (n) throw inUse(label, n, n === 1 ? "base metal calculation rule" : "base metal calculation rules");
    }

    const list = mm[section] as { id: string }[];
    const next = list.filter((row) => row.id !== id);
    if (next.length === list.length) throw new Error("That row no longer exists. Refresh the list.");
    (mm as Record<string, unknown>)[section] = next;

    // Remove the deleted id from multi-select links so nothing points at a missing row
    if (section === "categories") {
      mm.itemSizes = mm.itemSizes.map((r) => ({ ...r, categoryIds: r.categoryIds.filter((x) => x !== id) }));
      mm.collectionGroups = mm.collectionGroups.map((r) => ({ ...r, categoryIds: r.categoryIds.filter((x) => x !== id) }));
    }
    if (section === "stoneShapes") {
      mm.stoneQualities = mm.stoneQualities.map((r) => ({ ...r, shapeIds: r.shapeIds.filter((x) => x !== id) }));
      mm.stoneSettings = mm.stoneSettings.map((r) => ({ ...r, shapeIds: r.shapeIds.filter((x) => x !== id) }));
    }
    if (section === "rawMaterials") {
      mm.stoneQualities = mm.stoneQualities.map((r) => ({ ...r, rawMaterialIds: r.rawMaterialIds.filter((x) => x !== id) }));
    }
    return true;
  }

  // main_master_save
  const raw = (payload.record && typeof payload.record === "object" ? payload.record : payload) as Record<string, unknown>;
  const id = text(raw.id) || uid(section.slice(0, 4));
  const before = (mm[section] as { id: string; code?: string; name?: string }[]).find((r) => r.id === id);
  const carryRename = (code: string, name: string) => {
    if (before) renameRefs(store, section, { code: text(before.code), name: text(before.name) }, { code, name });
  };

  switch (section) {
    case "categoryGroups":
    case "brandMasters":
    case "genderMasters":
    case "makeTypes":
    case "stockTypes":
    case "metalShapes":
    case "metalColors":
    case "metalSizeGroups":
    case "settingGroups":
    case "stoneShapes":
    case "stoneColors":
    case "stoneSizeGroups":
    case "stonePositions": {
      const code = text(raw.code);
      const name = text(raw.name) || code;
      const alias = text(raw.alias) || name;
      assertUniqueCode(mm[section], id, code, label);
      const row: SimpleCodeMaster = { id, code, name, alias };
      if (section === "metalShapes" || section === "stoneShapes") {
        const image = cleanImage(raw.image);
        if (image) row.image = image;
      }
      if (section === "settingGroups" && before?.code && before.code !== code) {
        mm.stoneSettings = mm.stoneSettings.map((s) => (same(s.gSettingCode, before.code) ? { ...s, gSettingCode: code } : s));
      }
      carryRename(code, name);
      mm[section] = upsertById(mm[section] as SimpleCodeMaster[], row);
      return true;
    }

    case "metalSettings": {
      const code = text(raw.code).toUpperCase();
      const name = text(raw.name) || code;
      const settingGroupId = text(raw.settingGroupId);
      if (!mm.settingGroups.some((g) => g.id === settingGroupId)) throw new Error("Select a Setting Group");
      assertUniqueCode(mm.metalSettings, id, code, "Metal Setting");
      mm.metalSettings = upsertById(mm.metalSettings, {
        id,
        settingGroupId,
        code,
        name,
        alias: text(raw.alias) || name,
        ratePerGram: Math.max(0, numVal(raw.ratePerGram, 0)),
      });
      return true;
    }

    case "stoneAccessories": {
      const code = text(raw.code).toUpperCase();
      const name = text(raw.name) || code;
      assertUniqueCode(mm.stoneAccessories, id, code, "Stone Accessory");
      mm.stoneAccessories = upsertById(mm.stoneAccessories, { id, code, name });
      return true;
    }

    case "categories": {
      const code = text(raw.code);
      const name = text(raw.name) || code;
      const categoryGroupId = text(raw.categoryGroupId);
      if (!categoryGroupId) throw new Error("Select a Category Group");
      assertUniqueCode(mm.categories, id, code, "Category");
      const unitRaw = text(raw.unit);
      const unit: "Pcs" | "Pair" | "Set" = unitRaw === "Pair" || unitRaw === "Set" ? unitRaw : "Pcs";
      carryRename(code, name);
      mm.categories = upsertById(mm.categories, {
        id,
        groupNo: Math.max(0, Math.round(numVal(raw.groupNo, mm.categories.length + 1))),
        categoryGroupId,
        code,
        name,
        alias: text(raw.alias) || name,
        unit,
        bagQty: Math.max(1, Math.round(numVal(raw.bagQty, 1))),
        excludeFromLabourChart: boolVal(raw.excludeFromLabourChart, false),
      });
      return true;
    }

    case "subCategories": {
      const code = text(raw.code);
      const name = text(raw.name) || code;
      const categoryId = text(raw.categoryId);
      if (!categoryId) throw new Error("Select a Category");
      assertUniqueCode(mm.subCategories, id, code, "Sub Category");
      carryRename(code, name);
      mm.subCategories = upsertById(mm.subCategories, {
        id,
        groupNo: Math.max(0, Math.round(numVal(raw.groupNo, mm.subCategories.length + 1))),
        categoryId,
        code,
        name,
        alias: text(raw.alias) || name,
      });
      return true;
    }

    case "collectionGroups": {
      const code = text(raw.code);
      const name = text(raw.name) || code;
      assertUniqueCode(mm.collectionGroups, id, code, "Collection Group");
      mm.collectionGroups = upsertById(mm.collectionGroups, {
        id,
        code,
        name,
        notAllowDuplicate: boolVal(raw.notAllowDuplicate, false),
        categoryIds: strArr(raw.categoryIds),
      });
      return true;
    }

    case "collections": {
      const code = text(raw.code);
      const name = text(raw.name) || code;
      const collectionGroupId = text(raw.collectionGroupId);
      if (!collectionGroupId) throw new Error("Select a Collection Group");
      assertUniqueCode(mm.collections, id, code, "Collection");
      mm.collections = upsertById(mm.collections, {
        id,
        collectionGroupId,
        code,
        name,
        alias: text(raw.alias) || name,
      });
      return true;
    }

    case "itemSizes": {
      const code = text(raw.code);
      const name = text(raw.name) || code;
      assertUniqueCode(mm.itemSizes, id, code, "Item Size");
      carryRename(code, name);
      mm.itemSizes = upsertById(mm.itemSizes, {
        id,
        code,
        name,
        alias: text(raw.alias) || name,
        country: text(raw.country),
        showInPos: boolVal(raw.showInPos, true),
        categoryIds: strArr(raw.categoryIds),
      });
      return true;
    }

    case "currencyMasters": {
      const code = text(raw.code).toUpperCase();
      const name = text(raw.name) || code;
      assertUniqueCode(mm.currencyMasters, id, code, "Currency");
      const baseCurrency = boolVal(raw.baseCurrency, false);
      if (baseCurrency) {
        mm.currencyMasters = mm.currencyMasters.map((c) => ({ ...c, baseCurrency: c.id === id }));
      }
      mm.currencyMasters = upsertById(mm.currencyMasters, {
        id,
        code,
        name,
        valueDecimal: Math.max(0, Math.min(6, Math.round(numVal(raw.valueDecimal, 2)))),
        currencyValue: Math.max(0.000001, numVal(raw.currencyValue, 1)),
        symbol: text(raw.symbol),
        valueFormat: text(raw.valueFormat) || "#0.00",
        smallUnit: text(raw.smallUnit) || "Paise",
        decimalRate: Math.max(0, Math.min(6, Math.round(numVal(raw.decimalRate, 2)))),
        decimalAmt: Math.max(0, Math.min(6, Math.round(numVal(raw.decimalAmt, 2)))),
        jewelDecimalRate: Math.max(0, Math.min(6, Math.round(numVal(raw.jewelDecimalRate, 0)))),
        jewelDecimalAmt: Math.max(0, Math.min(6, Math.round(numVal(raw.jewelDecimalAmt, 0)))),
        operationWithBase: text(raw.operationWithBase) === "/" ? "/" : "*",
        baseCurrency,
        amountInMillion: boolVal(raw.amountInMillion, false),
        exportBase: boolVal(raw.exportBase, false),
        maintainExchange: boolVal(raw.maintainExchange, false),
      });
      return true;
    }

    case "rawMaterials": {
      const code = text(raw.code).toUpperCase();
      const name = text(raw.name) || code;
      assertUniqueCode(mm.rawMaterials, id, code, "Raw material");
      const previousCode = mm.rawMaterials.find((r) => r.id === id)?.code;
      if (previousCode && previousCode !== code) {
        mm.baseMetalCalcs = mm.baseMetalCalcs.map((b) => ({
          ...b,
          includedRawCodes: b.includedRawCodes.map((c) => (c === previousCode ? code : c)),
        }));
        mm.stoneSettings = mm.stoneSettings.map((s) => ({
          ...s,
          rawWeights: s.rawWeights.map((w) => (w.rawCode === previousCode ? { ...w, rawCode: code, rawName: name } : w)),
        }));
      }
      const rawType = (text(raw.rawType) || "Diamond") as RawMaterialType;
      const fieldsIn = (raw.fields && typeof raw.fields === "object" ? raw.fields : {}) as Record<string, unknown>;
      const toMinus = (v: unknown): MinusRule => (v === "Warn" || v === "Block" ? v : "Allow");
      const toFormula = (v: unknown): RawFormulaMode => (v === "Rate*Pc" || v === "Fixed" ? v : "Rate*Weight");
      const before = mm.rawMaterials.find((r) => r.id === id);
      const lots = before ? (store.materialLots || []).filter((l) => l.rawMaterialId === id) : [];
      if (before && lots.length) {
        const held = lots.filter((l) => Math.abs(l.weight) > 0.0005 || Math.abs(l.qty) > 0.0005);
        const isDiamond = rawType === "Diamond" || rawType === "Client Diamond";
        const carat = isDiamond ? boolVal(raw.weightInCarat, true) : boolVal(raw.weightInCarat, false);
        const lotWord = `${lots.length} material lot${lots.length === 1 ? "" : "s"}`;
        if (rawType !== before.rawType) throw new Error(`${before.name} is used by ${lotWord}. Its material type cannot change.`);
        if (carat !== before.weightInCarat) throw new Error(`${before.name} is used by ${lotWord}. It cannot switch between gram and carat.`);
        if (held.length && !boolVal(raw.stockMaintain, true)) {
          throw new Error(`${held.length} lot${held.length === 1 ? "" : "s"} of ${before.name} still hold stock. Bring them to zero before turning off stock.`);
        }
        if (held.some((l) => Math.abs(l.weight) > 0.0005) && !boolVal(fieldsIn.weight, true)) {
          throw new Error(`Lots of ${before.name} still hold weight. Keep the Weight column on.`);
        }
        if (held.some((l) => Math.abs(l.qty) > 0.0005) && !boolVal(fieldsIn.pieces, true)) {
          throw new Error(`Lots of ${before.name} still hold pieces. Keep the Pieces column on.`);
        }
      }
      const minOf = (v: unknown, label: string) => {
        if (v === undefined || v === null || v === "") return undefined;
        const n = Number(v);
        if (!Number.isFinite(n) || n < 0) throw new Error(`${label} must be 0 or more`);
        return n > 0 ? n : undefined;
      };
      const minWeight = minOf(raw.minWeight, "Minimum weight");
      const minPcs = minOf(raw.minPcs, "Minimum pieces");
      if (minPcs !== undefined && !Number.isInteger(minPcs)) throw new Error("Minimum pieces must be a whole number");
      mm.rawMaterials = upsertById(mm.rawMaterials, {
        id,
        rawType,
        code,
        name,
        alias: text(raw.alias) || name,
        materialGroup: text(raw.materialGroup) || "As It Is",
        fields: {
          pieces: boolVal(fieldsIn.pieces, true),
          weight: boolVal(fieldsIn.weight, true),
          rate: boolVal(fieldsIn.rate, true),
          shape: boolVal(fieldsIn.shape, true),
          quality: boolVal(fieldsIn.quality, true),
          color: boolVal(fieldsIn.color, true),
          size: boolVal(fieldsIn.size, true),
          accessories: boolVal(fieldsIn.accessories, false),
          description: boolVal(fieldsIn.description, true),
        },
        stockMaintain: boolVal(raw.stockMaintain, true),
        weightMinus: toMinus(raw.weightMinus),
        clientWtMinus: toMinus(raw.clientWtMinus),
        pcsMinus: toMinus(raw.pcsMinus),
        decimals: Math.max(0, Math.min(6, Math.round(numVal(raw.decimals, 2)))),
        weightInCarat: rawType === "Diamond" || rawType === "Client Diamond" ? boolVal(raw.weightInCarat, true) : boolVal(raw.weightInCarat, false),
        considerForSetting: boolVal(raw.considerForSetting, true),
        wtRangeWiseRate: boolVal(raw.wtRangeWiseRate, false),
        considerForMaking: boolVal(raw.considerForMaking, false),
        considerForHandling: boolVal(raw.considerForHandling, false),
        allowItemWiseFormula: boolVal(raw.allowItemWiseFormula, false),
        formula: toFormula(raw.formula),
        makingFormula: toFormula(raw.makingFormula),
        handlingFormula: toFormula(raw.handlingFormula || "Rate*Pc"),
        hsnId: text(raw.hsnId),
        showInPos: boolVal(raw.showInPos, true),
        exportFlag: boolVal(raw.exportFlag, false),
        minWeight,
        minPcs,
      });
      return true;
    }

    case "metalQualities": {
      const code = text(raw.code);
      const name = text(raw.name) || code;
      assertUniqueCode(mm.metalQualities, id, code, "Metal Quality");
      const clarityPct = Math.max(0, Math.min(100, numVal(raw.clarityPct, 100)));
      const mfgClarityPct = Math.max(0, Math.min(100, numVal(raw.mfgClarityPct, clarityPct)));
      const isBase = boolVal(raw.isBase, false);
      if (isBase) {
        mm.metalQualities = mm.metalQualities.map((q) => ({ ...q, isBase: q.id === id }));
      }
      const oldCode = text(before?.code);
      carryRename(code, name);
      mm.metalQualities = upsertById(mm.metalQualities, {
        id,
        code,
        name,
        alias: text(raw.alias) || code,
        isBase,
        clarityPct,
        mfgClarityPct,
        eximClarityPct: Math.max(0, Math.min(100, numVal(raw.eximClarityPct, clarityPct))),
        eximMfgPct: Math.max(0, Math.min(100, numVal(raw.eximMfgPct, mfgClarityPct))),
        waxDensity: Math.max(0, numVal(raw.waxDensity, 0)),
        defaultAlias: boolVal(raw.defaultAlias, true),
        excludeFromLabourChart: boolVal(raw.excludeFromLabourChart, false),
        showInPos: boolVal(raw.showInPos, true),
        showInDensityMaster: boolVal(raw.showInDensityMaster, true),
      });
      store.stockItems = (store.stockItems || []).map((item) =>
        item.qualityId === id || (!item.qualityId && (same(item.stamp, code) || (oldCode && same(item.stamp, oldCode))))
          ? { ...item, qualityId: id, stamp: code, purity: clarityPct }
          : item,
      );
      store.materialLots = (store.materialLots || []).map((lot) =>
        lot.qualityId === id && lot.type === "metal" ? { ...lot, purity: String(clarityPct) } : lot,
      );
      return true;
    }

    case "metalSizes": {
      const code = text(raw.code);
      const name = text(raw.name) || code;
      const groupId = text(raw.groupId);
      if (!groupId) throw new Error("Select a Metal Size Group");
      assertUniqueCode(mm.metalSizes, id, code, "Metal Size");
      mm.metalSizes = upsertById(mm.metalSizes, {
        id,
        groupId,
        code,
        name,
        sizeMm: text(raw.sizeMm),
        defaultWt: Math.max(0, numVal(raw.defaultWt, 0)),
      });
      return true;
    }

    case "metalAccessories": {
      const code = text(raw.code).toUpperCase();
      const name = text(raw.name) || code;
      assertUniqueCode(mm.metalAccessories, id, code, "Metal Accessory");
      mm.metalAccessories = upsertById(mm.metalAccessories, { id, code, name });
      return true;
    }

    case "stoneQualityGroups": {
      const code = text(raw.code).toUpperCase();
      const name = text(raw.name) || code;
      assertUniqueCode(mm.stoneQualityGroups, id, code, "Stone Quality Group");
      mm.stoneQualityGroups = upsertById(mm.stoneQualityGroups, { id, code, name });
      return true;
    }

    case "stoneQualities": {
      const code = text(raw.code);
      const name = text(raw.name) || code;
      const qualityGroupId = text(raw.qualityGroupId);
      if (!qualityGroupId) throw new Error("Select a Stone Quality Group");
      assertUniqueCode(mm.stoneQualities, id, code, "Stone Quality");
      mm.stoneQualities = upsertById(mm.stoneQualities, {
        id,
        qualityGroupId,
        code,
        name,
        alias: text(raw.alias) || name,
        defaultAlias: boolVal(raw.defaultAlias, true),
        category: text(raw.category),
        cut: text(raw.cut),
        color: text(raw.color),
        clarity: text(raw.clarity),
        eximPct: Math.max(0, Math.min(100, numVal(raw.eximPct, 0))),
        showInPos: boolVal(raw.showInPos, true),
        shapeIds: strArr(raw.shapeIds),
        rawMaterialIds: strArr(raw.rawMaterialIds),
      });
      return true;
    }

    case "stoneSizes": {
      const code = text(raw.code);
      const name = text(raw.name) || code;
      const groupId = text(raw.groupId);
      if (!groupId) throw new Error("Select a Stone Size Group");
      assertUniqueCode(mm.stoneSizes, id, code, "Stone Size");
      mm.stoneSizes = upsertById(mm.stoneSizes, {
        id,
        groupId,
        code,
        name,
        sizeMm: text(raw.sizeMm),
        pointer: Math.max(0, numVal(raw.pointer, 0)),
        stockSize: text(raw.stockSize) || "As It Is",
      });
      return true;
    }

    case "stoneSettings": {
      const code = text(raw.code).toUpperCase();
      const name = text(raw.name) || code;
      assertUniqueCode(mm.stoneSettings, id, code, "Stone Setting");
      const group = mm.settingGroups.find((g) => same(g.code, raw.gSettingCode));
      if (!group) throw new Error("Select a Setting Group");
      const showInText = text(raw.showIn) || "[ALL]";
      const showType = mm.stockTypes.find((t) => same(t.code, showInText));
      if (showInText.toUpperCase() !== "[ALL]" && !showType) throw new Error("Show In must be [ALL] or a Stock Type");
      const showIn = showType ? showType.code : "[ALL]";
      const rawWeights = Array.isArray(raw.rawWeights)
        ? raw.rawWeights
            .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object"))
            .map((x) => ({
              rawCode: text(x.rawCode),
              rawName: text(x.rawName) || text(x.rawCode),
              weightage: Math.max(0, numVal(x.weightage, 0)),
            }))
            .filter((x) => x.rawCode)
        : [];
      mm.stoneSettings = upsertById(mm.stoneSettings, {
        id,
        gSettingCode: group.code,
        code,
        name,
        showIn,
        alias: text(raw.alias) || name,
        settingGroupType: text(raw.settingGroupType) || name,
        waxSettingFinishing: boolVal(raw.waxSettingFinishing, false),
        rawWeights,
        allShapes: boolVal(raw.allShapes, true),
        shapeIds: strArr(raw.shapeIds),
      });
      return true;
    }

    case "baseMetalCalcs": {
      const name = text(raw.name);
      if (!name) throw new Error("Base Metal Calculation Name is required");
      const dup = mm.baseMetalCalcs.find((r) => r.id !== id && r.name.trim().toLowerCase() === name.toLowerCase());
      if (dup) throw new Error(`Base Metal Calculation "${name}" already exists`);
      const onGrossWt = boolVal(raw.onGrossWt, false);
      const onNetWt = boolVal(raw.onNetWt, !onGrossWt);
      if (!onGrossWt && !onNetWt) throw new Error("Choose Gross Weight or Net Weight");
      mm.baseMetalCalcs = upsertById(mm.baseMetalCalcs, {
        id,
        name,
        onGrossWt,
        onNetWt,
        includedRawCodes: strArr(raw.includedRawCodes),
      });
      return true;
    }

    default:
      throw new Error("Unsupported master section");
  }
}

"use client";

import { useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Badge, Button, Field, Input, Panel, Select } from "@/components/ui";
import {
  CARAT_TO_GRAM,
  defaultMainMasters,
  evaluateBaseMetalWeight,
  evaluateRawMaterialCharge,
  type BaseMetalCalcMaster,
  type CategoryMaster,
  type CollectionGroupMaster,
  type CollectionMaster,
  type CurrencyMaster,
  type ItemSizeMaster,
  type MainMastersData,
  type MainMasterSection,
  type MetalQualityMaster,
  type MetalSizeMaster,
  type MinusRule,
  type RawFormulaMode,
  type RawMaterialMaster,
  type RawMaterialType,
  type StoneQualityMaster,
  type StoneSettingMaster,
  type StoneSizeMaster,
  type SubCategoryMaster,
} from "@/lib/main-masters";
import type { Msg } from "@/lib/ext";
import type { StoreData } from "@/lib/types";

type Exec = (action: string, payload: Record<string, unknown>, ok?: string) => Promise<unknown>;
type DeskProps = { store: StoreData; busy: boolean; exec: Exec; msg?: Msg };

/** Hides the last action message once the user moves on to another row or section. */
function useFreshMsg(msg?: Msg) {
  const [dismissed, setDismissed] = useState<Msg | undefined>(null);
  return { shown: msg && msg !== dismissed ? msg : null, dismiss: () => setDismissed(msg) };
}

function bringIntoView(el: HTMLElement | null) {
  if (!el) return;
  const top = el.getBoundingClientRect().top;
  if (top < 0 || top > window.innerHeight * 0.6) el.scrollIntoView({ behavior: "smooth", block: "start" });
}

function SaveNote({ msg, blocker }: { msg?: Msg; blocker: string }) {
  return (
    <>
      {blocker ? <span className="text-xs text-[var(--muted)]">{blocker}</span> : null}
      {msg ? (
        <p role="status" className={`basis-full text-sm ${msg.tone === "ok" ? "text-[var(--ok)]" : "text-[var(--bad)]"}`}>
          {msg.text}
        </p>
      ) : null}
    </>
  );
}
type Group = "Product" | "Currency and raw material" | "Metal" | "Stone";

type SectionMeta = {
  id: Exclude<MainMasterSection, "baseMetalCalcs">;
  label: string;
  group: Group;
  hint: string;
};

const SECTIONS: SectionMeta[] = [
  { id: "categoryGroups", label: "Category group", group: "Product", hint: "Top-level families such as rings, bangles, or earrings. Categories sit under a group." },
  { id: "categories", label: "Category", group: "Product", hint: "The item type on a style or order. Unit and bag qty decide how pieces are counted." },
  { id: "subCategories", label: "Sub category", group: "Product", hint: "A finer split inside one category, for example plain or studded earrings." },
  { id: "collectionGroups", label: "Collection group", group: "Product", hint: "Groups collections and limits which categories they apply to." },
  { id: "collections", label: "Collection", group: "Product", hint: "A design line or season inside a collection group." },
  { id: "itemSizes", label: "Item size", group: "Product", hint: "Ring or bangle sizes, linked to the categories that use them." },
  { id: "brandMasters", label: "Brand", group: "Product", hint: "Brand names printed on tags and invoices." },
  { id: "genderMasters", label: "Gender", group: "Product", hint: "Who the piece is made for." },
  { id: "makeTypes", label: "Make type", group: "Product", hint: "How the piece is made, for example casting or handmade." },
  { id: "stockTypes", label: "Stock type", group: "Product", hint: "Why the piece is made: for stock, a customer order, or a sample. Product order lines pick from this list." },
  { id: "currencyMasters", label: "Currency", group: "Currency and raw material", hint: "Currencies for export bills. Exactly one currency is the base." },
  { id: "rawMaterials", label: "Raw material", group: "Currency and raw material", hint: "Every material that goes into a piece, with its stock rules and charge formula." },
  { id: "metalShapes", label: "Metal shape", group: "Metal", hint: "Forms metal is held in, such as coin or bar." },
  { id: "metalQualities", label: "Metal quality", group: "Metal", hint: "Karat and purity. Product order uses the purity % here to work out pure weight." },
  { id: "metalColors", label: "Metal colour", group: "Metal", hint: "Yellow, white, rose, and two-tone finishes." },
  { id: "metalSizeGroups", label: "Metal size group", group: "Metal", hint: "Groups metal sizes, for example wire or tube." },
  { id: "metalSizes", label: "Metal size", group: "Metal", hint: "A size inside a metal size group, with its default weight." },
  { id: "metalAccessories", label: "Metal accessory", group: "Metal", hint: "Findings such as locks, screws, and hooks." },
  { id: "stoneShapes", label: "Stone shape", group: "Stone", hint: "Round, pear, oval, and other cuts." },
  { id: "stoneQualityGroups", label: "Stone quality group", group: "Stone", hint: "Groups stone qualities, for example natural or lab-grown." },
  { id: "stoneQualities", label: "Stone quality", group: "Stone", hint: "Clarity and colour grades, linked to shapes and raw materials." },
  { id: "stoneColors", label: "Stone colour", group: "Stone", hint: "Colour codes for diamonds and colour stones." },
  { id: "stoneSizeGroups", label: "Stone size group", group: "Stone", hint: "Groups stone sizes by shape." },
  { id: "stoneSizes", label: "Stone size", group: "Stone", hint: "A sieve size with its millimetre size and pointer weight." },
  { id: "stoneSettings", label: "Stone setting", group: "Stone", hint: "Setting styles, with the weightage each raw material carries in the setting charge." },
];

const GROUPS: Group[] = ["Product", "Currency and raw material", "Metal", "Stone"];

const SIMPLE_SECTIONS = new Set<SectionMeta["id"]>([
  "categoryGroups",
  "brandMasters",
  "genderMasters",
  "makeTypes",
  "stockTypes",
  "metalShapes",
  "metalColors",
  "metalSizeGroups",
  "stoneShapes",
  "stoneColors",
  "stoneSizeGroups",
]);

const RAW_TYPES: RawMaterialType[] = [
  "Diamond",
  "Client Diamond",
  "Cubic Zirconia(Cz)",
  "Stone(Color Stone)",
  "Metal",
  "Other Material",
  "X-Charges",
];

const FORMULA_LABEL: Record<RawFormulaMode, string> = {
  "Rate*Weight": "Rate × weight",
  "Rate*Pc": "Rate × pieces",
  Fixed: "Fixed amount",
};

const MINUS_LABEL: Record<MinusRule, string> = {
  Allow: "Allow minus stock",
  Warn: "Warn, then allow",
  Block: "Block minus stock",
};

const rupees = (v: number) => `₹${v.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

function toggleIn(arr: string[], id: string) {
  return arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id];
}

function Hint({ children }: { children: ReactNode }) {
  return <p className="text-xs leading-snug text-[var(--muted)]">{children}</p>;
}

function Check({
  checked,
  onChange,
  label,
  hint,
  className = "",
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  hint?: string;
  className?: string;
}) {
  return (
    <label className={`flex cursor-pointer items-start gap-2 rounded-md px-1.5 py-1.5 text-sm text-[var(--ink)] hover:bg-[var(--mist)] ${className}`}>
      <input
        type="checkbox"
        className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent)]"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="min-w-0">
        <span className="block leading-snug">{label}</span>
        {hint ? <span className="block text-xs leading-snug text-[var(--muted)]">{hint}</span> : null}
      </span>
    </label>
  );
}

function PickList({
  title,
  items,
  selected,
  onChange,
  emptyMeans,
}: {
  title: string;
  items: { id: string; label: string }[];
  selected: string[];
  onChange: (next: string[]) => void;
  emptyMeans?: string;
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[var(--muted)]">
          {title} · {selected.length ? `${selected.length} chosen` : emptyMeans || "none chosen"}
        </span>
        <span className="flex gap-2 text-xs">
          <button type="button" className="text-[var(--accent)] hover:underline" onClick={() => onChange(items.map((i) => i.id))}>
            All
          </button>
          <button type="button" className="text-[var(--accent)] hover:underline" onClick={() => onChange([])}>
            Clear
          </button>
        </span>
      </div>
      <div className="max-h-44 overflow-y-auto rounded-lg border border-[var(--line)] p-1">
        {items.length === 0 ? (
          <p className="px-2 py-3 text-center text-xs text-[var(--muted)]">Nothing to choose yet.</p>
        ) : (
          items.map((item) => (
            <Check key={item.id} checked={selected.includes(item.id)} onChange={() => onChange(toggleIn(selected, item.id))} label={item.label} />
          ))
        )}
      </div>
    </div>
  );
}

function settingWeights(mm: MainMastersData, saved: StoneSettingMaster["rawWeights"] = []) {
  const map = new Map(saved.map((w) => [w.rawCode, w.weightage]));
  return mm.rawMaterials
    .filter((r) => r.rawType !== "Metal")
    .map((r) => ({ rawCode: r.code, rawName: r.name, weightage: map.get(r.code) ?? 0 }));
}

function emptyDraft(section: SectionMeta["id"], mm: MainMastersData): Record<string, unknown> {
  switch (section) {
    case "categories":
      return { id: "", groupNo: mm.categories.length + 1, categoryGroupId: mm.categoryGroups[0]?.id || "", code: "", name: "", alias: "", unit: "Pcs", bagQty: 1, excludeFromLabourChart: false };
    case "subCategories":
      return { id: "", groupNo: mm.subCategories.length + 1, categoryId: mm.categories[0]?.id || "", code: "", name: "", alias: "" };
    case "collectionGroups":
      return { id: "", code: "", name: "", notAllowDuplicate: false, categoryIds: [] };
    case "collections":
      return { id: "", collectionGroupId: mm.collectionGroups[0]?.id || "", code: "", name: "", alias: "" };
    case "itemSizes":
      return { id: "", code: "", name: "", alias: "", country: "IN", showInPos: true, categoryIds: [] };
    case "currencyMasters":
      return { id: "", code: "", name: "", valueDecimal: 2, currencyValue: 1, symbol: "", valueFormat: "#0.00", smallUnit: "", decimalRate: 2, decimalAmt: 2, jewelDecimalRate: 0, jewelDecimalAmt: 0, operationWithBase: "*", baseCurrency: false, amountInMillion: false, exportBase: false, maintainExchange: false };
    case "rawMaterials":
      return {
        id: "",
        rawType: "Diamond",
        code: "",
        name: "",
        alias: "",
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
        hsnId: "",
        showInPos: true,
        exportFlag: false,
      };
    case "metalQualities":
      return { id: "", code: "", name: "", alias: "", isBase: false, clarityPct: 75, mfgClarityPct: 75, eximClarityPct: 75, eximMfgPct: 75, waxDensity: 15.6, defaultAlias: true, excludeFromLabourChart: false, showInPos: true, showInDensityMaster: true };
    case "metalSizes":
      return { id: "", groupId: mm.metalSizeGroups[0]?.id || "", code: "", name: "", sizeMm: "", defaultWt: 0 };
    case "metalAccessories":
    case "stoneQualityGroups":
      return { id: "", code: "", name: "" };
    case "stoneQualities":
      return { id: "", qualityGroupId: mm.stoneQualityGroups[0]?.id || "", code: "", name: "", alias: "", defaultAlias: true, category: "", cut: "", color: "", clarity: "", eximPct: 0, showInPos: true, shapeIds: [], rawMaterialIds: [] };
    case "stoneSizes":
      return { id: "", groupId: mm.stoneSizeGroups[0]?.id || "", code: "", name: "", sizeMm: "", pointer: 0, stockSize: "As It Is" };
    case "stoneSettings":
      return {
        id: "",
        gSettingCode: "Regular",
        code: "",
        name: "",
        showIn: "[ALL]",
        alias: "",
        settingGroupType: "",
        waxSettingFinishing: false,
        rawWeights: settingWeights(mm),
        allShapes: true,
        shapeIds: [],
      };
    default:
      return { id: "", code: "", name: "", alias: "" };
  }
}

function rowDetail(section: SectionMeta["id"], row: Record<string, unknown>, mm: MainMastersData) {
  const nameOf = (list: { id: string; name: string }[], id: string) => list.find((x) => x.id === id)?.name || "Missing";
  switch (section) {
    case "categories": {
      const c = row as unknown as CategoryMaster;
      return `${nameOf(mm.categoryGroups, c.categoryGroupId)} · ${c.unit} · ${c.bagQty} per bag`;
    }
    case "subCategories":
      return nameOf(mm.categories, (row as unknown as SubCategoryMaster).categoryId);
    case "collectionGroups": {
      const cg = row as unknown as CollectionGroupMaster;
      return cg.categoryIds.length ? `${cg.categoryIds.length} categories` : "All categories";
    }
    case "collections":
      return nameOf(mm.collectionGroups, (row as unknown as CollectionMaster).collectionGroupId);
    case "itemSizes": {
      const isz = row as unknown as ItemSizeMaster;
      return `${isz.country || "IN"} · ${isz.categoryIds.length ? `${isz.categoryIds.length} categories` : "All categories"}`;
    }
    case "currencyMasters": {
      const cur = row as unknown as CurrencyMaster;
      return `${cur.symbol || cur.code} ${cur.currencyValue}${cur.baseCurrency ? " · Base" : ""}`;
    }
    case "rawMaterials": {
      const rm = row as unknown as RawMaterialMaster;
      return `${rm.rawType} · ${FORMULA_LABEL[rm.formula]} · ${rm.weightInCarat ? "carat" : "gram"}`;
    }
    case "metalQualities": {
      const mq = row as unknown as MetalQualityMaster;
      return `Purity ${mq.clarityPct}% · Mfg ${mq.mfgClarityPct}%${mq.isBase ? " · Base" : ""}`;
    }
    case "metalSizes": {
      const ms = row as unknown as MetalSizeMaster;
      return `${nameOf(mm.metalSizeGroups, ms.groupId)} · ${ms.sizeMm || "—"} · ${ms.defaultWt} g`;
    }
    case "stoneQualities": {
      const sq = row as unknown as StoneQualityMaster;
      return [nameOf(mm.stoneQualityGroups, sq.qualityGroupId), sq.clarity, sq.color].filter(Boolean).join(" · ");
    }
    case "stoneSizes": {
      const ss = row as unknown as StoneSizeMaster;
      return `${nameOf(mm.stoneSizeGroups, ss.groupId)} · ${ss.sizeMm || "—"} · ${ss.pointer} ct`;
    }
    case "stoneSettings": {
      const st = row as unknown as StoneSettingMaster;
      const weighted = st.rawWeights.filter((w) => w.weightage > 0).length;
      return `${st.gSettingCode} · ${st.allShapes ? "All shapes" : `${st.shapeIds.length} shapes`} · ${weighted} weighted`;
    }
    default:
      return String(row.alias || "");
  }
}

export function MainMasterDesk({ store, busy, exec, msg }: DeskProps) {
  const mm: MainMastersData = store.mainMasters || defaultMainMasters();
  const [section, setSection] = useState<SectionMeta["id"]>("categoryGroups");
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState<Record<string, unknown>>(() => emptyDraft("categoryGroups", mm));
  const [rawTab, setRawTab] = useState<"raw" | "formula" | "extra">("raw");
  const [testWt, setTestWt] = useState(1.25);
  const [testPcs, setTestPcs] = useState(12);
  const [testRate, setTestRate] = useState(42000);
  const [testMakingRate, setTestMakingRate] = useState(650);
  const [testHandlingRate, setTestHandlingRate] = useState(25);
  const formRef = useRef<HTMLDivElement>(null);
  const note = useFreshMsg(msg);

  const meta = SECTIONS.find((s) => s.id === section) || SECTIONS[0];
  const rows = useMemo(() => (mm[section] || []) as unknown as Record<string, unknown>[], [mm, section]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => `${r.code ?? ""} ${r.name ?? ""} ${r.alias ?? ""}`.toLowerCase().includes(q));
  }, [rows, search]);

  const editingId = String(draft.id || "");
  const code = String(draft.code || "").trim();
  const showDetails = !SIMPLE_SECTIONS.has(section) && section !== "metalAccessories" && section !== "stoneQualityGroups";
  const parentMissing =
    (section === "categories" && !draft.categoryGroupId) ||
    (section === "subCategories" && !draft.categoryId) ||
    (section === "collections" && !draft.collectionGroupId) ||
    (section === "metalSizes" && !draft.groupId) ||
    (section === "stoneSizes" && !draft.groupId) ||
    (section === "stoneQualities" && !draft.qualityGroupId);
  const blocker = !code ? `Enter a ${meta.label.toLowerCase()} code to save.` : parentMissing ? "Choose the group this row belongs to." : "";

  function switchSection(next: SectionMeta["id"]) {
    setSection(next);
    setSearch("");
    setDraft(emptyDraft(next, mm));
    setRawTab("raw");
    note.dismiss();
  }

  function startNew() {
    setDraft(emptyDraft(section, mm));
    note.dismiss();
  }

  function selectRow(row: Record<string, unknown>) {
    const copy = structuredClone(row);
    if (section === "stoneSettings") copy.rawWeights = settingWeights(mm, (row as unknown as StoneSettingMaster).rawWeights);
    setDraft(copy);
    note.dismiss();
    bringIntoView(formRef.current);
  }

  function patch(key: string, value: unknown) {
    setDraft((prev) => ({ ...prev, [key]: value }));
  }

  const str = (key: string) => String(draft[key] ?? "");
  const num = (key: string) => {
    const v = Number(draft[key]);
    return Number.isFinite(v) ? v : 0;
  };
  const bool = (key: string) => Boolean(draft[key]);
  const ids = (key: string) => (Array.isArray(draft[key]) ? (draft[key] as string[]) : []);

  async function save(e?: FormEvent) {
    e?.preventDefault();
    if (blocker || busy) return;
    const label = String(draft.name || draft.code || meta.label);
    const done = await exec("main_master_save", { section, record: draft }, `${meta.label} "${label}" ${editingId ? "updated" : "added"}`);
    if (done) setDraft(emptyDraft(section, mm));
  }

  async function remove(row: Record<string, unknown>) {
    const id = String(row.id || "");
    const label = String(row.name || row.code || "this row");
    if (!window.confirm(`Delete ${meta.label.toLowerCase()} "${label}"? This cannot be undone.`)) return;
    const done = await exec("main_master_delete", { section, id }, `${meta.label} "${label}" deleted`);
    if (done && editingId === id) setDraft(emptyDraft(section, mm));
  }

  const rawPreview =
    section === "rawMaterials"
      ? evaluateRawMaterialCharge(draft as unknown as RawMaterialMaster, {
          weight: testWt,
          pcs: testPcs,
          rate: testRate,
          makingRate: testMakingRate,
          handlingRate: testHandlingRate,
        })
      : null;

  const textField = (label: string, key: string, placeholder?: string) => (
    <Field label={label}>
      <Input value={str(key)} onChange={(e) => patch(key, e.target.value)} placeholder={placeholder} />
    </Field>
  );
  const numberField = (label: string, key: string, opts: { step?: string; min?: number; max?: number } = {}) => (
    <Field label={label}>
      <Input type="number" inputMode="decimal" step={opts.step || "1"} min={opts.min} max={opts.max} value={num(key)} onChange={(e) => patch(key, Number(e.target.value))} />
    </Field>
  );
  const codeNameAlias = (codeLabel = "Code", codePlaceholder?: string) => (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        {textField(codeLabel, "code", codePlaceholder)}
        {textField("Name", "name")}
      </div>
      {textField("Alias (print name)", "alias")}
      <Hint>Left blank, the name copies the code and the alias copies the name.</Hint>
    </>
  );

  const categoryItems = mm.categories.map((c) => ({ id: c.id, label: `${c.name} (${c.code})` }));
  const shapeItems = mm.stoneShapes.map((s) => ({ id: s.id, label: `${s.name} (${s.code})` }));

  return (
    <div className="grid gap-4 2xl:grid-cols-[210px_minmax(0,1fr)]">
      <nav aria-label="Main master sections" className="hidden 2xl:block">
        <Panel className="sticky top-4">
          <div className="space-y-4">
            {GROUPS.map((grp) => (
              <div key={grp}>
                <div className="mb-1 px-2 text-xs font-semibold text-[var(--muted)]">{grp}</div>
                <div className="space-y-0.5">
                  {SECTIONS.filter((s) => s.group === grp).map((item) => {
                    const count = (mm[item.id] || []).length;
                    const active = item.id === section;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-current={active ? "page" : undefined}
                        onClick={() => switchSection(item.id)}
                        className={`flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-sm transition-colors ${
                          active ? "bg-[var(--accent)] font-medium text-white" : "text-[var(--ink)] hover:bg-[var(--mist)]"
                        }`}
                      >
                        <span className="truncate">{item.label}</span>
                        <span className={`ml-2 text-xs tabular-nums ${active ? "text-white/80" : "text-[var(--muted)]"}`}>{count}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </Panel>
      </nav>

      <div className="min-w-0 space-y-4">
        <div className="max-w-md 2xl:hidden">
          <Field label="Master">
            <Select value={section} onChange={(e) => switchSection(e.target.value as SectionMeta["id"])}>
              {GROUPS.map((grp) => (
                <optgroup key={grp} label={grp}>
                  {SECTIONS.filter((s) => s.group === grp).map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label} ({(mm[item.id] || []).length})
                    </option>
                  ))}
                </optgroup>
              ))}
            </Select>
          </Field>
        </div>

        <div className="grid gap-4 xl:grid-cols-[minmax(0,400px)_minmax(0,1fr)]">
          <div ref={formRef} className="min-w-0 scroll-mt-4">
          <Panel
            title={editingId ? `Edit ${meta.label.toLowerCase()} ${code ? `"${code}"` : ""}` : `New ${meta.label.toLowerCase()}`}
            action={
              editingId ? (
                <Button type="button" variant="ghost" className="px-2.5 py-1 text-xs" onClick={startNew}>
                  Start a new one
                </Button>
              ) : undefined
            }
          >
            <form className="space-y-3" onSubmit={save}>
              <Hint>{meta.hint}</Hint>

              {SIMPLE_SECTIONS.has(section) && codeNameAlias()}

              {section === "categories" && (
                <>
                  <Field label="Category group">
                    <Select value={str("categoryGroupId")} onChange={(e) => patch("categoryGroupId", e.target.value)}>
                      {mm.categoryGroups.length === 0 && <option value="">Add a category group first</option>}
                      {mm.categoryGroups.map((g) => <option key={g.id} value={g.id}>{g.name} ({g.code})</option>)}
                    </Select>
                  </Field>
                  {codeNameAlias("Category code", "GR")}
                  <div className="grid grid-cols-3 gap-3">
                    <Field label="Unit">
                      <Select value={str("unit") || "Pcs"} onChange={(e) => patch("unit", e.target.value)}>
                        <option value="Pcs">Pcs</option>
                        <option value="Pair">Pair</option>
                        <option value="Set">Set</option>
                      </Select>
                    </Field>
                    {numberField("Pieces per bag", "bagQty", { min: 1 })}
                    {numberField("Sort no", "groupNo", { min: 0 })}
                  </div>
                  <Hint>Earrings are usually Pair with 2 pieces per bag.</Hint>
                  <Check checked={bool("excludeFromLabourChart")} onChange={(v) => patch("excludeFromLabourChart", v)} label="Leave out of the labour chart" />
                </>
              )}

              {section === "subCategories" && (
                <>
                  <Field label="Category">
                    <Select value={str("categoryId")} onChange={(e) => patch("categoryId", e.target.value)}>
                      {mm.categories.length === 0 && <option value="">Add a category first</option>}
                      {mm.categories.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.code})</option>)}
                    </Select>
                  </Field>
                  {codeNameAlias("Sub category code")}
                  {numberField("Sort no", "groupNo", { min: 0 })}
                </>
              )}

              {section === "collectionGroups" && (
                <>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {textField("Group code", "code")}
                    {textField("Group name", "name")}
                  </div>
                  <Check
                    checked={bool("notAllowDuplicate")}
                    onChange={(v) => patch("notAllowDuplicate", v)}
                    label="One collection per style"
                    hint="A style can belong to only one collection in this group."
                  />
                  <PickList title="Categories" items={categoryItems} selected={ids("categoryIds")} onChange={(v) => patch("categoryIds", v)} emptyMeans="applies to all" />
                </>
              )}

              {section === "collections" && (
                <>
                  <Field label="Collection group">
                    <Select value={str("collectionGroupId")} onChange={(e) => patch("collectionGroupId", e.target.value)}>
                      {mm.collectionGroups.length === 0 && <option value="">Add a collection group first</option>}
                      {mm.collectionGroups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                    </Select>
                  </Field>
                  {codeNameAlias("Collection code")}
                </>
              )}

              {section === "itemSizes" && (
                <>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {textField("Size code", "code", "12")}
                    {textField("Country", "country", "IN")}
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {textField("Size name", "name")}
                    {textField("Alias", "alias")}
                  </div>
                  <Check checked={bool("showInPos")} onChange={(v) => patch("showInPos", v)} label="Show at the sales counter" />
                  <PickList title="Used by categories" items={categoryItems} selected={ids("categoryIds")} onChange={(v) => patch("categoryIds", v)} emptyMeans="all categories" />
                </>
              )}

              {section === "currencyMasters" && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    {textField("Currency code", "code", "USD")}
                    {textField("Currency name", "name", "US Dollar")}
                    {textField("Symbol", "symbol", "$")}
                    {textField("Small unit", "smallUnit", "Cent")}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {numberField("Rate against base", "currencyValue", { step: "0.0001", min: 0 })}
                    <Field label="Convert to base by">
                      <Select value={str("operationWithBase") || "*"} onChange={(e) => patch("operationWithBase", e.target.value)}>
                        <option value="*">Multiplying</option>
                        <option value="/">Dividing</option>
                      </Select>
                    </Field>
                  </div>
                  <Hint>
                    1 {str("code") || "unit"} = {str("operationWithBase") === "/" ? `1 ÷ ${num("currencyValue")}` : num("currencyValue")} in the base currency.
                  </Hint>
                  <details className="rounded-lg border border-[var(--line)] px-3 py-2">
                    <summary className="cursor-pointer text-sm font-medium text-[var(--ink)]">Decimals and format</summary>
                    <div className="mt-3 grid grid-cols-2 gap-3">
                      {numberField("Value decimals", "valueDecimal", { min: 0, max: 6 })}
                      {textField("Value format", "valueFormat", "#0.00")}
                      {numberField("Rate decimals", "decimalRate", { min: 0, max: 6 })}
                      {numberField("Amount decimals", "decimalAmt", { min: 0, max: 6 })}
                      {numberField("Jewel rate decimals", "jewelDecimalRate", { min: 0, max: 6 })}
                      {numberField("Jewel amount decimals", "jewelDecimalAmt", { min: 0, max: 6 })}
                    </div>
                  </details>
                  <div className="grid gap-x-2 sm:grid-cols-2">
                    <Check checked={bool("baseCurrency")} onChange={(v) => patch("baseCurrency", v)} label="Base currency" hint="Saving moves base off any other currency." />
                    <Check checked={bool("exportBase")} onChange={(v) => patch("exportBase", v)} label="Export base" />
                    <Check checked={bool("amountInMillion")} onChange={(v) => patch("amountInMillion", v)} label="Show amounts in million" />
                    <Check checked={bool("maintainExchange")} onChange={(v) => patch("maintainExchange", v)} label="Keep exchange history" />
                  </div>
                </>
              )}

              {section === "rawMaterials" && (
                <>
                  <Field label="Material type">
                    <Select value={str("rawType") || "Diamond"} onChange={(e) => patch("rawType", e.target.value)}>
                      {RAW_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                    </Select>
                  </Field>
                  {codeNameAlias("Raw code", "D")}
                  <div role="tablist" className="flex gap-1 rounded-lg bg-[var(--mist)] p-1">
                    {([
                      ["raw", "Fields and stock"],
                      ["formula", "Charges"],
                      ["extra", "Tax and counter"],
                    ] as const).map(([t, label]) => (
                      <button
                        key={t}
                        type="button"
                        role="tab"
                        aria-selected={rawTab === t}
                        onClick={() => setRawTab(t)}
                        className={`flex-1 rounded-md px-2 py-1.5 text-xs font-medium transition-colors ${
                          rawTab === t ? "bg-white text-[var(--ink)] shadow-[0_1px_2px_rgba(16,42,67,0.12)]" : "text-[var(--muted)] hover:text-[var(--ink)]"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {rawTab === "raw" && (
                    <div className="space-y-3">
                      <div>
                        <div className="mb-1 text-xs font-medium text-[var(--muted)]">Columns asked for on entry</div>
                        <div className="grid grid-cols-2 gap-x-2 sm:grid-cols-3">
                          {(["pieces", "weight", "rate", "shape", "quality", "color", "size", "accessories", "description"] as const).map((f) => {
                            const fields = (draft.fields || {}) as Record<string, boolean>;
                            return (
                              <Check
                                key={f}
                                checked={Boolean(fields[f])}
                                onChange={(v) => patch("fields", { ...fields, [f]: v })}
                                label={f === "color" ? "Colour" : f.charAt(0).toUpperCase() + f.slice(1)}
                              />
                            );
                          })}
                        </div>
                      </div>
                      <Check checked={bool("stockMaintain")} onChange={(v) => patch("stockMaintain", v)} label="Keep stock for this material" />
                      <div className="grid gap-3 sm:grid-cols-3">
                        {([
                          ["weightMinus", "Own weight below zero"],
                          ["clientWtMinus", "Client weight below zero"],
                          ["pcsMinus", "Pieces below zero"],
                        ] as const).map(([key, label]) => (
                          <Field key={key} label={label}>
                            <Select value={str(key) || "Allow"} onChange={(e) => patch(key, e.target.value as MinusRule)}>
                              {(Object.keys(MINUS_LABEL) as MinusRule[]).map((m) => <option key={m} value={m}>{MINUS_LABEL[m]}</option>)}
                            </Select>
                          </Field>
                        ))}
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        {numberField("Weight decimals", "decimals", { min: 0, max: 6 })}
                        <div className="self-end">
                          <Check checked={bool("weightInCarat")} onChange={(v) => patch("weightInCarat", v)} label="Weight is in carat" hint="1 ct = 0.2 g" />
                        </div>
                      </div>
                    </div>
                  )}

                  {rawTab === "formula" && (
                    <div className="space-y-3">
                      <div className="space-y-2 rounded-lg border border-[var(--line)] p-2.5">
                        {([
                          ["considerForSetting", "formula", "Setting charge"],
                          ["considerForMaking", "makingFormula", "Making charge"],
                          ["considerForHandling", "handlingFormula", "Handling charge"],
                        ] as const).map(([flag, formulaKey, label]) => (
                          <div key={flag} className="grid grid-cols-[minmax(0,1fr)_150px] items-center gap-2">
                            <Check checked={bool(flag)} onChange={(v) => patch(flag, v)} label={label} />
                            <Select
                              aria-label={`${label} formula`}
                              className="disabled:cursor-not-allowed disabled:bg-[var(--mist)] disabled:text-[var(--muted)]"
                              disabled={!bool(flag)}
                              value={str(formulaKey) || "Rate*Weight"}
                              onChange={(e) => patch(formulaKey, e.target.value as RawFormulaMode)}
                            >
                              {(Object.keys(FORMULA_LABEL) as RawFormulaMode[]).map((m) => <option key={m} value={m}>{FORMULA_LABEL[m]}</option>)}
                            </Select>
                          </div>
                        ))}
                      </div>
                      <div className="grid gap-x-2 sm:grid-cols-2">
                        <Check checked={bool("wtRangeWiseRate")} onChange={(v) => patch("wtRangeWiseRate", v)} label="Rate changes by weight range" />
                        <Check checked={bool("allowItemWiseFormula")} onChange={(v) => patch("allowItemWiseFormula", v)} label="Allow a different formula per item" />
                      </div>
                      {rawPreview && (
                        <div className="rounded-lg bg-[var(--mist)] p-3">
                          <div className="mb-2 text-sm font-medium text-[var(--ink)]">Try the formula</div>
                          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                            <Field label={`Weight (${bool("weightInCarat") ? "ct" : "g"})`}><Input type="number" inputMode="decimal" step="0.001" value={testWt} onChange={(e) => setTestWt(Number(e.target.value))} /></Field>
                            <Field label="Pieces"><Input type="number" inputMode="numeric" value={testPcs} onChange={(e) => setTestPcs(Number(e.target.value))} /></Field>
                            <Field label="Setting rate"><Input type="number" inputMode="decimal" value={testRate} onChange={(e) => setTestRate(Number(e.target.value))} /></Field>
                            <Field label="Making rate"><Input type="number" inputMode="decimal" value={testMakingRate} onChange={(e) => setTestMakingRate(Number(e.target.value))} /></Field>
                            <Field label="Handling rate"><Input type="number" inputMode="decimal" value={testHandlingRate} onChange={(e) => setTestHandlingRate(Number(e.target.value))} /></Field>
                          </div>
                          <dl className="mt-3 space-y-1 text-sm">
                            {([
                              ["Setting", "considerForSetting", rawPreview.settingAmt],
                              ["Making", "considerForMaking", rawPreview.makingAmt],
                              ["Handling", "considerForHandling", rawPreview.handlingAmt],
                            ] as const).map(([label, flag, amt]) => (
                              <div key={label} className="flex justify-between gap-3">
                                <dt className="text-[var(--muted)]">{label}</dt>
                                <dd className="tabular-nums text-[var(--ink)]">{bool(flag) ? rupees(amt) : "Not charged"}</dd>
                              </div>
                            ))}
                            <div className="flex justify-between gap-3 border-t border-[var(--line)] pt-1 font-semibold">
                              <dt className="text-[var(--ink)]">Total</dt>
                              <dd className="tabular-nums text-[var(--accent-deep)]">{rupees(rawPreview.total)}</dd>
                            </div>
                          </dl>
                        </div>
                      )}
                    </div>
                  )}

                  {rawTab === "extra" && (
                    <div className="space-y-3">
                      {textField("Material group", "materialGroup", "As It Is")}
                      {textField("HSN code", "hsnId", "7102")}
                      <div className="grid gap-x-2 sm:grid-cols-2">
                        <Check checked={bool("showInPos")} onChange={(v) => patch("showInPos", v)} label="Show at the sales counter" />
                        <Check checked={bool("exportFlag")} onChange={(v) => patch("exportFlag", v)} label="Use in export bills" />
                      </div>
                    </div>
                  )}
                </>
              )}

              {section === "metalQualities" && (
                <>
                  {codeNameAlias("Quality code", "18K")}
                  <div className="grid grid-cols-2 gap-3">
                    {numberField("Purity %", "clarityPct", { step: "0.01", min: 0, max: 100 })}
                    {numberField("Manufacturing purity %", "mfgClarityPct", { step: "0.01", min: 0, max: 100 })}
                    {numberField("Export purity %", "eximClarityPct", { step: "0.01", min: 0, max: 100 })}
                    {numberField("Export mfg purity %", "eximMfgPct", { step: "0.01", min: 0, max: 100 })}
                  </div>
                  <Hint>
                    10 g of {str("code") || "this quality"} holds {((num("clarityPct") / 100) * 10).toFixed(3)} g pure metal.
                  </Hint>
                  {numberField("Wax density (metal g per 1 g wax)", "waxDensity", { step: "0.01", min: 0 })}
                  <div className="grid gap-x-2 sm:grid-cols-2">
                    <Check checked={bool("isBase")} onChange={(v) => patch("isBase", v)} label="Base quality" hint="Only one quality is base." />
                    <Check checked={bool("defaultAlias")} onChange={(v) => patch("defaultAlias", v)} label="Print alias by default" />
                    <Check checked={bool("showInPos")} onChange={(v) => patch("showInPos", v)} label="Show at the sales counter" />
                    <Check checked={bool("showInDensityMaster")} onChange={(v) => patch("showInDensityMaster", v)} label="Show in density list" />
                    <Check checked={bool("excludeFromLabourChart")} onChange={(v) => patch("excludeFromLabourChart", v)} label="Leave out of the labour chart" />
                  </div>
                </>
              )}

              {section === "metalSizes" && (
                <>
                  <Field label="Metal size group">
                    <Select value={str("groupId")} onChange={(e) => patch("groupId", e.target.value)}>
                      {mm.metalSizeGroups.length === 0 && <option value="">Add a metal size group first</option>}
                      {mm.metalSizeGroups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                    </Select>
                  </Field>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {textField("Size code", "code")}
                    {textField("Name", "name")}
                    {textField("Size in mm", "sizeMm", "0.80")}
                    {numberField("Default weight (g)", "defaultWt", { step: "0.001", min: 0 })}
                  </div>
                </>
              )}

              {(section === "metalAccessories" || section === "stoneQualityGroups") && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {textField("Code", "code")}
                  {textField("Name", "name")}
                </div>
              )}

              {section === "stoneQualities" && (
                <>
                  <Field label="Quality group">
                    <Select value={str("qualityGroupId")} onChange={(e) => patch("qualityGroupId", e.target.value)}>
                      {mm.stoneQualityGroups.length === 0 && <option value="">Add a stone quality group first</option>}
                      {mm.stoneQualityGroups.map((g) => <option key={g.id} value={g.id}>{g.name} ({g.code})</option>)}
                    </Select>
                  </Field>
                  {codeNameAlias("Quality code", "VVS-EF")}
                  <div className="grid grid-cols-2 gap-3">
                    {textField("Category", "category", "Natural")}
                    {textField("Cut", "cut", "Excellent")}
                    {textField("Colour", "color", "EF")}
                    {textField("Clarity", "clarity", "VVS")}
                  </div>
                  {numberField("Export %", "eximPct", { step: "0.01", min: 0, max: 100 })}
                  <div className="grid gap-x-2 sm:grid-cols-2">
                    <Check checked={bool("defaultAlias")} onChange={(v) => patch("defaultAlias", v)} label="Print alias by default" />
                    <Check checked={bool("showInPos")} onChange={(v) => patch("showInPos", v)} label="Show at the sales counter" />
                  </div>
                  <PickList title="Shapes" items={shapeItems} selected={ids("shapeIds")} onChange={(v) => patch("shapeIds", v)} />
                  <PickList
                    title="Raw materials"
                    items={mm.rawMaterials.filter((r) => r.rawType !== "Metal").map((r) => ({ id: r.id, label: `${r.name} (${r.code})` }))}
                    selected={ids("rawMaterialIds")}
                    onChange={(v) => patch("rawMaterialIds", v)}
                  />
                </>
              )}

              {section === "stoneSizes" && (
                <>
                  <Field label="Stone size group">
                    <Select value={str("groupId")} onChange={(e) => patch("groupId", e.target.value)}>
                      {mm.stoneSizeGroups.length === 0 && <option value="">Add a stone size group first</option>}
                      {mm.stoneSizeGroups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                    </Select>
                  </Field>
                  <div className="grid grid-cols-2 gap-3">
                    {textField("Sieve code", "code", "1-1.5")}
                    {textField("Name", "name")}
                    {textField("Size in mm", "sizeMm", "1.15")}
                    {numberField("Pointer (ct per stone)", "pointer", { step: "0.0001", min: 0 })}
                  </div>
                  {num("pointer") > 0 && <Hint>100 stones of this size weigh {(num("pointer") * 100).toFixed(2)} ct.</Hint>}
                  {textField("Stock size", "stockSize", "As It Is")}
                </>
              )}

              {section === "stoneSettings" && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    {textField("Setting code", "code", "MICRO")}
                    {textField("Setting name", "name", "Micro")}
                    {textField("Setting group", "gSettingCode", "Regular")}
                    {textField("Show in", "showIn", "[ALL]")}
                  </div>
                  <Check checked={bool("waxSettingFinishing")} onChange={(v) => patch("waxSettingFinishing", v)} label="Set in wax before casting" />
                  <div>
                    <div className="mb-1 text-xs font-medium text-[var(--muted)]">Weightage per raw material (%)</div>
                    <div className="overflow-hidden rounded-lg border border-[var(--line)]">
                      {(draft.rawWeights as StoneSettingMaster["rawWeights"] | undefined)?.length ? (
                        (draft.rawWeights as StoneSettingMaster["rawWeights"]).map((w, i) => (
                          <label key={w.rawCode} className="flex items-center justify-between gap-3 border-b border-[var(--mist)] px-2.5 py-1.5 last:border-b-0">
                            <span className="text-sm text-[var(--ink)]">
                              {w.rawName} <span className="text-xs text-[var(--muted)]">({w.rawCode})</span>
                            </span>
                            <Input
                              type="number"
                              inputMode="decimal"
                              step="0.01"
                              min={0}
                              className="w-24 text-right tabular-nums"
                              value={w.weightage}
                              onChange={(e) => {
                                const next = [...(draft.rawWeights as StoneSettingMaster["rawWeights"])];
                                next[i] = { ...w, weightage: Number(e.target.value) };
                                patch("rawWeights", next);
                              }}
                            />
                          </label>
                        ))
                      ) : (
                        <p className="px-2 py-3 text-center text-xs text-[var(--muted)]">Add a stone or diamond raw material first.</p>
                      )}
                    </div>
                  </div>
                  <Check checked={bool("allShapes")} onChange={(v) => patch("allShapes", v)} label="Works for every stone shape" />
                  {!bool("allShapes") && <PickList title="Shapes" items={shapeItems} selected={ids("shapeIds")} onChange={(v) => patch("shapeIds", v)} />}
                </>
              )}

              <div className="sticky bottom-0 -mx-4 -mb-4 flex flex-wrap items-center gap-2 rounded-b-xl border-t border-[var(--mist)] bg-[var(--panel)] px-4 py-3">
                <Button type="submit" disabled={busy || Boolean(blocker)}>
                  {busy ? "Saving…" : editingId ? "Save changes" : `Add ${meta.label.toLowerCase()}`}
                </Button>
                {editingId && (
                  <Button type="button" variant="ghost" disabled={busy} onClick={() => remove(draft)}>
                    Delete
                  </Button>
                )}
                <SaveNote msg={note.shown} blocker={blocker} />
              </div>
            </form>
          </Panel>
          </div>

          <Panel title={`${meta.label} list`} action={<span className="text-xs tabular-nums text-[var(--muted)]">{filtered.length} of {rows.length}</span>}>
            <div className="mb-3">
              <Input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by code, name, or alias" aria-label={`Search ${meta.label}`} />
            </div>
            <p className="mb-2 text-xs text-[var(--muted)]">Click a row to edit it.</p>
            <div className="max-h-[560px] overflow-auto rounded-lg border border-[var(--line)]">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 z-10 bg-[var(--mist)] text-xs text-[var(--muted)]">
                  <tr>
                    <th className="px-3 py-2 font-medium">Code</th>
                    <th className="px-3 py-2 font-medium">Name</th>
                    {showDetails && <th className="hidden px-3 py-2 font-medium sm:table-cell">Details</th>}
                    <th className="px-3 py-2 text-right font-medium"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((row) => {
                    const id = String(row.id || "");
                    const selected = id === editingId;
                    return (
                      <tr
                        key={id}
                        tabIndex={0}
                        onClick={() => selectRow(row)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") selectRow(row);
                        }}
                        className={`group cursor-pointer border-b border-[var(--mist)] last:border-b-0 focus:outline-none focus-visible:bg-[var(--mist)] ${
                          selected ? "bg-[#e6f3f2]" : "hover:bg-[var(--mist)]"
                        }`}
                      >
                        <td className="w-24 px-3 py-2 font-medium text-[var(--ink)]">{String(row.code || "")}</td>
                        <td className="px-3 py-2 text-[var(--ink)]">
                          {String(row.name || "")}
                          {!showDetails && row.alias && String(row.alias).toLowerCase() !== String(row.name || "").toLowerCase() ? (
                            <span className="block text-xs text-[var(--muted)]">Prints as {String(row.alias)}</span>
                          ) : null}
                        </td>
                        {showDetails && <td className="hidden px-3 py-2 text-xs text-[var(--muted)] sm:table-cell">{rowDetail(section, row, mm)}</td>}
                        <td className="w-20 px-3 py-2 text-right">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={(e) => {
                              e.stopPropagation();
                              remove(row);
                            }}
                            className={`rounded px-1.5 py-0.5 text-xs text-[var(--bad)] hover:bg-[var(--bad-bg)] focus-visible:opacity-100 disabled:opacity-50 ${
                              selected ? "" : "[@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-focus-visible:opacity-100"
                            }`}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={showDetails ? 4 : 3} className="px-3 py-8 text-center text-sm text-[var(--muted)]">
                        {rows.length ? "Nothing matches that search." : `No ${meta.label.toLowerCase()} yet. Add the first one with the form.`}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}

const EMPTY_RULE: BaseMetalCalcMaster = { id: "", name: "", onGrossWt: false, onNetWt: true, includedRawCodes: [] };

export function BaseMetalCalcDesk({ store, busy, exec, msg }: DeskProps) {
  const mm: MainMastersData = store.mainMasters || defaultMainMasters();
  const rules = mm.baseMetalCalcs || [];
  const [draft, setDraft] = useState<BaseMetalCalcMaster>(EMPTY_RULE);
  const [grossWt, setGrossWt] = useState(12.5);
  const [netWt, setNetWt] = useState(10.2);
  const [rawWts, setRawWts] = useState<Record<string, number>>({ D: 0.45, P: 0.3, PD: 0.2, CZ: 0.8, CS: 0.5 });

  const groupedRaws = useMemo(() => {
    const map = new Map<RawMaterialType, RawMaterialMaster[]>();
    for (const rm of mm.rawMaterials) map.set(rm.rawType, [...(map.get(rm.rawType) || []), rm]);
    return RAW_TYPES.filter((t) => map.has(t)).map((t) => [t, map.get(t) || []] as const);
  }, [mm.rawMaterials]);

  const rawByCode = new Map(mm.rawMaterials.map((r) => [r.code, r]));
  const name = draft.name.trim();
  const note = useFreshMsg(msg);
  const formRef = useRef<HTMLDivElement>(null);
  const pick = (rule: BaseMetalCalcMaster) => {
    setDraft(structuredClone(rule));
    note.dismiss();
    bringIntoView(formRef.current);
  };
  const blocker = !name ? "Enter a rule name to save." : "";

  async function save(e?: FormEvent) {
    e?.preventDefault();
    if (blocker || busy) return;
    const done = await exec("main_master_save", { section: "baseMetalCalcs", record: draft }, `Rule "${name}" ${draft.id ? "updated" : "added"}`);
    if (done) setDraft(EMPTY_RULE);
  }

  async function remove(rule: BaseMetalCalcMaster) {
    if (!window.confirm(`Delete the rule "${rule.name}"? This cannot be undone.`)) return;
    const done = await exec("main_master_delete", { section: "baseMetalCalcs", id: rule.id }, `Rule "${rule.name}" deleted`);
    if (done && draft.id === rule.id) setDraft(EMPTY_RULE);
  }

  const live = evaluateBaseMetalWeight(draft, { grossWt, netWt, rawWeightsByCode: rawWts }, mm.rawMaterials);

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
      <div ref={formRef} className="min-w-0 scroll-mt-4">
      <Panel
        title={draft.id ? "Edit rule" : "New rule"}
        action={
          draft.id ? (
            <Button type="button" variant="ghost" className="px-2.5 py-1 text-xs" onClick={() => { setDraft(EMPTY_RULE); note.dismiss(); }}>
              Start a new one
            </Button>
          ) : undefined
        }
      >
        <form className="space-y-3" onSubmit={save}>
          <Hint>A rule says which weight metal is counted on: gross or net, plus any stone weights you add back.</Hint>
          <Field label="Rule name">
            <Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="On Net Wt + Diamond" />
          </Field>
          <fieldset>
            <legend className="mb-1 text-xs font-medium text-[var(--muted)]">Start from</legend>
            <div className="grid grid-cols-2 gap-2">
              {([
                [true, "Gross weight", "Whole piece as weighed"],
                [false, "Net weight", "Gross minus stones"],
              ] as const).map(([gross, label, hint]) => {
                const active = gross ? draft.onGrossWt : draft.onNetWt;
                return (
                  <label
                    key={label}
                    className={`cursor-pointer rounded-lg border px-3 py-2 transition-colors ${
                      active ? "border-[var(--accent)] bg-[#e6f3f2]" : "border-[var(--line)] hover:bg-[var(--mist)]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="base-on"
                      className="sr-only"
                      checked={active}
                      onChange={() => setDraft({ ...draft, onGrossWt: gross, onNetWt: !gross })}
                    />
                    <span className="block text-sm font-medium text-[var(--ink)]">{label}</span>
                    <span className="block text-xs text-[var(--muted)]">{hint}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>
          <div>
            <div className="mb-1 text-xs font-medium text-[var(--muted)]">Add these weights back · {draft.includedRawCodes.length || "none"} chosen</div>
            <div className="max-h-72 space-y-2 overflow-y-auto rounded-lg border border-[var(--line)] p-2">
              {groupedRaws.map(([type, items]) => (
                <div key={type}>
                  <div className="px-1.5 text-xs font-semibold text-[var(--ink)]">{type}</div>
                  {items.map((rm) => (
                    <Check
                      key={rm.id}
                      checked={draft.includedRawCodes.includes(rm.code)}
                      onChange={() => setDraft({ ...draft, includedRawCodes: toggleIn(draft.includedRawCodes, rm.code) })}
                      label={`${rm.name} (${rm.code})`}
                      hint={rm.weightInCarat ? "Entered in carat, added as grams" : undefined}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t border-[var(--mist)] pt-3">
            <Button type="submit" disabled={busy || Boolean(blocker)}>{busy ? "Saving…" : draft.id ? "Save changes" : "Add rule"}</Button>
            {draft.id && (
              <Button type="button" variant="ghost" disabled={busy} onClick={() => remove(draft)}>
                Delete
              </Button>
            )}
            <SaveNote msg={note.shown} blocker={blocker} />
          </div>
        </form>
      </Panel>
      </div>

      <div className="min-w-0 space-y-4">
        <Panel title="Check the rule">
          <Hint>Uses the rule in the form, saved or not. Change the weights to see the result.</Hint>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Field label="Gross weight (g)"><Input type="number" inputMode="decimal" step="0.001" value={grossWt} onChange={(e) => setGrossWt(Number(e.target.value))} /></Field>
            <Field label="Net weight (g)"><Input type="number" inputMode="decimal" step="0.001" value={netWt} onChange={(e) => setNetWt(Number(e.target.value))} /></Field>
            {draft.includedRawCodes.map((code) => {
              const rm = rawByCode.get(code);
              return (
                <Field key={code} label={`${rm?.name || code} (${rm?.weightInCarat ? "ct" : "g"})`}>
                  <Input
                    type="number"
                    inputMode="decimal"
                    step="0.001"
                    value={rawWts[code] ?? 0}
                    onChange={(e) => setRawWts({ ...rawWts, [code]: Number(e.target.value) })}
                  />
                </Field>
              );
            })}
          </div>
          <dl className="mt-3 space-y-1 rounded-lg bg-[var(--mist)] px-3 py-2.5 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-[var(--muted)]">{draft.onGrossWt ? "Gross weight" : "Net weight"}</dt>
              <dd className="tabular-nums text-[var(--ink)]">{live.base.toFixed(3)} g</dd>
            </div>
            {live.parts.map((part) => (
              <div key={part.code} className="flex justify-between gap-3">
                <dt className="text-[var(--muted)]">
                  + {rawByCode.get(part.code)?.name || part.code}
                  {part.carat ? ` (${part.entered} ct × ${CARAT_TO_GRAM})` : ""}
                </dt>
                <dd className="tabular-nums text-[var(--ink)]">{part.grams.toFixed(3)} g</dd>
              </div>
            ))}
            <div className="flex justify-between gap-3 border-t border-[var(--line)] pt-1 font-semibold">
              <dt className="text-[var(--ink)]">Base metal weight</dt>
              <dd className="tabular-nums text-[var(--accent-deep)]">{live.total.toFixed(3)} g</dd>
            </div>
          </dl>
        </Panel>

        <Panel title="Saved rules" action={<span className="text-xs tabular-nums text-[var(--muted)]">{rules.length}</span>}>
          <p className="mb-2 text-xs text-[var(--muted)]">Click a rule to edit or check it.</p>
          <div className="overflow-auto rounded-lg border border-[var(--line)]">
            <table className="w-full text-left text-sm">
              <thead className="bg-[var(--mist)] text-xs text-[var(--muted)]">
                <tr>
                  <th className="px-3 py-2 font-medium">Rule</th>
                  <th className="px-3 py-2 font-medium">Starts from</th>
                  <th className="px-3 py-2 font-medium">Adds back</th>
                  <th className="px-3 py-2 text-right font-medium"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {rules.map((r) => (
                  <tr
                    key={r.id}
                    tabIndex={0}
                    onClick={() => pick(r)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") pick(r);
                    }}
                    className={`cursor-pointer border-b border-[var(--mist)] last:border-b-0 focus:outline-none focus-visible:bg-[var(--mist)] ${
                      draft.id === r.id ? "bg-[#e6f3f2]" : "hover:bg-[var(--mist)]"
                    }`}
                  >
                    <td className="px-3 py-2 font-medium text-[var(--ink)]">{r.name}</td>
                    <td className="px-3 py-2"><Badge tone={r.onGrossWt ? "warn" : "good"}>{r.onGrossWt ? "Gross" : "Net"}</Badge></td>
                    <td className="px-3 py-2 text-xs text-[var(--muted)]">
                      {r.includedRawCodes.length ? r.includedRawCodes.map((c) => rawByCode.get(c)?.name || c).join(", ") : "Nothing"}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={(e) => {
                          e.stopPropagation();
                          remove(r);
                        }}
                        className="rounded px-1.5 py-0.5 text-xs text-[var(--bad)] hover:bg-[var(--bad-bg)] disabled:opacity-50"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
                {rules.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-3 py-8 text-center text-sm text-[var(--muted)]">No rules yet. Add the first one with the form.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </div>
  );
}

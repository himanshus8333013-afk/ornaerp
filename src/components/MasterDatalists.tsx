import { defaultMainMasters, type MainMastersData } from "@/lib/main-masters";

export const MASTER_LIST_IDS = {
  category: "mm-categories",
  metal: "mm-metal-qualities",
  color: "mm-metal-colors",
  stoneShape: "mm-stone-shapes",
  stoneColor: "mm-stone-colors",
  stoneSize: "mm-stone-sizes",
  stoneClarity: "mm-stone-clarity",
} as const;

/** Suggestions from Main master for free-text inputs. Typed values stay allowed. */
export function MasterDatalists({ mm }: { mm?: MainMastersData }) {
  const data = mm || defaultMainMasters();
  const clarities = [...new Set(data.stoneQualities.map((q) => q.clarity || q.code).filter(Boolean))];
  return (
    <>
      <datalist id={MASTER_LIST_IDS.category}>
        {data.categories.map((c) => (
          <option key={c.id} value={c.name}>{c.code}</option>
        ))}
      </datalist>
      <datalist id={MASTER_LIST_IDS.metal}>
        {data.metalQualities.map((q) => (
          <option key={q.id} value={q.code}>{`${q.name} · ${q.clarityPct}%`}</option>
        ))}
      </datalist>
      <datalist id={MASTER_LIST_IDS.color}>
        {data.metalColors.map((c) => (
          <option key={c.id} value={c.code}>{c.name}</option>
        ))}
      </datalist>
      <datalist id={MASTER_LIST_IDS.stoneShape}>
        {data.stoneShapes.map((s) => (
          <option key={s.id} value={s.code}>{s.name}</option>
        ))}
      </datalist>
      <datalist id={MASTER_LIST_IDS.stoneColor}>
        {data.stoneColors.map((c) => (
          <option key={c.id} value={c.code}>{c.name}</option>
        ))}
      </datalist>
      <datalist id={MASTER_LIST_IDS.stoneSize}>
        {data.stoneSizes.map((s) => (
          <option key={s.id} value={s.code}>{`${s.sizeMm || s.name} · ${s.pointer} ct`}</option>
        ))}
      </datalist>
      <datalist id={MASTER_LIST_IDS.stoneClarity}>
        {clarities.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
    </>
  );
}

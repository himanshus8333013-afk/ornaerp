import { defaultMainMasters, type MainMastersData } from "@/lib/main-masters";

export const MASTER_LIST_IDS = {
  category: "mm-categories",
  metal: "mm-metal-qualities",
  color: "mm-metal-colors",
} as const;

/** Suggestions from Main master for free-text category, metal, and colour inputs. Typed values stay allowed. */
export function MasterDatalists({ mm }: { mm?: MainMastersData }) {
  const data = mm || defaultMainMasters();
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
    </>
  );
}

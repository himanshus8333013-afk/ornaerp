"use client";

import { useState } from "react";
import { useStore } from "@/lib/client";
import { list, n, s, useDo } from "@/lib/ext";
import { uid } from "@/lib/money";
import { Badge, Button, Empty, Field, Input, PageHeader, Panel, Select, Stat } from "@/components/ui";
import { Notice } from "@/components/desk";
import { DenseRow, DenseTable, ImagePreview, dtd, dtx, num } from "@/components/mfg-desk";
import { DeskGuide } from "@/components/DeskGuide";
import { defaultMainMasters, qualityForMetal } from "@/lib/main-masters";

const sameText = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export default function StylesPage() {
  const { store, loading, error, run } = useStore();
  const { msg, busy, exec } = useDo(run);
  const [selectedId, setSelectedId] = useState("");
  const [styleNo, setStyleNo] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [subCategory, setSubCategory] = useState("");
  const [collectionIds, setCollectionIds] = useState<string[]>([]);
  const [brand, setBrand] = useState("");
  const [gender, setGender] = useState("");
  const [makeType, setMakeType] = useState("");
  const [metal, setMetal] = useState("");
  const [color, setColor] = useState("");
  const [gross, setGross] = useState(12);
  const [net, setNet] = useState(10.8);
  const [pure, setPure] = useState(7);
  const [diaPcs, setDiaPcs] = useState(24);
  const [diaWt, setDiaWt] = useState(1.2);
  const [sizeLabel, setSizeLabel] = useState("");
  const [sizeMetal, setSizeMetal] = useState(10);
  const [sizeStone, setSizeStone] = useState(1);
  const [sizes, setSizes] = useState<{ size: string; metalWt: number; stoneWt: number }[]>([]);
  const [imageNote, setImageNote] = useState("");
  const [imageDataUrl, setImageDataUrl] = useState("");
  const [active, setActive] = useState(true);
  const [q, setQ] = useState("");

  if (loading) return <Empty>Loading…</Empty>;
  if (error || !store) return <Empty>{error || "Failed"}</Empty>;

  const styles = list(store, "styleMasters");
  const filtered = styles.filter((st) => {
    if (!q) return true;
    return `${s(st.styleNo)} ${s(st.name)} ${s(st.category)}`.toLowerCase().includes(q.toLowerCase());
  });
  const selected = styles.find((st) => st.id === selectedId);
  const mm = store.mainMasters || defaultMainMasters();
  const quality = qualityForMetal(mm, metal);
  const categoryRow = mm.categories.find((c) => sameText(c.name, category) || sameText(c.code, category));
  const subOptions = categoryRow ? mm.subCategories.filter((x) => x.categoryId === categoryRow.id) : [];
  const sizeOptions = mm.itemSizes.filter((z) => !categoryRow || !z.categoryIds.length || z.categoryIds.includes(categoryRow.id));
  const collectionGroups = mm.collectionGroups
    .filter((g) => !categoryRow || !g.categoryIds.length || g.categoryIds.includes(categoryRow.id))
    .map((g) => ({ group: g, items: mm.collections.filter((c) => c.collectionGroupId === g.id) }))
    .filter((g) => g.items.length);
  const usedSizes = new Set(sizes.map((z) => z.size.toLowerCase()));
  const nameOf = (rows: { code: string; name: string }[], v: unknown) => rows.find((r) => sameText(r.code, s(v)) || sameText(r.name, s(v)))?.name || s(v);

  const pickCategory = (next: string) => {
    setCategory(next);
    const row = mm.categories.find((c) => c.name === next);
    setSubCategory("");
    if (row) {
      setCollectionIds((prev) =>
        prev.filter((cid) => {
          const group = mm.collectionGroups.find((g) => g.id === mm.collections.find((c) => c.id === cid)?.collectionGroupId);
          return group && (!group.categoryIds.length || group.categoryIds.includes(row.id));
        }),
      );
      setSizes((prev) => prev.filter((z) => {
        const sz = mm.itemSizes.find((x) => sameText(x.code, z.size));
        return sz && (!sz.categoryIds.length || sz.categoryIds.includes(row.id));
      }));
    }
  };

  const toggleCollection = (groupId: string, cid: string, single: boolean) => {
    setCollectionIds((prev) => {
      if (prev.includes(cid)) return prev.filter((x) => x !== cid);
      if (!single) return [...prev, cid];
      const sameGroup = new Set(mm.collections.filter((c) => c.collectionGroupId === groupId).map((c) => c.id));
      return [...prev.filter((x) => !sameGroup.has(x)), cid];
    });
  };

  const reset = () => {
    setSelectedId("");
    setStyleNo("");
    setName("");
    setCategory("");
    setSubCategory("");
    setCollectionIds([]);
    setBrand("");
    setGender("");
    setMakeType("");
    setMetal("");
    setColor("");
    setSizes([]);
    setImageNote("");
    setImageDataUrl("");
    setActive(true);
  };

  const load = (id: string) => {
    const st = styles.find((x) => x.id === id);
    if (!st) return;
    setSelectedId(id);
    setStyleNo(s(st.styleNo));
    setName(s(st.name));
    setCategory(nameOf(mm.categories, st.category));
    setSubCategory(nameOf(mm.subCategories, st.subCategory));
    setCollectionIds(Array.isArray(st.collectionIds) ? st.collectionIds.map(String) : []);
    setBrand(s(st.brand));
    setGender(s(st.gender));
    setMakeType(s(st.makeType));
    setMetal(s(st.metal));
    setColor(s(st.color));
    setGross(n(st.defaultGrossWt));
    setNet(n(st.defaultNetWt));
    setPure(n(st.defaultPureWt));
    setDiaPcs(n(st.defaultDiaPcs));
    setDiaWt(n(st.defaultDiaWt));
    setSizes(Array.isArray(st.sizes) ? st.sizes.map((z) => ({ size: s(z.size), metalWt: n(z.metalWt), stoneWt: n(z.stoneWt) })) : []);
    setImageNote(s(st.imageNote));
    setImageDataUrl(s(st.imageDataUrl));
    setActive(st.active !== false);
  };

  const blocker = !styleNo.trim() ? "Enter a style number." : !categoryRow ? "Choose a category." : !quality ? "Choose a metal quality." : "";

  const save = async () => {
    if (blocker) return;
    const done = await exec(
      "upsert_style",
      {
        style: {
          id: selectedId || uid("st"),
          styleNo: styleNo.trim(),
          name: name || styleNo,
          category,
          subCategory,
          collectionIds,
          brand,
          gender,
          makeType,
          metal,
          color,
          defaultGrossWt: gross,
          defaultNetWt: net,
          defaultPureWt: pure,
          defaultDiaPcs: diaPcs,
          defaultDiaWt: diaWt,
          sizes,
          imageNote,
          imageDataUrl: imageDataUrl || undefined,
          active,
        },
      },
      "Style saved",
    );
    if (done && !selectedId) reset();
  };

  const remove = async () => {
    if (!selectedId || !window.confirm(`Delete style "${styleNo}"? This cannot be undone.`)) return;
    const done = await exec("delete_style", { id: selectedId }, `Style ${styleNo} deleted`);
    if (done) reset();
  };

  const onFile = (file?: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setImageDataUrl(String(reader.result || ""));
      setImageNote(file.name);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div>
      <PageHeader title="Style master" subtitle="Style, sizes, and defaults used by a product order." />
      <DeskGuide desk="styles" />
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Styles" value={String(styles.length)} />
        <Stat label="Active" value={String(styles.filter((st) => st.active !== false).length)} />
        <Stat label="With image" value={String(styles.filter((st) => st.imageDataUrl).length)} />
      </div>
      <Notice msg={msg} />

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_280px]">
        <div className="space-y-4">
          <Panel title={selectedId ? `Edit ${styleNo}` : "New style"}>
            <div className="grid gap-3 md:grid-cols-3">
              <Field label="Style no"><Input value={styleNo} onChange={(e) => setStyleNo(e.target.value)} /></Field>
              <Field label="Name"><Input value={name} onChange={(e) => setName(e.target.value)} /></Field>
              <Field label="Category">
                <Select value={categoryRow?.name || ""} onChange={(e) => pickCategory(e.target.value)}>
                  <option value="">Choose a category</option>
                  {mm.categories.map((c) => <option key={c.id} value={c.name}>{c.name} ({c.code})</option>)}
                </Select>
                {category && !categoryRow ? <p className="mt-1 text-xs text-[var(--bad)]">&quot;{category}&quot; is not in the Main master. Pick a category.</p> : null}
              </Field>
              <Field label="Sub category">
                <Select value={subCategory} disabled={!subOptions.length} onChange={(e) => setSubCategory(e.target.value)}>
                  <option value="">{categoryRow ? (subOptions.length ? "None" : "No sub categories for this category") : "Choose a category first"}</option>
                  {subOptions.map((x) => <option key={x.id} value={x.name}>{x.name} ({x.code})</option>)}
                </Select>
              </Field>
              <Field label="Metal quality">
                <Select value={metal} onChange={(e) => setMetal(e.target.value)}>
                  <option value="">Choose a metal quality</option>
                  {mm.metalQualities.map((q) => <option key={q.id} value={q.code}>{q.code} · {q.clarityPct}%</option>)}
                  {metal && !mm.metalQualities.some((q) => q.code === metal) ? <option value={metal}>{metal}{quality ? ` (reads as ${quality.code})` : " (not in master)"}</option> : null}
                </Select>
              </Field>
              <Field label="Metal colour">
                <Select value={color} onChange={(e) => setColor(e.target.value)}>
                  <option value="">Not set</option>
                  {mm.metalColors.map((c) => <option key={c.id} value={c.code}>{c.name} ({c.code})</option>)}
                  {color && !mm.metalColors.some((c) => c.code === color) ? <option value={color}>{color} (not in master)</option> : null}
                </Select>
              </Field>
              <Field label="Brand">
                <Select value={brand} onChange={(e) => setBrand(e.target.value)}>
                  <option value="">Not set</option>
                  {mm.brandMasters.map((b) => <option key={b.id} value={b.code}>{b.name}</option>)}
                </Select>
              </Field>
              <Field label="Gender">
                <Select value={gender} onChange={(e) => setGender(e.target.value)}>
                  <option value="">Not set</option>
                  {mm.genderMasters.map((g) => <option key={g.id} value={g.code}>{g.name}</option>)}
                </Select>
              </Field>
              <Field label="Make type">
                <Select value={makeType} onChange={(e) => setMakeType(e.target.value)}>
                  <option value="">Not set</option>
                  {mm.makeTypes.map((m) => <option key={m.id} value={m.code}>{m.name}</option>)}
                </Select>
              </Field>
              <Field label="Gross / Net / Pure">
                <div className="flex gap-1">
                  <Input type="number" step="0.001" value={gross} onChange={(e) => setGross(Number(e.target.value))} />
                  <Input type="number" step="0.001" value={net} onChange={(e) => setNet(Number(e.target.value))} />
                  <Input type="number" step="0.001" value={pure} onChange={(e) => setPure(Number(e.target.value))} />
                </div>
                {quality ? (
                  <button
                    type="button"
                    className="mt-1 text-xs text-[var(--accent)] hover:underline"
                    onClick={() => setPure(Math.round(net * quality.clarityPct * 10) / 1000)}
                  >
                    Pure from {quality.code} {quality.clarityPct}%: {(Math.round(net * quality.clarityPct * 10) / 1000).toFixed(3)} g
                  </button>
                ) : null}
              </Field>
              <Field label="Dia pcs"><Input type="number" value={diaPcs} onChange={(e) => setDiaPcs(Number(e.target.value))} /></Field>
              <Field label="Dia wt"><Input type="number" step="0.001" value={diaWt} onChange={(e) => setDiaWt(Number(e.target.value))} /></Field>
              <Field label="Image note"><Input value={imageNote} onChange={(e) => setImageNote(e.target.value)} /></Field>
              <Field label="Image file">
                <Input type="file" accept="image/*" onChange={(e) => onFile(e.target.files?.[0])} />
              </Field>
              <Field label="Status">
                <label className="flex h-10 cursor-pointer items-center gap-2 text-sm">
                  <input type="checkbox" className="h-4 w-4 accent-[var(--accent)]" checked={active} onChange={(e) => setActive(e.target.checked)} />
                  Active (shows in product orders)
                </label>
              </Field>
            </div>
            {collectionGroups.length ? (
              <fieldset className="mt-4">
                <legend className="mb-1.5 text-[13px] font-medium text-[var(--ink-soft)]">Collections</legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  {collectionGroups.map(({ group, items }) => (
                    <div key={group.id} className="rounded-lg border border-[var(--line)] p-2.5">
                      <div className="mb-1 text-xs font-semibold text-[var(--ink)]">
                        {group.name}
                        <span className="ml-1 font-normal text-[var(--muted)]">{group.notAllowDuplicate ? "· pick one" : "· pick any"}</span>
                      </div>
                      {items.map((c) => (
                        <label key={c.id} className="flex cursor-pointer items-center gap-2 rounded px-1 py-1 text-sm hover:bg-[var(--mist)]">
                          <input
                            type="checkbox"
                            className="h-4 w-4 accent-[var(--accent)]"
                            checked={collectionIds.includes(c.id)}
                            onChange={() => toggleCollection(group.id, c.id, group.notAllowDuplicate)}
                          />
                          {c.name}
                        </label>
                      ))}
                    </div>
                  ))}
                </div>
              </fieldset>
            ) : null}
            <div className="mt-3 grid gap-2 md:grid-cols-4">
              <Field label="Size">
                <Select value={sizeLabel} onChange={(e) => setSizeLabel(e.target.value)}>
                  <option value="">{sizeOptions.length ? "Choose a size" : "No sizes for this category"}</option>
                  {sizeOptions.filter((z) => !usedSizes.has(z.code.toLowerCase())).map((z) => <option key={z.id} value={z.code}>{z.name}</option>)}
                </Select>
              </Field>
              <Field label="Metal wt"><Input type="number" step="0.001" value={sizeMetal} onChange={(e) => setSizeMetal(Number(e.target.value))} /></Field>
              <Field label="Stone wt"><Input type="number" step="0.001" value={sizeStone} onChange={(e) => setSizeStone(Number(e.target.value))} /></Field>
              <div className="flex items-end">
                <Button
                  type="button"
                  variant="ghost"
                  disabled={!sizeLabel || usedSizes.has(sizeLabel.toLowerCase())}
                  onClick={() => {
                    setSizes((prev) => [...prev, { size: sizeLabel, metalWt: sizeMetal, stoneWt: sizeStone }]);
                    setSizeLabel("");
                  }}
                >
                  Add size
                </Button>
              </div>
            </div>
            {sizes.length ? (
              <ul className="mt-2 flex flex-wrap gap-2 text-xs">
                {sizes.map((z, i) => (
                  <li key={`${z.size}-${i}`} className="rounded border border-[var(--line)] px-2 py-1">
                    {z.size}: metal {z.metalWt} / stone {z.stoneWt}
                    <button type="button" className="ml-2 underline" onClick={() => setSizes((p) => p.filter((_, j) => j !== i))}>×</button>
                  </li>
                ))}
              </ul>
            ) : null}
            <div className="mt-3 flex gap-2">
              <Button type="button" disabled={busy || Boolean(blocker)} onClick={save}>Save style</Button>
              <Button type="button" variant="ghost" onClick={reset}>New</Button>
              {selectedId ? <Button type="button" variant="ghost" className="text-[var(--bad)]" disabled={busy} onClick={remove}>Delete</Button> : null}
              {blocker ? <span className="self-center text-xs text-[var(--muted)]">{blocker}</span> : null}
            </div>
          </Panel>

          <div className="flex gap-2">
            <Input className="max-w-xs" placeholder="Search styles…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <DenseTable headers={["Style", "Name", "Category", "Metal", "Gross", "Dia", "Sizes", "Active", ""]}>
            {filtered.map((st) => (
              <DenseRow key={s(st.id)} selected={s(st.id) === selectedId} onClick={() => load(s(st.id))}>
                <td className={dtx}>{s(st.styleNo)}</td>
                <td className={dtx}>{s(st.name)}</td>
                <td className={dtx}>{s(st.category)}</td>
                <td className={dtx}>{s(st.metal)}/{s(st.color)}</td>
                <td className={dtd}>{num(st.defaultGrossWt)}</td>
                <td className={dtd}>{n(st.defaultDiaPcs)}/{num(st.defaultDiaWt)}</td>
                <td className={dtd}>{Array.isArray(st.sizes) ? st.sizes.length : 0}</td>
                <td className={dtx}>{st.active !== false ? <Badge tone="good">Active</Badge> : <Badge>Off</Badge>}</td>
                <td className={dtx}>
                  <Button type="button" variant="ghost" className="!px-2 !py-1 text-xs" onClick={(e) => { e.stopPropagation(); load(s(st.id)); }}>Edit</Button>
                </td>
              </DenseRow>
            ))}
          </DenseTable>
        </div>
        <div>
          <ImagePreview
            note={styleNo || "Style preview"}
            subtitle={name || "Master"}
            src={imageDataUrl || s(selected?.imageDataUrl) || undefined}
          />
          <Panel title="PO tip" className="mt-3">
            <p className="text-xs text-[var(--muted)]">Open PO Order → Items and pick a style from Style master to fill metal / diamond defaults.</p>
            <Select className="mt-2" value="" onChange={(e) => load(e.target.value)}>
              <option value="">Jump to style…</option>
              {styles.map((st) => <option key={s(st.id)} value={s(st.id)}>{s(st.styleNo)}</option>)}
            </Select>
          </Panel>
        </div>
      </div>
    </div>
  );
}

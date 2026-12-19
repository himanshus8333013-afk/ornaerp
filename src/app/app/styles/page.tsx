"use client";

import { useState } from "react";
import { useStore } from "@/lib/client";
import { list, n, s, useDo } from "@/lib/ext";
import { uid } from "@/lib/money";
import { Badge, Button, Empty, Field, Input, PageHeader, Panel, Select, Stat, Textarea } from "@/components/ui";
import { Notice } from "@/components/desk";
import { DenseRow, DenseTable, ImagePreview, dtd, dtx, num } from "@/components/mfg-desk";
import { DeskGuide } from "@/components/DeskGuide";
import { MASTER_LIST_IDS, MasterDatalists } from "@/components/MasterDatalists";
import { qualityForMetal } from "@/lib/main-masters";

export default function StylesPage() {
  const { store, loading, error, run } = useStore();
  const { msg, busy, exec } = useDo(run);
  const [selectedId, setSelectedId] = useState("");
  const [styleNo, setStyleNo] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("DIAMOND NECKLACE SETS");
  const [metal, setMetal] = useState("G14K");
  const [color, setColor] = useState("YG");
  const [gross, setGross] = useState(12);
  const [net, setNet] = useState(10.8);
  const [pure, setPure] = useState(7);
  const [diaPcs, setDiaPcs] = useState(24);
  const [diaWt, setDiaWt] = useState(1.2);
  const [sizeLabel, setSizeLabel] = useState("16");
  const [sizeMetal, setSizeMetal] = useState(10);
  const [sizeStone, setSizeStone] = useState(1);
  const [sizes, setSizes] = useState<{ size: string; metalWt: number; stoneWt: number }[]>([]);
  const [imageNote, setImageNote] = useState("");
  const [imageDataUrl, setImageDataUrl] = useState("");
  const [q, setQ] = useState("");

  if (loading) return <Empty>Loading…</Empty>;
  if (error || !store) return <Empty>{error || "Failed"}</Empty>;

  const styles = list(store, "styleMasters");
  const filtered = styles.filter((st) => {
    if (!q) return true;
    return `${s(st.styleNo)} ${s(st.name)} ${s(st.category)}`.toLowerCase().includes(q.toLowerCase());
  });
  const selected = styles.find((st) => st.id === selectedId);
  const quality = qualityForMetal(store.mainMasters, metal);

  const load = (id: string) => {
    const st = styles.find((x) => x.id === id);
    if (!st) return;
    setSelectedId(id);
    setStyleNo(s(st.styleNo));
    setName(s(st.name));
    setCategory(s(st.category));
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
  };

  const save = async () => {
    if (!styleNo.trim()) return;
    await exec(
      "upsert_style",
      {
        style: {
          id: selectedId || uid("st"),
          styleNo: styleNo.trim(),
          name: name || styleNo,
          category,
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
          active: true,
        },
      },
      "Style saved",
    );
    if (!selectedId) {
      setStyleNo("");
      setName("");
      setSizes([]);
      setImageDataUrl("");
    }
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
              <Field label="Category"><Input list={MASTER_LIST_IDS.category} value={category} onChange={(e) => setCategory(e.target.value)} /></Field>
              <Field label="Metal"><Input list={MASTER_LIST_IDS.metal} value={metal} onChange={(e) => setMetal(e.target.value)} /></Field>
              <Field label="Color"><Input list={MASTER_LIST_IDS.color} value={color} onChange={(e) => setColor(e.target.value)} /></Field>
              <MasterDatalists mm={store.mainMasters} />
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
              <Field label="Notes"><Textarea rows={2} value={imageNote} onChange={(e) => setImageNote(e.target.value)} /></Field>
            </div>
            <div className="mt-3 grid gap-2 md:grid-cols-4">
              <Field label="Size"><Input value={sizeLabel} onChange={(e) => setSizeLabel(e.target.value)} /></Field>
              <Field label="Metal wt"><Input type="number" step="0.001" value={sizeMetal} onChange={(e) => setSizeMetal(Number(e.target.value))} /></Field>
              <Field label="Stone wt"><Input type="number" step="0.001" value={sizeStone} onChange={(e) => setSizeStone(Number(e.target.value))} /></Field>
              <div className="flex items-end">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setSizes((prev) => [...prev, { size: sizeLabel, metalWt: sizeMetal, stoneWt: sizeStone }])}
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
              <Button type="button" disabled={busy || !styleNo.trim()} onClick={save}>Save style</Button>
              <Button type="button" variant="ghost" onClick={() => { setSelectedId(""); setStyleNo(""); setSizes([]); setImageDataUrl(""); }}>New</Button>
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

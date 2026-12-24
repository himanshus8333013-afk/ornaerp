import type { JewelryPiece, JewelryPieceStatus, JewelryTxnKind, StoreData, User } from "./types";
import { normalizeMainMasters, qualityForMetal } from "./main-masters";
import { todayISO, uid } from "./money";

const STATUSES: JewelryPieceStatus[] = ["stock", "sold", "memo_out", "broken", "lost", "repair"];
const text = (v: unknown) => (v === undefined || v === null ? "" : String(v).trim());
const same = (a: string, b: string) => a.trim().toUpperCase() === b.trim().toUpperCase();
const round3 = (v: number) => Math.round(v * 1000) / 1000;

function amountIn(v: unknown, label: string) {
  if (v === undefined || v === null || v === "") return 0;
  const n = Number(v);
  if (!Number.isFinite(n)) throw new Error(`${label} must be a number`);
  if (n < 0) throw new Error(`${label} cannot be below 0`);
  return n;
}

function nextTagNo(pieces: JewelryPiece[]) {
  const used = new Set(pieces.map((p) => p.tagNo.toUpperCase()));
  let n = 1000 + pieces.length;
  while (used.has(`TG-${n}`)) n += 1;
  return `TG-${n}`;
}

/** Saves a finished piece with category, metal quality, and colour taken from the Main master. */
export function saveJewelryPiece(data: StoreData, p: Record<string, unknown>, user?: User | null) {
  const input = (p.piece || {}) as Partial<JewelryPiece>;
  const id = text(input.id);
  const existing = id ? data.jewelryPieces.find((x) => x.id === id) : undefined;
  const merged = { ...existing, ...input } as Partial<JewelryPiece>;
  const mm = normalizeMainMasters(data.mainMasters);

  const styleNo = text(merged.styleNo).toUpperCase();
  if (!styleNo) throw new Error("Enter the style number");

  const categoryIn = text(merged.category);
  if (!categoryIn) throw new Error("Choose a category");
  const category = mm.categories.find((c) => same(c.name, categoryIn) || same(c.code, categoryIn) || (c.alias && same(c.alias, categoryIn)));
  if (!category) throw new Error(`Category "${categoryIn}" is not in the Category master. Add it there first.`);

  const metalIn = text(merged.metal);
  if (!metalIn) throw new Error("Choose the metal quality");
  const quality = qualityForMetal(mm, metalIn);
  if (!quality) throw new Error(`Metal "${metalIn}" does not match any Metal quality in the master`);

  const colorIn = text(merged.color);
  const color = colorIn ? mm.metalColors.find((c) => same(c.code, colorIn) || same(c.name, colorIn) || (c.alias && same(c.alias, colorIn))) : undefined;
  if (colorIn && !color) throw new Error(`Colour "${colorIn}" is not in the Metal colour master`);

  const grossWt = round3(amountIn(merged.grossWt, "Gross weight"));
  const netWt = round3(amountIn(merged.netWt, "Net weight"));
  const pureWt = round3(amountIn(merged.pureWt, "Pure weight"));
  if (grossWt <= 0) throw new Error("Gross weight must be above 0");
  if (netWt > grossWt) throw new Error("Net weight cannot be more than gross weight");
  if (pureWt > netWt) throw new Error("Pure weight cannot be more than net weight");
  const diaPcs = amountIn(merged.diaPcs, "Diamond pieces");
  if (!Number.isInteger(diaPcs)) throw new Error("Diamond pieces must be a whole number");
  const diaWt = round3(amountIn(merged.diaWt, "Diamond weight"));
  if (diaWt > 0 && diaPcs === 0) throw new Error("Enter diamond pieces for the diamond weight");
  const amount = Math.round(amountIn(merged.amount, "Amount") * 100) / 100;

  const status = (text(merged.status) || "stock") as JewelryPieceStatus;
  if (!STATUSES.includes(status)) throw new Error("Unknown piece status");
  const kind = (text(p.txnKind) || "inward") as JewelryTxnKind;
  if (!["opening", "inward"].includes(kind)) throw new Error("Use Opening or Inward when saving a piece");

  const others = data.jewelryPieces.filter((x) => x.id !== existing?.id);
  const tagNo = (text(merged.tagNo) || nextTagNo(data.jewelryPieces)).toUpperCase();
  if (others.some((x) => x.tagNo.toUpperCase() === tagNo)) throw new Error(`Tag ${tagNo} is already used`);
  const branchId = text(merged.branchId) || data.branches[0]?.id || "";
  if (branchId && !data.branches.some((b) => b.id === branchId)) throw new Error("That branch no longer exists");

  const piece: JewelryPiece = {
    ...(existing || {}),
    ...input,
    id: existing?.id || id || uid("jp"),
    tagNo,
    styleNo,
    category: category.name,
    metal: quality.code,
    color: color?.code || "",
    grossWt,
    netWt,
    pureWt,
    diaPcs,
    diaWt,
    amount,
    partyName: text(merged.partyName) || "Self stock",
    branchId,
    status,
    acknowledged: merged.acknowledged ?? false,
    createdAt: existing?.createdAt || text(merged.createdAt) || todayISO(),
  };
  if (existing) Object.assign(existing, piece);
  else data.jewelryPieces.unshift(piece);

  data.jewelryTxns.unshift({
    id: uid("jt"),
    kind,
    pieceId: piece.id,
    tagNo: piece.tagNo,
    partyName: piece.partyName,
    metal: piece.metal,
    grossWt: piece.grossWt,
    amount: piece.amount,
    note: text(p.note) || piece.status,
    at: new Date().toISOString(),
    userId: user?.id || "",
    userName: user?.name || "User",
  });
  return piece;
}

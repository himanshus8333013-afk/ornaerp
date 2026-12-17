export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/** "22K" → 0.9167, "916" → 0.916, "999" → 0.999 */
export function purityFactor(purity: string): number {
  const p = String(purity || "").trim().toUpperCase();
  const k = p.match(/^(\d{1,2})\s*K/);
  if (k) return Math.min(1, Number(k[1]) / 24);
  const num = Number(p.replace(/[^0-9.]/g, ""));
  if (!num) return 1;
  if (num <= 1) return num;
  if (num <= 100) return num / 100;
  return Math.min(1, num / 1000);
}

export function inr(n: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(n);
}

export function grams(n: number): string {
  return `${round2(n).toFixed(3)} g`;
}

export function uid(prefix = "id"): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-4)}`;
}

export function todayISO(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function addMonths(isoDate: string, months: number): string {
  const d = new Date(isoDate + "T00:00:00");
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
}

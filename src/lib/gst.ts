import { purityFactor, round2 } from "./money";
import type { InventoryItem, InvoiceLine } from "./types";

export function fineFrom(netWeight: number, purity: string): number {
  return round2(netWeight * purityFactor(purity));
}

export function lineFromItem(
  item: InventoryItem,
  qty: number,
  gstPercent: number,
  hsn: string,
  overrides?: { wastagePercent?: number; labourFixed?: number; makingChargePerGram?: number; discount?: number },
): InvoiceLine {
  const netWeight = round2(item.netWeight * qty);
  const fineWeight = round2((item.fineWeight || fineFrom(item.netWeight, item.purity)) * qty);
  const rate = item.ratePerGram;
  const metalValue = round2(netWeight * rate);
  const wastagePct = overrides?.wastagePercent ?? item.wastagePercent;
  const wastageAmount = round2(metalValue * (wastagePct / 100));
  const making = overrides?.makingChargePerGram ?? item.makingChargePerGram;
  const labourFixed = overrides?.labourFixed ?? item.labourFixed;
  const labour = round2(labourFixed * qty + making * netWeight);
  const polish = round2((item.polishCharge || 0) * qty);
  const discount = round2(overrides?.discount || 0);
  const taxable = round2(metalValue + wastageAmount + labour + polish - discount);
  const half = gstPercent / 2;
  const cgst = round2(Math.max(0, taxable) * (half / 100));
  const sgst = round2(Math.max(0, taxable) * (half / 100));
  const total = round2(Math.max(0, taxable) + cgst + sgst);
  return {
    itemId: item.id,
    name: item.name,
    qty,
    netWeight,
    fineWeight,
    ratePerGram: rate,
    labour,
    polish,
    wastageAmount,
    discount,
    taxable: Math.max(0, taxable),
    cgst,
    sgst,
    total,
    hsn,
  };
}

export function sumInvoice(lines: InvoiceLine[]) {
  const subtotal = round2(lines.reduce((s, l) => s + l.taxable, 0));
  const cgst = round2(lines.reduce((s, l) => s + l.cgst, 0));
  const sgst = round2(lines.reduce((s, l) => s + l.sgst, 0));
  const discountTotal = round2(lines.reduce((s, l) => s + l.discount, 0));
  const raw = round2(subtotal + cgst + sgst);
  const grandTotal = Math.round(raw);
  const roundOff = round2(grandTotal - raw);
  return { subtotal, cgst, sgst, discountTotal, grandTotal, roundOff };
}

/** English months + approx Hindi (lunar month ≈ 30 days) dual interest. */
export function girviInterestDue(
  principal: number,
  monthlyRate: number,
  startDate: string,
  calendarMode: "english" | "hindi" | "both" = "english",
  asOf = new Date(),
): { english: number; hindi: number; billed: number; monthsEn: number; monthsHi: number } {
  const start = new Date(startDate + "T00:00:00");
  const monthsEn = Math.max(
    1,
    (asOf.getFullYear() - start.getFullYear()) * 12 + (asOf.getMonth() - start.getMonth()) + (asOf.getDate() >= start.getDate() ? 0 : -1) + 1,
  );
  const days = Math.max(1, Math.floor((asOf.getTime() - start.getTime()) / 86400000));
  const monthsHi = Math.max(1, Math.ceil(days / 30));
  const english = round2(principal * (monthlyRate / 100) * monthsEn);
  const hindi = round2(principal * (monthlyRate / 100) * monthsHi);
  const billed = calendarMode === "hindi" ? hindi : calendarMode === "both" ? Math.max(english, hindi) : english;
  return { english, hindi, billed, monthsEn, monthsHi };
}

export function gstr1Rows(invoices: { number: string; createdAt: string; customerId: string; subtotal: number; cgst: number; sgst: number; grandTotal: number }[]) {
  return invoices.map((inv) => ({
    invoiceNo: inv.number,
    date: inv.createdAt.slice(0, 10),
    taxable: inv.subtotal,
    cgst: inv.cgst,
    sgst: inv.sgst,
    invoiceValue: inv.grandTotal,
  }));
}

export function gstr3bSummary(invoices: { subtotal: number; cgst: number; sgst: number; grandTotal: number }[]) {
  const taxable = round2(invoices.reduce((s, i) => s + i.subtotal, 0));
  const cgst = round2(invoices.reduce((s, i) => s + i.cgst, 0));
  const sgst = round2(invoices.reduce((s, i) => s + i.sgst, 0));
  return { taxable, cgst, sgst, totalTax: round2(cgst + sgst), invoiceValue: round2(invoices.reduce((s, i) => s + i.grandTotal, 0)) };
}

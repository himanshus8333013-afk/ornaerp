/** CSV / print helpers for manufacturing desks */

export function exportCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const esc = (v: string | number) => {
    const s = String(v ?? "");
    if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const body = [headers.map(esc).join(","), ...rows.map((r) => r.map(esc).join(","))].join("\n");
  const blob = new Blob([body], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function printHtml(title: string, bodyHtml: string) {
  const w = window.open("", "_blank", "width=900,height=700");
  if (!w) return;
  w.opener = null;
  w.document.write(`<!doctype html><html><head><title>${title}</title>
    <style>
      body{font-family:system-ui,sans-serif;padding:24px;color:#15241c}
      h1{font-size:20px;margin:0 0 8px}
      .meta{color:#6d6558;font-size:12px;margin-bottom:16px}
      table{border-collapse:collapse;width:100%;font-size:12px}
      th,td{border:1px solid #d3c9b8;padding:6px 8px;text-align:left}
      th{background:#e7e0d4}
      .ticket{border:2px solid #15241c;padding:16px;max-width:360px}
      @media print{button{display:none}}
    </style></head><body>
    <button onclick="window.print()">Print</button>
    ${bodyHtml}
    </body></html>`);
  w.document.close();
}

export function printBagTicket(bag: {
  bagNo: string;
  styleNo: string;
  orderNo: string;
  clientName: string;
  goldQty: string;
  grossWt: number;
  netWtB: number;
  pureWt: number;
  diaPcs: number;
  diaWt: number;
  department?: string;
}) {
  printHtml(
    `Bag ${bag.bagNo}`,
    `<div class="ticket">
      <h1>BAG TICKET · ${bag.bagNo}</h1>
      <div class="meta">OrnaERP Manufacturing</div>
      <table>
        <tr><th>Style</th><td>${bag.styleNo}</td></tr>
        <tr><th>Order</th><td>${bag.orderNo}</td></tr>
        <tr><th>Client</th><td>${bag.clientName}</td></tr>
        <tr><th>Dept</th><td>${bag.department || "—"}</td></tr>
        <tr><th>Metal</th><td>${bag.goldQty}</td></tr>
        <tr><th>Gross / Net / Pure</th><td>${bag.grossWt} / ${bag.netWtB} / ${bag.pureWt}</td></tr>
        <tr><th>Dia pcs / wt</th><td>${bag.diaPcs} / ${bag.diaWt}</td></tr>
      </table>
      <p style="margin-top:16px;font-size:11px;color:#6d6558">Barcode: BAG-${bag.bagNo}</p>
    </div>`,
  );
}

export function printPo(po: {
  orderNo: string;
  clientName: string;
  orderDate: string;
  remarks: string;
  lines: {
    styleNo: string;
    category: string;
    qty: number;
    metal: string;
    grossWt: number;
    diaPcs: number;
    diaWt: number;
  }[];
}) {
  const rows = po.lines
    .map(
      (l) =>
        `<tr><td>${l.styleNo}</td><td>${l.category}</td><td>${l.qty}</td><td>${l.metal}</td><td>${l.grossWt}</td><td>${l.diaPcs}</td><td>${l.diaWt}</td></tr>`,
    )
    .join("");
  printHtml(
    `PO ${po.orderNo}`,
    `<h1>Purchase Order ${po.orderNo}</h1>
     <div class="meta">${po.clientName} · ${po.orderDate}<br/>${po.remarks || ""}</div>
     <table><thead><tr><th>Style</th><th>Category</th><th>Qty</th><th>Metal</th><th>Gross</th><th>Dia pcs</th><th>Dia wt</th></tr></thead>
     <tbody>${rows}</tbody></table>`,
  );
}

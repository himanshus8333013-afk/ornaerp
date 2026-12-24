import { todayISO } from "./money";
import type { OpeningStock, StockItem, StockTag, StoreData } from "./types";

export type StockViewId =
  | "openingLoose"
  | "openingMetal"
  | "openingDiamond"
  | "openingApproval"
  | "approvalLoose"
  | "stockJournal"
  | "seriesJournal"
  | "inHand"
  | "approvalTags"
  | "completeTags"
  | "seriesTag"
  | "query"
  | "arrival"
  | "issue"
  | "tagSummary"
  | "calculator"
  | "stockList"
  | "tagStock"
  | "itemWise"
  | "ageWise"
  | "modify"
  | "tagProfit"
  | "reorder"
  | "dayClose"
  | "wtSearch"
  | "printing"
  | "history"
  | "wtWiseStock"
  | "wtWiseSale"
  | "qualityWtStock"
  | "saleDetail"
  | "labour"
  | "seriesLabour"
  | "tagCodeRates"
  | "taggingCodes"
  | "tagExtra"
  | "wtArrival"
  | "qualityWtSale"
  | "rateBook"
  | "wtRange"
  | "supplierAge"
  | "tagGen"
  | "dailyMoves";

export type StockViewFilters = {
  query: string;
  weightFrom: number;
  weightTo: number;
  minAge: number;
};

export type StockViewTable = {
  headers: string[];
  rows: string[][];
  note: string;
};

export const STOCK_VIEWS: { id: StockViewId; label: string }[] = [
  { id: "openingLoose", label: "Opening loose jewellery" },
  { id: "openingMetal", label: "Opening metal" },
  { id: "openingDiamond", label: "Opening diamond and stone" },
  { id: "openingApproval", label: "Stock on approval" },
  { id: "approvalLoose", label: "Approval loose" },
  { id: "stockJournal", label: "Stock journal" },
  { id: "seriesJournal", label: "Stock journal series" },
  { id: "inHand", label: "Tag in hand" },
  { id: "approvalTags", label: "Tag approval" },
  { id: "completeTags", label: "Complete tags" },
  { id: "seriesTag", label: "Tagging series" },
  { id: "query", label: "Tag query" },
  { id: "arrival", label: "Tag arrival" },
  { id: "issue", label: "Tag issue" },
  { id: "tagSummary", label: "Tag summary" },
  { id: "calculator", label: "Tag calculator" },
  { id: "stockList", label: "Stock list" },
  { id: "tagStock", label: "Tag stock list" },
  { id: "itemWise", label: "Item wise stock" },
  { id: "ageWise", label: "Age wise stock" },
  { id: "modify", label: "Tag modification" },
  { id: "tagProfit", label: "Tag profit" },
  { id: "reorder", label: "Reorder level" },
  { id: "dayClose", label: "Tag day close" },
  { id: "wtSearch", label: "Weight search" },
  { id: "printing", label: "Tag printing" },
  { id: "history", label: "Tag history" },
  { id: "wtWiseStock", label: "Weight wise stock" },
  { id: "wtWiseSale", label: "Weight wise sale" },
  { id: "qualityWtStock", label: "Quality weight wise stock" },
  { id: "saleDetail", label: "Sale detail" },
  { id: "labour", label: "Labour rates" },
  { id: "seriesLabour", label: "Labour series" },
  { id: "tagCodeRates", label: "Tag code rates" },
  { id: "taggingCodes", label: "Tagging codes" },
  { id: "tagExtra", label: "Tag extra weight" },
  { id: "wtArrival", label: "Weight wise arrival" },
  { id: "qualityWtSale", label: "Quality weight wise sale" },
  { id: "rateBook", label: "Rate book" },
  { id: "wtRange", label: "Weight range stock" },
  { id: "supplierAge", label: "Supplier age wise stock" },
  { id: "tagGen", label: "Tag generation" },
  { id: "dailyMoves", label: "Daily in and out" },
];

const n3 = (value: number) => (Math.round((value + Number.EPSILON) * 1000) / 1000).toFixed(3);
const n2 = (value: number) => (Math.round((value + Number.EPSILON) * 100) / 100).toFixed(2);

function ageDays(iso: string) {
  const day = String(iso || "").slice(0, 10);
  const then = Date.parse(day);
  const now = Date.parse(todayISO());
  if (!Number.isFinite(then) || !Number.isFinite(now)) return 0;
  return Math.max(0, Math.round((now - then) / 86400000));
}

function weightBucket(net: number) {
  if (net < 5) return "0 to 5 g";
  if (net < 10) return "5 to 10 g";
  if (net < 20) return "10 to 20 g";
  if (net < 50) return "20 to 50 g";
  return "50 g and above";
}

function ageBucket(days: number) {
  if (days <= 30) return "0 to 30 days";
  if (days <= 90) return "31 to 90 days";
  if (days <= 180) return "91 to 180 days";
  return "181 days and above";
}

function itemOf(items: StockItem[], tag: StockTag) {
  return items.find((item) => item.id === tag.itemId) || items.find((item) => item.name === tag.itemName);
}

function qualityOf(items: StockItem[], tag: StockTag) {
  const item = itemOf(items, tag);
  return item?.quality || item?.stamp || tag.stamp || tag.designCode || "Unmarked";
}

function supplierOf(tag: StockTag) {
  return tag.supplierName || tag.partyName || "Unassigned";
}

function saleOf(data: StoreData, tag: StockTag) {
  if (tag.saleAmount && tag.saleAmount > 0) return tag.saleAmount;
  const gst = (data.gstDocs || []).find((doc) => doc.kind === "sale" && doc.status === "posted" && doc.tagNo === tag.tagNo);
  if (gst) return gst.grandTotal;
  const retail = (data.retailSales || []).find((sale) => sale.status === "sold" && sale.tagNo === tag.tagNo);
  if (retail) return retail.amount;
  const piece = (data.jewelryPieces || []).find((row) => row.tagNo === tag.tagNo);
  return piece?.amount || 0;
}

function passWeight(net: number, filters: StockViewFilters) {
  if (filters.weightFrom > 0 && net + 0.0005 < filters.weightFrom) return false;
  if (filters.weightTo > 0 && net - 0.0005 > filters.weightTo) return false;
  return true;
}

function passAge(days: number, filters: StockViewFilters) {
  return filters.minAge <= 0 || days >= filters.minAge;
}

function passQuery(cells: string[], filters: StockViewFilters) {
  const query = filters.query.trim().toLowerCase();
  if (!query) return true;
  return cells.join(" ").toLowerCase().includes(query);
}

function tagCells(tag: StockTag) {
  return [
    tag.tagNo,
    tag.itemName || "",
    tag.designCode,
    tag.bagNo,
    n3(tag.grossWt),
    n3(tag.netWt),
    n2(tag.tunch),
    n3(tag.fineWt),
    tag.status.replace("_", " "),
    tag.partyName || "—",
    tag.boxNo || "—",
    tag.site || "—",
    String(ageDays(tag.createdAt)),
  ];
}

const TAG_HEADERS = ["Tag", "Item", "Design", "Bag", "Gross", "Net", "Tunch", "Fine", "Status", "Party", "Box", "Site", "Age"];

function openingRows(rows: OpeningStock[], filters: StockViewFilters) {
  return rows
    .filter((row) => passWeight(row.netWt, filters))
    .map((row) => [row.name, row.site || "—", row.stamp || "—", n3(row.grossWt), n3(row.netWt), n2(row.tunch), n3(row.fineWt), String(row.qty), n2(row.amount), row.partyName || "—", row.date])
    .filter((cells) => passQuery(cells, filters));
}

const OPEN_HEADERS = ["Name", "Site", "Stamp", "Gross", "Net", "Tunch", "Fine", "Qty", "Amount", "Party", "Date"];

function seriesRows(data: StoreData, match: RegExp, filters: StockViewFilters) {
  const series = data.voucherSeries || [];
  const rows = series
    .filter((row) => match.test(`${row.kind} ${row.prefix}`))
    .map((row) => [row.kind, row.prefix, String(row.nextNo)]);
  const shown = (rows.length ? rows : series.map((row) => [row.kind, row.prefix, String(row.nextNo)])).filter((cells) => passQuery(cells, filters));
  return shown;
}

export function stockViewTable(data: StoreData, view: StockViewId, filters: StockViewFilters): StockViewTable {
  const items = data.stockItems || [];
  const tags = data.stockTags || [];
  const openings = data.openingStocks || [];
  const approvals = data.approvalStocks || [];
  const journals = data.stockJournals || [];

  if (view === "openingLoose") {
    return { headers: OPEN_HEADERS, rows: openingRows(openings.filter((row) => row.kind === "loose"), filters), note: "Loose jewellery opening stock posted for this shop." };
  }
  if (view === "openingMetal") {
    return { headers: OPEN_HEADERS, rows: openingRows(openings.filter((row) => row.kind === "metal"), filters), note: "Metal opening stock. A matching material lot receives the net weight when opening is posted." };
  }
  if (view === "openingDiamond") {
    const lots = (data.diamondLots || [])
      .map((row) => [row.name, row.clarity, row.shape, row.size, row.colour, row.lab, n3(row.carat), n2(row.rate), n2(row.value)])
      .filter((cells) => passQuery(cells, filters));
    return {
      headers: ["Stone", "Clarity", "Shape", "Size", "Colour", "Lab", "Carat", "Rate", "Value"],
      rows: lots.length ? lots : openingRows(openings.filter((row) => row.kind === "diamond"), filters),
      note: "Diamond and stone lots, or diamond opening stock when no stone lot is saved.",
    };
  }
  if (view === "openingApproval" || view === "approvalLoose") {
    const openApprovals = openings.filter((row) => row.kind === "approval");
    const live = approvals
      .filter((row) => (view === "approvalLoose" ? true : row.status === "out"))
      .map((row) => [row.number, row.tagNo, row.partyName, n3(row.netWt), row.status, row.date])
      .filter((cells) => passQuery(cells, filters));
    if (view === "approvalLoose" && !live.length) {
      return { headers: OPEN_HEADERS, rows: openingRows(openApprovals, filters), note: "Approval opening stock on this desk." };
    }
    return { headers: ["No", "Tag", "Party", "Net", "Status", "Date"], rows: live, note: view === "approvalLoose" ? "Approval tags, including returned rows." : "Tags still out on approval." };
  }
  if (view === "stockJournal") {
    const rows = journals
      .filter((row) => passWeight(row.netWt, filters))
      .map((row) => [
        row.number,
        row.fromItem,
        row.toItem,
        n3(row.netWt),
        row.lines ? n3(row.lossWt ?? 0) : "—",
        !row.lines ? "Item note" : row.status === "cancelled" ? "Cancelled" : "Posted",
        row.note || "—",
        row.date,
      ])
      .filter((cells) => passQuery(cells, filters));
    return { headers: ["No", "From", "To", "Net", "Loss", "Status", "Note", "Date"], rows, note: "Stock journal converts lot stock from one material into another. Post and cancel on Material lots." };
  }
  if (view === "seriesJournal") {
    return { headers: ["Kind", "Prefix", "Next"], rows: seriesRows(data, /journal|stock/i, filters), note: "Journal and stock series. Login edits the prefix and next number." };
  }
  if (view === "seriesTag") {
    return { headers: ["Kind", "Prefix", "Next"], rows: seriesRows(data, /tag/i, filters), note: "Tagging series. Login edits the prefix and next number." };
  }
  if (view === "seriesLabour") {
    return { headers: ["Kind", "Prefix", "Next"], rows: seriesRows(data, /labou?r/i, filters), note: "Labour series. Login edits the prefix and next number." };
  }

  const tagViews = new Set<StockViewId>(["inHand", "approvalTags", "completeTags", "query", "arrival", "issue", "tagStock", "modify", "tagExtra", "tagGen", "wtRange", "wtSearch"]);
  if (tagViews.has(view)) {
    let rows = tags;
    if (view === "inHand" || view === "arrival" || view === "wtRange" || view === "wtSearch") rows = rows.filter((tag) => tag.status === "in_stock");
    if (view === "issue") rows = rows.filter((tag) => tag.status === "issued");
    if (view === "completeTags") rows = rows.filter((tag) => tag.status === "sold" || tag.status === "melted");
    if (view === "approvalTags") {
      const out = new Set(approvals.filter((row) => row.status === "out").map((row) => row.tagId));
      rows = rows.filter((tag) => tag.status === "issued" || out.has(tag.id));
    }
    if (view === "tagExtra") rows = rows.filter((tag) => (tag.extraWt || 0) > 0);
    if (view === "wtSearch") {
      const weight = Number(filters.query);
      if (Number.isFinite(weight) && filters.query.trim()) {
        rows = rows.filter((tag) => Math.abs(tag.netWt - weight) <= 0.05 || Math.abs(tag.grossWt - weight) <= 0.05);
      }
    }
    const shown = rows
      .filter((tag) => passWeight(tag.netWt, filters) && passAge(ageDays(tag.createdAt), filters))
      .map(tagCells)
      .filter((cells) => (view === "wtSearch" && Number.isFinite(Number(filters.query)) && filters.query.trim() ? true : passQuery(cells, filters)));
    const notes: Partial<Record<StockViewId, string>> = {
      inHand: "Tags currently in hand.",
      approvalTags: "Issued tags and tags still out on approval.",
      completeTags: "Sold and melted tags.",
      query: "Search tag, item, design, party, box, or site.",
      arrival: "Tags that arrived into stock.",
      issue: "Tags issued to a party.",
      tagStock: "Every tag on this shop.",
      modify: "In-stock tags that can still be modified.",
      tagExtra: "Tags with extra weight saved.",
      tagGen: "Tags created on this shop.",
      wtRange: "In-hand tags inside the weight from and weight to values.",
      wtSearch: "In-hand tags whose net or gross is within 0.050 g of the search weight.",
    };
    const source = view === "modify" ? shown.filter((cells) => cells[8] === "in stock") : shown;
    if (view === "tagGen") {
      source.sort((a, b) => Number(b[12]) - Number(a[12]));
    }
    return { headers: TAG_HEADERS, rows: source, note: notes[view] || "Tag list." };
  }

  if (view === "tagSummary") {
    const groups = ["in_stock", "issued", "sold", "melted"].map((status) => {
      const rows = tags.filter((tag) => tag.status === status);
      return [status.replace("_", " "), String(rows.length), n3(rows.reduce((sum, tag) => sum + tag.netWt, 0)), n3(rows.reduce((sum, tag) => sum + tag.fineWt, 0))];
    }).filter((cells) => passQuery(cells, filters));
    return { headers: ["Status", "Tags", "Net", "Fine"], rows: groups, note: "Tag counts and weight by status." };
  }

  if (view === "calculator") {
    return { headers: ["Field", "Value"], rows: [], note: "Enter gross, less, tunch, rate, and labour. Fine is net × tunch / 100." };
  }

  if (view === "stockList") {
    const rows = items
      .map((item) => {
        const held = tags.filter((tag) => tag.status === "in_stock" && (tag.itemId === item.id || tag.itemName === item.name));
        return [item.code, item.name, item.metal, item.stamp, n2(item.purity), String(held.length), n3(held.reduce((sum, tag) => sum + tag.netWt, 0)), String(item.reorderLevel || 0), item.active ? "Active" : "Inactive"];
      })
      .filter((cells) => passQuery(cells, filters));
    return { headers: ["Code", "Item", "Metal", "Stamp", "Purity", "Tags", "Net", "Reorder", "Status"], rows, note: "Item stock with in-hand tag count and net weight." };
  }

  if (view === "itemWise") {
    const map = new Map<string, StockTag[]>();
    for (const tag of tags.filter((row) => row.status === "in_stock" && passWeight(row.netWt, filters))) {
      const key = tag.itemName || itemOf(items, tag)?.name || tag.designCode || "Unassigned";
      map.set(key, [...(map.get(key) || []), tag]);
    }
    const rows = [...map.entries()]
      .map(([name, rowsFor]) => [name, String(rowsFor.length), n3(rowsFor.reduce((sum, tag) => sum + tag.netWt, 0)), n3(rowsFor.reduce((sum, tag) => sum + tag.fineWt, 0))])
      .filter((cells) => passQuery(cells, filters));
    return { headers: ["Item", "Tags", "Net", "Fine"], rows, note: "In-hand stock grouped by item." };
  }

  if (view === "ageWise") {
    const map = new Map<string, StockTag[]>();
    for (const tag of tags.filter((row) => row.status === "in_stock")) {
      const days = ageDays(tag.createdAt);
      if (!passAge(days, filters) || !passWeight(tag.netWt, filters)) continue;
      const key = ageBucket(days);
      map.set(key, [...(map.get(key) || []), tag]);
    }
    const rows = [...map.entries()]
      .map(([bucket, rowsFor]) => [bucket, String(rowsFor.length), n3(rowsFor.reduce((sum, tag) => sum + tag.netWt, 0)), n3(rowsFor.reduce((sum, tag) => sum + tag.fineWt, 0))])
      .filter((cells) => passQuery(cells, filters));
    return { headers: ["Age", "Tags", "Net", "Fine"], rows, note: "In-hand stock grouped by age." };
  }

  if (view === "supplierAge") {
    const map = new Map<string, StockTag[]>();
    for (const tag of tags.filter((row) => row.status === "in_stock")) {
      const days = ageDays(tag.createdAt);
      if (!passAge(days, filters) || !passWeight(tag.netWt, filters)) continue;
      const key = `${supplierOf(tag)} · ${ageBucket(days)}`;
      map.set(key, [...(map.get(key) || []), tag]);
    }
    const rows = [...map.entries()]
      .map(([key, rowsFor]) => {
        const [supplier, age] = key.split(" · ");
        return [supplier, age, String(rowsFor.length), n3(rowsFor.reduce((sum, tag) => sum + tag.netWt, 0))];
      })
      .filter((cells) => passQuery(cells, filters));
    return { headers: ["Supplier", "Age", "Tags", "Net"], rows, note: "In-hand stock by supplier and age." };
  }

  if (view === "tagProfit") {
    const rows = tags
      .filter((tag) => tag.status === "sold" && passWeight(tag.netWt, filters))
      .map((tag) => {
        const sale = saleOf(data, tag);
        const cost = tag.costAmount || 0;
        const profit = cost > 0 ? sale - cost : 0;
        return [tag.tagNo, tag.itemName || tag.designCode || "—", n3(tag.netWt), n2(cost), n2(sale), cost > 0 ? n2(profit) : "—", tag.partyName || "—"];
      })
      .filter((cells) => passQuery(cells, filters));
    return { headers: ["Tag", "Item", "Net", "Cost", "Sale", "Profit", "Party"], rows, note: "Sold tag profit uses the posted sale and the saved tag cost." };
  }

  if (view === "reorder") {
    const rows = items
      .map((item) => {
        const held = tags.filter((tag) => tag.status === "in_stock" && (tag.itemId === item.id || tag.itemName === item.name));
        const onHand = held.length;
        const net = held.reduce((sum, tag) => sum + tag.netWt, 0);
        const reorder = item.reorderLevel || 0;
        const minStock = item.minStock || 0;
        const shortTags = reorder > 0 && onHand < reorder;
        const shortWt = minStock > 0 && net < minStock;
        return { item, onHand, net, reorder, minStock, due: shortTags || shortWt };
      })
      .filter((row) => row.reorder > 0 || row.minStock > 0)
      .filter((row) => row.due)
      .map((row) => [row.item.code, row.item.name, String(row.onHand), String(row.reorder), n3(row.net), n3(row.minStock), row.due ? "Reorder" : "Ok"])
      .filter((cells) => passQuery(cells, filters));
    return { headers: ["Code", "Item", "On hand", "Reorder", "Net", "Min stock", "Flag"], rows, note: "Items below reorder tag count or minimum net weight." };
  }

  if (view === "dayClose") {
    const rows = (data.tagDayCloses || [])
      .map((row) => [row.date, String(row.inStock), String(row.issued), String(row.sold), String(row.melted), n3(row.fineWt)])
      .filter((cells) => passQuery(cells, filters));
    return { headers: ["Date", "In stock", "Issued", "Sold", "Melted", "Fine"], rows, note: "Tag day close records the tag count for that date. Books day close stays on the books desk." };
  }

  if (view === "printing") {
    const rows = (data.tagPrints || [])
      .map((row) => [row.tagNo, row.barcode, row.rfid || "—", row.hallmark || "—", row.printedAt.slice(0, 19).replace("T", " ")])
      .filter((cells) => passQuery(cells, filters));
    return { headers: ["Tag", "Barcode", "RFID", "Hallmark", "Printed"], rows, note: "Printed tags. Print itself stays on tag extras until those tools move onto this desk." };
  }

  if (view === "history") {
    const history = (data.tagHistories || []).map((row) => [row.tagNo, row.action, row.note, row.at.slice(0, 19).replace("T", " ")]);
    const seen = new Set(history.map((row) => `${row[0]}|${row[1]}|${String(row[3]).slice(0, 10)}`));
    const extra = (cells: string[]) => !seen.has(`${cells[0]}|${cells[1]}|${String(cells[3]).slice(0, 10)}`);
    const prints = (data.tagPrints || [])
      .map((row) => [row.tagNo, "print", row.barcode, row.printedAt.slice(0, 19).replace("T", " ")])
      .filter(extra);
    const moves = (data.stockTransfers || [])
      .map((row) => [row.tagNo, "transfer", `${row.fromSite} to ${row.toSite}`, row.date])
      .filter(extra);
    const boxes = (data.boxTagMoves || [])
      .map((row) => [row.tagNo, `box ${row.side}`, row.boxNo, row.date])
      .filter(extra);
    const approvalsHistory = approvals
      .map((row) => [row.tagNo, row.status === "out" ? "approval out" : "approval return", row.partyName, row.date])
      .filter(extra);
    const rows = [...history, ...prints, ...moves, ...boxes, ...approvalsHistory].filter((cells) => passQuery(cells, filters));
    return { headers: ["Tag", "Action", "Detail", "When"], rows, note: "Tag history from status, modify, box, print, transfer, and approval." };
  }

  if (view === "wtWiseStock" || view === "wtArrival") {
    const source = tags.filter((tag) => tag.status === "in_stock" && passWeight(tag.netWt, filters) && passAge(ageDays(tag.createdAt), filters));
    const map = new Map<string, StockTag[]>();
    for (const tag of source) {
      const key = weightBucket(tag.netWt);
      map.set(key, [...(map.get(key) || []), tag]);
    }
    const rows = [...map.entries()]
      .map(([bucket, rowsFor]) => [bucket, String(rowsFor.length), n3(rowsFor.reduce((sum, tag) => sum + tag.netWt, 0)), n3(rowsFor.reduce((sum, tag) => sum + tag.fineWt, 0))])
      .filter((cells) => passQuery(cells, filters));
    return { headers: ["Weight", "Tags", "Net", "Fine"], rows, note: view === "wtArrival" ? "Arrival stock grouped by net weight." : "In-hand stock grouped by net weight." };
  }

  if (view === "qualityWtStock") {
    const map = new Map<string, StockTag[]>();
    for (const tag of tags.filter((row) => row.status === "in_stock" && passWeight(row.netWt, filters))) {
      const key = `${qualityOf(items, tag)} · ${weightBucket(tag.netWt)}`;
      map.set(key, [...(map.get(key) || []), tag]);
    }
    const rows = [...map.entries()]
      .map(([key, rowsFor]) => {
        const [quality, bucket] = key.split(" · ");
        return [quality, bucket, String(rowsFor.length), n3(rowsFor.reduce((sum, tag) => sum + tag.netWt, 0))];
      })
      .filter((cells) => passQuery(cells, filters));
    return { headers: ["Quality", "Weight", "Tags", "Net"], rows, note: "In-hand stock by quality and weight." };
  }

  if (view === "wtWiseSale" || view === "qualityWtSale") {
    const sold = tags.filter((tag) => tag.status === "sold" && passWeight(tag.netWt, filters));
    const gst = (data.gstDocs || []).filter((doc) => doc.kind === "sale" && doc.status === "posted" && passWeight(doc.netWt, filters));
    const map = new Map<string, { count: number; net: number; amount: number }>();
    for (const tag of sold) {
      const key = view === "qualityWtSale" ? `${qualityOf(items, tag)} · ${weightBucket(tag.netWt)}` : weightBucket(tag.netWt);
      const current = map.get(key) || { count: 0, net: 0, amount: 0 };
      current.count += 1;
      current.net += tag.netWt;
      current.amount += saleOf(data, tag);
      map.set(key, current);
    }
    if (!sold.length) {
      for (const doc of gst) {
        const key = view === "qualityWtSale" ? `${doc.stamp || doc.itemName || "Sale"} · ${weightBucket(doc.netWt)}` : weightBucket(doc.netWt);
        const current = map.get(key) || { count: 0, net: 0, amount: 0 };
        current.count += 1;
        current.net += doc.netWt;
        current.amount += doc.grandTotal;
        map.set(key, current);
      }
    }
    const rows = [...map.entries()]
      .map(([key, row]) => (view === "qualityWtSale" ? [...key.split(" · "), String(row.count), n3(row.net), n2(row.amount)] : [key, String(row.count), n3(row.net), n2(row.amount)]))
      .filter((cells) => passQuery(cells, filters));
    return {
      headers: view === "qualityWtSale" ? ["Quality", "Weight", "Bills", "Net", "Amount"] : ["Weight", "Bills", "Net", "Amount"],
      rows,
      note: "Sale weight cuts from sold tags, or posted GST sales when no sold tag is present.",
    };
  }

  if (view === "saleDetail") {
    const gst = (data.gstDocs || [])
      .filter((doc) => doc.kind === "sale" && passWeight(doc.netWt, filters))
      .map((doc) => [doc.number, doc.partyName, doc.tagNo || "—", doc.itemName || doc.description, n3(doc.netWt), n2(doc.grandTotal), doc.status, doc.date]);
    const retail = (data.retailSales || [])
      .filter((sale) => passWeight(sale.netWt, filters))
      .map((sale) => [sale.number, sale.memberName, sale.tagNo, sale.styleNo, n3(sale.netWt), n2(sale.amount), sale.status, sale.at.slice(0, 10)]);
    const rows = [...gst, ...retail].filter((cells) => passQuery(cells, filters));
    return { headers: ["Bill", "Party", "Tag", "Item", "Net", "Amount", "Status", "Date"], rows, note: "Posted and other sale bills that carry a tag or net weight." };
  }

  if (view === "labour") {
    const rows = (data.labourRates || [])
      .map((row) => [row.partyName, row.itemName, row.stamp || "—", n2(row.tunch), n2(row.labour), n2(row.wastage), row.upon, n3(row.weightFrom || 0), n3(row.weightTo || 0)])
      .filter((cells) => passQuery(cells, filters));
    return { headers: ["Party", "Item", "Stamp", "Tunch", "Labour", "Wastage", "Upon", "From", "To"], rows, note: "Labour rates saved on production masters. This desk lists them for stock work." };
  }

  if (view === "tagCodeRates") {
    const rows = (data.partyRates || [])
      .filter((row) => row.tagCode)
      .map((row) => [row.tagCode || "", row.partyName, row.itemName || "—", n2(row.rate), n2(row.labour), n2(row.wastage || 0)])
      .filter((cells) => passQuery(cells, filters));
    return { headers: ["Tag code", "Party", "Item", "Rate", "Labour", "Wastage"], rows, note: "Party rates saved against a tag code." };
  }

  if (view === "taggingCodes") {
    const itemRows = items.filter((item) => item.taggingCode).map((item) => [item.code, item.name, item.taggingCode || "", item.groupCode || "—"]);
    const masters = (data.stockMasters || []).filter((row) => row.kind === "taggingCode").map((row) => [row.code || "—", row.name, row.code, row.itemName || "—"]);
    const rows = [...itemRows, ...masters].filter((cells) => passQuery(cells, filters));
    return { headers: ["Code", "Name", "Tagging code", "Group"], rows, note: "Tagging codes on items and stock masters." };
  }

  if (view === "rateBook") {
    const masters = (data.stockMasters || [])
      .filter((row) => row.kind === "itemRate" || row.kind === "stampRate")
      .map((row) => [row.kind === "itemRate" ? "Item rate" : "Stamp rate", row.name, row.code || "—", n2(row.rate)]);
    const lots = (data.diamondLots || []).map((row) => ["Stone lot", row.name, row.clarity, n2(row.rate)]);
    const clarity = (data.clarityRates || []).map((row) => ["Clarity", `${row.clarity} ${row.colour} ${row.size} ${row.shape}`.trim(), row.clarity, n2(row.rate)]);
    const rap = (data.rapaportRates || []).map((row) => ["Rapaport", `${row.shape} ${row.colour} ${row.clarity}`, `${n3(row.sizeFrom)}-${n3(row.sizeTo)}`, n2(row.rate)]);
    const rows = [...masters, ...lots, ...clarity, ...rap].filter((cells) => passQuery(cells, filters));
    return { headers: ["Book", "Name", "Code", "Rate"], rows, note: "Item, stamp, stone, clarity, and Rapaport rates." };
  }

  if (view === "dailyMoves") {
    const rows = (data.dailyStockMoves || [])
      .filter((row) => passWeight(row.netWt, filters))
      .map((row) => [row.number, row.itemName, row.kind, n3(row.netWt), row.note || "—", row.date])
      .filter((cells) => passQuery(cells, filters));
    return { headers: ["No", "Item", "Kind", "Net", "Note", "Date"], rows, note: "Daily stock in and out. A matching lot or stone lot is adjusted when the name matches." };
  }

  return { headers: ["View"], rows: [], note: "Choose a stock view." };
}

export function tagCalc(gross: number, less: number, tunch: number, rate: number, labour: number) {
  const net = Math.max(0, Math.round((gross - less + Number.EPSILON) * 1000) / 1000);
  const fine = Math.round((net * Math.max(0, tunch)) / 100 * 1000) / 1000;
  const metal = Math.round(fine * Math.max(0, rate) * 100) / 100;
  const amount = Math.round((metal + Math.max(0, labour)) * 100) / 100;
  return { net, fine, metal, amount };
}

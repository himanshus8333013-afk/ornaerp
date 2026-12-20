import { NextResponse } from "next/server";
import { currentUser, pushAlert, pushAudit } from "@/lib/audit";
import { fineFrom, girviInterestDue, lineFromItem, sumInvoice } from "@/lib/gst";
import { addMonths, round2, todayISO, uid } from "@/lib/money";
import { DEFAULT_QC_CHECKLIST, nextStage } from "@/lib/pipeline";
import { bagMetalWt, canManageDepartments, centralDept, nextBagNo, nextFloorBagNo, syncLotsFromCastings } from "@/lib/ghat";
import { applyProductionAction, bookBagLoss, postMetal, PRODUCTION_ACTIONS } from "@/lib/production";
import { ACCOUNT_ACTIONS, applyAccountAction, postProductionMetal } from "@/lib/accounts";
import { STOCK_ACTIONS, applyStockAction, designMatches, ensureStock, tagFromBag } from "@/lib/stock";
import { TRADE_ACTIONS, applyTradeAction } from "@/lib/trade";
import { BOOKS_ACTIONS, applyBooksAction } from "@/lib/books";
import { COMPLETE_ACTIONS, applyCompletionAction, assertRight } from "@/lib/completion";
import { MISSING_ACTIONS, applyMissingAction } from "@/lib/missing";
import { OWNER_ACTIONS, applyOwnerAction } from "@/lib/owner";
import { MAIN_MASTER_ACTIONS, applyMainMasterAction, normalizeMainMasters, validateStyleAgainstMasters } from "@/lib/main-masters";
import { readStore, resetStore, updateStore } from "@/lib/store";
import { applyOrgAction, ORG_ACTIONS, setupNeeded, setupSummary } from "@/lib/org";
import { hashPassword, publicStore } from "@/lib/passwords";
import { loadAppFile, withAppFiles } from "@/lib/app-files";
import { desksFor } from "@/lib/desks";
import { withStoreScope } from "@/lib/org-scope";
import {
  approveOrganisation,
  approvedOrg,
  ensurePlatform,
  entryDirectory,
  findLogin,
  listPlatformOrgs,
  rejectOrganisation,
  requestOrganisation,
  superDirectory,
  syncOrgEmails,
} from "@/lib/platform";
import {
  clearSessionCookie,
  isSuperSession,
  readSession,
  requireLogin,
  sessionCookie,
  sessionIdentity,
  sessionStoreId,
  withSession,
  type SessionIdentity,
} from "@/lib/session";
import type {
  Bag,
  BagType,
  BullionDeal,
  BagTypeDeptMap,
  DustCollectorType,
  JewelryPiece,
  JewelryTxn,
  KarigarMetalLedger,
  Manufacturer,
  MaterialRequisition,
  MetalAccountVoucher,
  PartyBalance,
  WaxTreeCalc,
  GhatBag,
  GhatLot,
  GhatMove,
  PipelineStage,
  QcCheckpoint,
  RecoveryTxn,
  RejectionAllocation,
  StockReconciliation,
  StyleMaster,
  WorkerAttendance,
  CatalogEntry,
  Customer,
  Department,
  Design,
  DigitalGoldTxn,
  DustLog,
  GirviLoan,
  InventoryItem,
  Karigar,
  KarigarJob,
  Lead,
  MaterialLot,
  Message,
  MfgEmployee,
  MfgOrder,
  OrderRepair,
  PayrollRun,
  ProcessMaster,
  ProductionRouting,
  PurchaseOrder,
  Quotation,
  RejectionReason,
  SchemeEnrollment,
  SchemePlan,
  StockTransfer,
  Supplier,
  User,
  WholesaleEntry,
} from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Body = { action: string; payload?: Record<string, unknown> };

const PERIOD_OPEN = new Set([
  "login_demo",
  "logout",
  "org_save_company",
  "org_save_branch",
  "org_save_departments",
  "org_add_member",
  "org_update_member",
  "org_finish_setup",
  "org_start_blank",
  "set_current_user",
  "set_freeze_date",
  "close_day",
  "close_year",
  "refresh_year",
  "change_year",
  "transfer_data",
  "import_transfer",
  "transfer_to_books",
  "renumber_vouchers",
  "streamline_tags",
  "save_tag_prefix",
  "find_duplicate_studded",
  "streamline_girvi",
  "streamline_bullion",
  "rebuild_billwise",
  "close_account",
  "apply_tag_std_wt",
  "streamline_issue_rates",
  "hisab_final",
  "save_report_snapshot",
  "verify_report_snapshot",
  "save_mail_requirement",
  "mark_mail_sent",
  "mobile_transfer",
  "repair_max_billno",
  "streamline_cash_sales",
  "compare_backup",
  "list_data_ids",
  "streamline_girvi_branch",
  "make_backup",
  "restore_backup",
  "save_user_rights",
  "set_enforce_rights",
]);

function assertOpenPeriod(
  data: { settings: { freezeDate?: string; closedDays?: string[]; closedYears?: string[] } },
  action: string,
  payload: Record<string, unknown>,
) {
  if (PERIOD_OPEN.has(action)) return;
  const raw = String(payload.date || payload.at || "").slice(0, 10);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : todayISO();
  const freeze = data.settings.freezeDate || "";
  if (freeze && date <= freeze) throw new Error(`Date ${date} is frozen`);
  if ((data.settings.closedDays || []).includes(date)) throw new Error(`Day ${date} is closed`);
  if ((data.settings.closedYears || []).includes(date.slice(0, 4))) throw new Error(`Year ${date.slice(0, 4)} is closed`);
}

const FILE_ACTIONS = new Set(["restore_backup", "compare_backup", "import_transfer"]);

export async function POST(req: Request) {
  const session = readSession(req.headers.get("cookie"));
  return withSession(session, () => withAppFiles(() => routeAction(req, session)));
}

function shopResponse(store: Awaited<ReturnType<typeof readStore>>, extra: Record<string, unknown> = {}, userId?: string) {
  const user = userId
    ? store.users.find((item) => item.id === userId && item.active) || null
    : currentUser(store);
  return {
    ...publicStore(store, user?.id || null),
    loginRequired: false,
    entryRequired: false,
    setupNeeded: setupNeeded(store),
    setup: setupSummary(store),
    superAdmin: false,
    deskRole: user?.role || "",
    allowedDesks: desksFor(user?.role),
    ...extra,
  };
}

async function routeAction(req: Request, session: SessionIdentity | null) {
  try {
    const body = (await req.json()) as Body;
    const action = body.action;
    const p = body.payload || {};
    await ensurePlatform();

    if (action === "logout") {
      const response = NextResponse.json(entryDirectory());
      response.headers.set("Set-Cookie", clearSessionCookie());
      return response;
    }

    if (action === "org_request") {
      await requestOrganisation(p);
      return NextResponse.json({ ...entryDirectory(), requestStatus: "pending" });
    }

    if (action === "login_demo") {
      const found = await findLogin(String(p.email || ""), String(p.password || ""));
      if (found.kind === "super") {
        const response = NextResponse.json(superDirectory(await listPlatformOrgs()));
        response.headers.set("Set-Cookie", sessionCookie({ kind: "super" }));
        return response;
      }
      const store = await withStoreScope(found.storeId, () =>
        updateStore((data) => {
          const user = data.users.find((item) => item.id === found.userId);
          if (!user) throw new Error("Email or password does not match");
          if (user.password && !user.password.startsWith("scrypt$")) user.password = hashPassword(String(p.password || ""));
          data.settings.currentUserId = user.id;
          return data;
        }),
      );
      const response = NextResponse.json(
        await withStoreScope(found.storeId, async () => shopResponse(store, {}, found.userId)),
      );
      response.headers.set("Set-Cookie", sessionCookie({ kind: "org", storeId: found.storeId, userId: found.userId }));
      return response;
    }

    if (session?.kind === "super" || isSuperSession()) {
      if (action === "org_approve") {
        await approveOrganisation(String(p.id || ""));
        return NextResponse.json(superDirectory(await listPlatformOrgs()));
      }
      if (action === "org_reject") {
        await rejectOrganisation(String(p.id || ""), p.note);
        return NextResponse.json(superDirectory(await listPlatformOrgs()));
      }
      throw new Error("Super admin approves organisations on the dashboard");
    }

    if (!session || session.kind !== "org") {
      return NextResponse.json({ error: "Sign in first" }, { status: 401 });
    }
    const org = await approvedOrg(session.storeId);
    if (!org) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
    return withStoreScope(session.storeId, () => handleShopAction(action, p));
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Unknown error" },
      { status: 400 },
    );
  }
}

async function handleShopAction(action: string, p: Record<string, unknown>) {
  try {
    const preview = await readStore();
    if (!currentUser(preview)) {
      return NextResponse.json({ error: "Sign in first" }, { status: 401 });
    }
    const incomplete = setupNeeded(preview);
    if (incomplete && !ORG_ACTIONS.has(action)) {
      return NextResponse.json({ error: "Finish organisation setup first" }, { status: 403 });
    }

    if (FILE_ACTIONS.has(action)) {
      const kind = action === "import_transfer" ? "transfer" : "backup";
      await loadAppFile(kind, String(p.name || ""));
    }

    if (action === "reset") {
      const current = await updateStore((data) => {
        const user = currentUser(data);
        if (!user || (user.role !== "owner" && !user.permissions.includes("*"))) {
          throw new Error("Only the owner can reset the store");
        }
      });
      void current;
      return NextResponse.json(publicStore(await resetStore()));
    }

    const store = await updateStore((data) => {
      const user = currentUser(data);
      if (!ORG_ACTIONS.has(action)) assertRight(data, action, user);
      assertOpenPeriod(data, action, p);

      if (ORG_ACTIONS.has(action)) {
        applyOrgAction(data, action, p, user);
        pushAudit(data, action, "organisation", String(p.id || p.email || ""), action);
        return data;
      }

      if (MISSING_ACTIONS.has(action)) {
        applyMissingAction(data, action, p, user);
        pushAudit(data, action, "missing", String(p.id || p.partyId || p.tagId || ""), action);
        return data;
      }

      if (MAIN_MASTER_ACTIONS.has(action)) {
        applyMainMasterAction(data, action, p);
        pushAudit(data, action, "main_master", String(p.section || ""), `${action} ${String(p.section || "")}`);
        return data;
      }
      if (OWNER_ACTIONS.has(action)) {
        applyOwnerAction(data, action, p, user);
        pushAudit(data, action, "owner", String(p.id || p.partyId || p.bankId || ""), action);
        return data;
      }

      if (COMPLETE_ACTIONS.has(action)) {
        applyCompletionAction(data, action, p, user);
        pushAudit(data, action, "complete", String(p.id || p.partyId || p.tagId || ""), action);
        return data;
      }

      if (PRODUCTION_ACTIONS.has(action)) {
        applyProductionAction(data, action, p, user);
        pushAudit(data, action, "production", String(p.bagId || p.cardId || p.id || ""), action);
        return data;
      }

      if (ACCOUNT_ACTIONS.has(action)) {
        applyAccountAction(data, action, p, user);
        pushAudit(data, action, "account", String(p.partyId || p.id || ""), action);
        return data;
      }

      if (STOCK_ACTIONS.has(action)) {
        applyStockAction(data, action, p, user);
        pushAudit(data, action, "stock", String(p.bagId || p.partyId || p.id || ""), action);
        return data;
      }

      if (TRADE_ACTIONS.has(action)) {
        applyTradeAction(data, action, p, user);
        pushAudit(data, action, "trade", String(p.memberId || p.pieceId || p.id || ""), action);
        return data;
      }

      if (BOOKS_ACTIONS.has(action)) {
        applyBooksAction(data, action, p, user);
        pushAudit(data, action, "books", String(p.memberId || p.partyId || p.id || ""), action);
        return data;
      }

      switch (action) {
        case "set_edition": {
          data.settings.edition = p.edition as typeof data.settings.edition;
          pushAudit(data, "set_edition", "settings", "edition", String(p.edition));
          break;
        }
        case "set_current_user": {
          const nextId = String(p.userId || "");
          const nextUser = data.users.find((item) => item.id === nextId && item.active);
          if (!nextUser) throw new Error("Choose an active user");
          if (requireLogin()) {
            const actor = currentUser(data);
            if (!actor || (actor.role !== "owner" && !actor.permissions.includes("*"))) {
              throw new Error("Only the owner can switch another user");
            }
          }
          data.settings.currentUserId = nextUser.id;
          break;
        }
        case "upsert_item": {
          const item = p.item as InventoryItem;
          item.fineWeight = item.fineWeight || fineFrom(item.netWeight, item.purity);
          item.tagHistory = item.tagHistory || [];
          const idx = data.inventory.findIndex((x) => x.id === item.id);
          if (idx >= 0) {
            item.tagHistory = [
              {
                id: uid("th"),
                at: new Date().toISOString(),
                userId: user?.id || "",
                userName: user?.name || "User",
                action: "edited",
                detail: "Inventory fields updated",
              },
              ...data.inventory[idx].tagHistory,
            ];
            data.inventory[idx] = item;
            pushAlert(data, "data_edit", `Inventory edited: ${item.name}`, `Barcode ${item.barcode}`);
            pushAlert(data, "owner", `Owner alert: stock edit`, `${user?.name} edited ${item.name}`);
          } else {
            item.tagHistory = [
              {
                id: uid("th"),
                at: new Date().toISOString(),
                userId: user?.id || "",
                userName: user?.name || "User",
                action: "created",
                detail: "New tag",
              },
            ];
            data.inventory.unshift(item);
          }
          pushAudit(data, "upsert_item", "inventory", item.id, item.name);
          break;
        }
        case "delete_item": {
          const id = String(p.id);
          data.inventory = data.inventory.filter((x) => x.id !== id);
          pushAudit(data, "delete_item", "inventory", id, "deleted");
          pushAlert(data, "owner", "Item deleted", `Tag ${id} removed by ${user?.name}`);
          break;
        }
        case "split_tag": {
          const tag = data.inventory.find((x) => x.id === p.tagId);
          if (!tag) throw new Error("Tag not found");
          const qty = Number(p.qty) || 1;
          const weight = Number(p.weight) || round2(tag.netWeight / 2);
          if (tag.qty < qty) throw new Error("Not enough qty to split");
          tag.qty -= qty;
          tag.netWeight = round2(Math.max(0.001, tag.netWeight - weight));
          tag.grossWeight = round2(tag.netWeight + tag.stoneWeight);
          tag.fineWeight = fineFrom(tag.netWeight, tag.purity);
          tag.tagHistory.unshift({
            id: uid("th"),
            at: new Date().toISOString(),
            userId: user?.id || "",
            userName: user?.name || "User",
            action: "split",
            detail: `Split out ${qty} pcs / ${weight}g`,
          });
          const child: InventoryItem = {
            ...tag,
            id: uid("it"),
            qty,
            netWeight: weight,
            grossWeight: round2(weight + tag.stoneWeight),
            fineWeight: fineFrom(weight, tag.purity),
            barcode: `${tag.barcode}-S`,
            huid: tag.huid ? `${tag.huid}-S` : undefined,
            status: "in_stock",
            createdAt: todayISO(),
            tagHistory: [
              {
                id: uid("th"),
                at: new Date().toISOString(),
                userId: user?.id || "",
                userName: user?.name || "User",
                action: "split_child",
                detail: `Split from ${tag.barcode}`,
              },
            ],
          };
          data.inventory.unshift(child);
          pushAudit(data, "split_tag", "inventory", tag.id, `→ ${child.id}`);
          break;
        }
        case "merge_tags": {
          const target = data.inventory.find((x) => x.id === p.targetId);
          const source = data.inventory.find((x) => x.id === p.sourceId);
          if (!target || !source) throw new Error("Tags not found");
          target.qty += source.qty;
          target.netWeight = round2(target.netWeight + source.netWeight);
          target.grossWeight = round2(target.grossWeight + source.grossWeight);
          target.fineWeight = fineFrom(target.netWeight, target.purity);
          target.tagHistory.unshift({
            id: uid("th"),
            at: new Date().toISOString(),
            userId: user?.id || "",
            userName: user?.name || "User",
            action: "merge",
            detail: `Merged ${source.barcode}`,
          });
          data.inventory = data.inventory.filter((x) => x.id !== source.id);
          pushAudit(data, "merge_tags", "inventory", target.id, `merged ${source.id}`);
          break;
        }
        case "convert_loose": {
          const tag = data.inventory.find((x) => x.id === p.tagId);
          if (!tag) throw new Error("Tag not found");
          tag.status = "loose";
          tag.tagHistory.unshift({
            id: uid("th"),
            at: new Date().toISOString(),
            userId: user?.id || "",
            userName: user?.name || "User",
            action: "loose",
            detail: "Converted to loose stock",
          });
          pushAudit(data, "convert_loose", "inventory", tag.id, tag.name);
          break;
        }
        case "simulate_rfid_scan": {
          const rfid = String(p.rfid);
          const item = data.inventory.find((x) => x.rfid === rfid);
          data.rfidScans.unshift({
            id: uid("rf"),
            rfid,
            itemId: item?.id,
            at: new Date().toISOString(),
            matched: Boolean(item),
          });
          break;
        }
        case "simulate_scale": {
          const item = data.inventory.find((x) => x.id === p.itemId);
          if (!item) throw new Error("Item not found");
          const w = round2(Number(p.weight));
          item.grossWeight = w;
          item.netWeight = round2(w - item.stoneWeight);
          item.fineWeight = fineFrom(item.netWeight, item.purity);
          item.tagHistory.unshift({
            id: uid("th"),
            at: new Date().toISOString(),
            userId: user?.id || "",
            userName: user?.name || "User",
            action: "scale",
            detail: `Weighing scale capture ${w}g`,
          });
          break;
        }
        case "upsert_customer": {
          const customer = p.customer as Customer;
          customer.pricing = customer.pricing || {};
          const idx = data.customers.findIndex((x) => x.id === customer.id);
          if (idx >= 0) data.customers[idx] = customer;
          else data.customers.unshift(customer);
          pushAudit(data, "upsert_customer", "customer", customer.id, customer.name);
          break;
        }
        case "request_otp": {
          const code = String(Math.floor(100000 + Math.random() * 900000));
          const challenge = {
            id: uid("otp"),
            purpose: String(p.purpose || "credit_sale"),
            code,
            expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
            consumed: false,
            meta: (p.meta as Record<string, unknown>) || {
              customerId: p.customerId,
              amount: p.amount,
              phone: p.phone,
            },
          };
          data.otpChallenges.unshift(challenge);
          pushAlert(data, "otp", `OTP for ${challenge.purpose}`, `Code ${code} (demo — shown in alerts)`);
          pushAlert(data, "owner", "OTP requested", `${user?.name} requested OTP for ${challenge.purpose}`);
          // return via throwing? No - we need to expose otp id. Store in alert is enough; also put on response by attaching to a known place - the full store will include otpChallenges with code for demo.
          break;
        }
        case "confirm_otp": {
          const ch = data.otpChallenges.find((x) => x.id === p.otpId || x.id === p.id);
          if (!ch) throw new Error("OTP challenge not found");
          if (ch.consumed) throw new Error("OTP already used");
          if (new Date(ch.expiresAt).getTime() < Date.now()) throw new Error("OTP expired");
          if (String(p.code) !== ch.code) throw new Error("Invalid OTP");
          ch.consumed = true;
          pushAudit(data, "confirm_otp", "otp", ch.id, ch.purpose);
          break;
        }
        case "create_invoice": {
          const customerId = String(p.customerId);
          const branchId = String(p.branchId);
          const paymentMode = (p.paymentMode || "cash") as Invoice["paymentMode"];
          const creditSale = Boolean(p.creditSale) || paymentMode === "credit";
          if (creditSale && !p.otpVerified && !p.otpChallengeId) {
            throw new Error("Credit sale requires OTP approval");
          }
          if (p.otpChallengeId) {
            const ch = data.otpChallenges.find((x) => x.id === p.otpChallengeId);
            if (!ch?.consumed) throw new Error("OTP not verified");
          }
          const customer = data.customers.find((c) => c.id === customerId);
          const linesIn = p.lines as { itemId: string; qty: number }[];
          const discountPercent = Number(p.discountPercent) || 0;
          const lines = linesIn.map((l) => {
            const item = data.inventory.find((i) => i.id === l.itemId);
            if (!item) throw new Error("Item not found");
            if (item.qty < l.qty) throw new Error(`Insufficient stock for ${item.name}`);
            const draft = lineFromItem(item, l.qty, data.settings.gstPercent, data.settings.hsnDefault, {
              wastagePercent: customer?.pricing.wastagePercent,
              labourFixed: customer?.pricing.labourFixed,
              makingChargePerGram: customer?.pricing.makingChargePerGram,
            });
            if (discountPercent > 0) {
              const disc = round2(draft.taxable * (discountPercent / 100));
              return lineFromItem(item, l.qty, data.settings.gstPercent, data.settings.hsnDefault, {
                wastagePercent: customer?.pricing.wastagePercent,
                labourFixed: customer?.pricing.labourFixed,
                makingChargePerGram: customer?.pricing.makingChargePerGram,
                discount: disc,
              });
            }
            return draft;
          });
          for (const l of linesIn) {
            const item = data.inventory.find((i) => i.id === l.itemId)!;
            item.qty -= l.qty;
            item.tagHistory.unshift({
              id: uid("th"),
              at: new Date().toISOString(),
              userId: user?.id || "",
              userName: user?.name || "User",
              action: "sold",
              detail: `Sold qty ${l.qty}`,
            });
            if (item.qty <= 0) item.status = "sold";
          }
          const totals = sumInvoice(lines);
          const insurance = round2(Number(p.insuranceAmount) || 0);
          const redeemPoints = Math.min(Number(p.redeemPoints) || 0, customer?.loyaltyPoints || 0);
          const loyaltyValue = round2(redeemPoints * (data.settings.loyaltyRedeemValue || 1));
          const grandBeforeLoyalty = round2(totals.grandTotal + insurance);
          const grandTotal = Math.max(0, Math.round(grandBeforeLoyalty - loyaltyValue));
          const number = `ORN-${String(data.invoices.length + 1).padStart(4, "0")}`;
          const shareText = [
            `${data.settings.name}`,
            `Invoice ${number}`,
            customer ? `Customer: ${customer.name}` : "",
            `Total: ₹${grandTotal}`,
            insurance ? `Insurance: ₹${insurance}` : "",
            `GSTIN: ${data.settings.gstin}`,
            "Thank you!",
          ]
            .filter(Boolean)
            .join("\n");
          const paidAmount =
            paymentMode === "credit"
              ? round2(Number(p.paidAmount) || 0)
              : grandTotal;
          data.invoices.unshift({
            id: uid("inv"),
            number,
            customerId,
            branchId,
            lines,
            subtotal: totals.subtotal,
            cgst: totals.cgst,
            sgst: totals.sgst,
            insurance,
            discountTotal: totals.discountTotal,
            loyaltyRedeemed: redeemPoints,
            roundOff: totals.roundOff,
            grandTotal,
            paymentMode,
            paidAmount,
            otpApproved: creditSale,
            createdAt: new Date().toISOString(),
            createdBy: user?.name || "User",
            shareText,
          });
          if (customer) {
            customer.loyaltyPoints = Math.max(0, customer.loyaltyPoints - redeemPoints);
            customer.loyaltyPoints += Math.floor(grandTotal / 100) * (data.settings.loyaltyEarnPer100 || 1);
          }
          data.messages.unshift({
            id: uid("msg"),
            channel: "whatsapp",
            to: customer?.phone || "",
            body: shareText,
            relatedType: "invoice",
            relatedId: number,
            status: "queued",
            createdAt: new Date().toISOString(),
          });
          pushAudit(data, "create_invoice", "invoice", number, `₹${grandTotal}`);
          break;
        }
        case "wholesale_entry": {
          const entry = p as unknown as WholesaleEntry;
          const id = uid("we");
          const party = data.customers.find((c) => c.id === entry.partyId);
          const fine = round2(Number(entry.fine) || Number(entry.weight) * ((entry.tunch || 100) / 100));
          const amount = round2(Number(entry.amount) || fine * Number(entry.rate) + Number(entry.labour || 0));
          let profit = 0;
          if (entry.type === "sale" && party) {
            const costApprox = fine * (data.metalRates.gold22k * 0.95);
            profit = round2(amount - costApprox);
          }
          data.wholesaleEntries.unshift({
            id,
            type: entry.type,
            partyId: String(entry.partyId),
            branchId: String(entry.branchId || data.branches[0]?.id),
            metal: (entry.metal || "gold") as WholesaleEntry["metal"],
            weight: Number(entry.weight) || 0,
            tunch: entry.tunch,
            fine,
            rate: Number(entry.rate) || 0,
            wastagePercent: Number(entry.wastagePercent) || party?.pricing.wastagePercent || 0,
            labour: Number(entry.labour) || party?.pricing.labourFixed || 0,
            amount,
            polyNo: entry.polyNo,
            boxNo: entry.boxNo,
            note: String(entry.note || ""),
            createdAt: new Date().toISOString(),
            profit,
          });
          if (entry.type === "bhav_fix") {
            data.metalRates.gold22k = Number(entry.rate) || data.metalRates.gold22k;
            data.metalRates.updatedAt = new Date().toISOString();
          }
          pushAudit(data, "wholesale_entry", "wholesale", id, entry.type);
          break;
        }
        case "upsert_scheme_plan": {
          const plan = p.plan as SchemePlan;
          const idx = data.schemePlans.findIndex((x) => x.id === plan.id);
          if (idx >= 0) data.schemePlans[idx] = plan;
          else data.schemePlans.unshift(plan);
          break;
        }
        case "enroll_scheme": {
          const enrollment = p.enrollment as SchemeEnrollment;
          enrollment.payments = enrollment.payments || [];
          data.schemeEnrollments.unshift(enrollment);
          pushAlert(data, "scheme_due", "New kitty enrollment", enrollment.id);
          break;
        }
        case "pay_scheme": {
          const en = data.schemeEnrollments.find((x) => x.id === p.id);
          if (!en) throw new Error("Enrollment not found");
          const plan = data.schemePlans.find((x) => x.id === en.planId);
          en.paidInstallments += 1;
          en.payments = en.payments || [];
          en.payments.push({ date: todayISO(), amount: plan?.monthlyAmount || 0 });
          en.nextDueDate = addMonths(en.nextDueDate, 1);
          if (plan && en.paidInstallments >= plan.months) en.status = "completed";
          break;
        }
        case "upsert_karigar": {
          const k = p.karigar as Karigar;
          k.goldBalanceGrams = k.goldBalanceGrams ?? 0;
          const idx = data.karigars.findIndex((x) => x.id === k.id);
          if (idx >= 0) data.karigars[idx] = k;
          else data.karigars.unshift(k);
          break;
        }
        case "upsert_job": {
          const job = p.job as KarigarJob;
          job.lossGrams = round2(Math.max(0, job.metalIssuedGrams - job.metalReturnedGrams - (job.lossGrams || 0)) ? job.lossGrams : Math.max(0, job.metalIssuedGrams - job.metalReturnedGrams));
          const idx = data.karigarJobs.findIndex((x) => x.id === job.id);
          if (idx >= 0) data.karigarJobs[idx] = { ...job, updatedAt: new Date().toISOString() };
          else data.karigarJobs.unshift(job);
          const kg = data.karigars.find((x) => x.id === job.karigarId);
          if (kg) kg.goldBalanceGrams = round2(job.metalIssuedGrams - job.metalReturnedGrams);
          break;
        }
        case "upsert_order": {
          const order = p.order as OrderRepair;
          const idx = data.orders.findIndex((x) => x.id === order.id);
          if (idx >= 0) {
            if (order.status === "ready" && !data.orders[idx].alertSent) {
              const c = data.customers.find((x) => x.id === order.customerId);
              data.messages.unshift({
                id: uid("msg"),
                channel: "whatsapp",
                to: c?.phone || "",
                body: `Your ${order.type} is ready for pickup: ${order.description}`,
                relatedType: "order",
                relatedId: order.id,
                status: "queued",
                createdAt: new Date().toISOString(),
              });
              order.alertSent = true;
            }
            data.orders[idx] = order;
          } else data.orders.unshift(order);
          break;
        }
        case "upsert_girvi": {
          const loan = p.loan as GirviLoan;
          loan.items = loan.items || [];
          loan.receiptNo = loan.receiptNo || `GV-${uid("").slice(-4)}`;
          const idx = data.girvi.findIndex((x) => x.id === loan.id);
          if (idx >= 0) data.girvi[idx] = loan;
          else {
            data.girvi.unshift(loan);
            data.girviVouchers.unshift({
              id: uid("gvv"),
              loanId: loan.id,
              type: "receipt",
              amount: loan.principal,
              at: new Date().toISOString(),
              note: "Pledge receipt",
              userName: user?.name || "User",
            });
          }
          pushAudit(data, "upsert_girvi", "girvi", loan.id, loan.receiptNo);
          break;
        }
        case "redeem_girvi":
        case "girvi_return": {
          const loan = data.girvi.find((x) => x.id === p.id);
          if (!loan) throw new Error("Loan not found");
          const interest = girviInterestDue(
            loan.principal,
            loan.interestRateMonthly,
            loan.startDate,
            loan.calendarMode,
          );
          loan.status = "redeemed";
          loan.interestPaid = Number(p.interestPaid) || interest.billed;
          data.girviVouchers.unshift({
            id: uid("gvv"),
            loanId: loan.id,
            type: "return",
            amount: Number(p.amount) || loan.principal + loan.interestPaid,
            at: new Date().toISOString(),
            note: String(p.note || "Return voucher"),
            userName: user?.name || "User",
          });
          pushAlert(data, "maturity", "Girvi redeemed", `${loan.receiptNo} · interest ~₹${interest.billed}`);
          break;
        }
        case "girvi_transfer": {
          const loan = data.girvi.find((x) => x.id === p.id);
          if (!loan) throw new Error("Loan not found");
          loan.transferredToBranchId = String(p.toBranchId);
          loan.status = "transferred";
          loan.branchId = String(p.toBranchId);
          data.girviVouchers.unshift({
            id: uid("gvv"),
            loanId: loan.id,
            type: "transfer",
            amount: loan.principal,
            at: new Date().toISOString(),
            note: String(p.note || "Branch transfer"),
            userName: user?.name || "User",
          });
          break;
        }
        case "upsert_catalog": {
          const entry = p.entry as CatalogEntry;
          const idx = data.catalog.findIndex((x) => x.id === entry.id);
          if (idx >= 0) data.catalog[idx] = entry;
          else data.catalog.unshift(entry);
          break;
        }
        case "transfer_stock": {
          const t = p.transfer as StockTransfer;
          const item = data.inventory.find((x) => x.id === t.itemId);
          if (!item) throw new Error("Item not found");
          if (item.branchId !== t.fromBranchId) throw new Error("Item not at source branch");
          if (item.qty < t.qty) throw new Error("Not enough qty");
          if (t.qty === item.qty) item.branchId = t.toBranchId;
          else {
            item.qty -= t.qty;
            data.inventory.unshift({
              ...item,
              id: uid("it"),
              qty: t.qty,
              branchId: t.toBranchId,
              barcode: `${item.barcode}-T`,
              createdAt: todayISO(),
              tagHistory: [
                {
                  id: uid("th"),
                  at: new Date().toISOString(),
                  userId: user?.id || "",
                  userName: user?.name || "User",
                  action: "transfer",
                  detail: `From ${t.fromBranchId}`,
                },
              ],
            });
          }
          data.transfers.unshift(t);
          break;
        }
        case "digital_gold": {
          data.digitalGold.unshift(p.txn as DigitalGoldTxn);
          break;
        }
        case "mark_alert_read": {
          const a = data.alerts.find((x) => x.id === p.id);
          if (a) a.read = true;
          break;
        }
        case "upsert_user": {
          const u = p.user as User;
          u.permissions = u.permissions || [];
          const idx = data.users.findIndex((x) => x.id === u.id);
          if (idx >= 0) data.users[idx] = u;
          else data.users.unshift(u);
          break;
        }
        case "update_rates": {
          data.metalRates = {
            gold24k: Number(p.gold24k),
            gold22k: Number(p.gold22k),
            gold18k: Number(p.gold18k),
            silver: Number(p.silver),
            updatedAt: new Date().toISOString(),
          };
          pushAudit(data, "update_rates", "rates", "metal", JSON.stringify(data.metalRates));
          break;
        }
        case "update_settings": {
          data.settings = { ...data.settings, ...(p.settings as object) };
          break;
        }
        case "upsert_supplier": {
          const s = p.supplier as Supplier;
          const idx = data.suppliers.findIndex((x) => x.id === s.id);
          if (idx >= 0) data.suppliers[idx] = s;
          else data.suppliers.unshift(s);
          break;
        }
        case "import_purchase_postman": {
          data.purchaseInbox.unshift({
            id: uid("pi"),
            supplierId: String(p.supplierId),
            rawText: String(p.rawText || p.source || ""),
            amount: Number(p.amount) || 0,
            status: "pending",
            createdAt: new Date().toISOString(),
            itemName: p.itemName ? String(p.itemName) : undefined,
            weight: p.weight ? Number(p.weight) : undefined,
          });
          pushAlert(data, "info", "Purchase Postman", "Supplier invoice landed in inbox");
          break;
        }
        case "approve_purchase": {
          const row = data.purchaseInbox.find((x) => x.id === p.id);
          if (!row) throw new Error("Inbox row not found");
          row.status = "approved";
          if (row.itemName && row.weight) {
            data.inventory.unshift({
              id: uid("it"),
              name: row.itemName,
              category: "Purchase",
              metal: "gold",
              purity: "22K",
              grossWeight: row.weight,
              netWeight: row.weight,
              stoneWeight: 0,
              fineWeight: fineFrom(row.weight, "22K"),
              makingChargePerGram: 300,
              polishCharge: 0,
              wastagePercent: 5,
              labourFixed: 0,
              ratePerGram: data.metalRates.gold22k,
              qty: 1,
              barcode: `PUR-${Date.now().toString().slice(-6)}`,
              supplierId: row.supplierId,
              branchId: data.branches[0]?.id,
              status: "in_stock",
              createdAt: todayISO(),
              tagHistory: [
                {
                  id: uid("th"),
                  at: new Date().toISOString(),
                  userId: user?.id || "",
                  userName: user?.name || "User",
                  action: "purchase",
                  detail: "Approved from Postman",
                },
              ],
            });
          }
          break;
        }
        case "create_quotation": {
          const q = p.quotation as Quotation;
          q.id = q.id || uid("qt");
          q.number = q.number || `QT-${String(data.quotations.length + 1).padStart(3, "0")}`;
          data.quotations.unshift(q);
          data.messages.unshift({
            id: uid("msg"),
            channel: "whatsapp",
            to: data.customers.find((c) => c.id === q.customerId)?.phone || "",
            body: q.shareText,
            relatedType: "quotation",
            relatedId: q.id,
            status: "queued",
            createdAt: new Date().toISOString(),
          });
          break;
        }
        case "upsert_department": {
          if (!canManageDepartments(user?.role)) throw new Error("Only admin (owner or manager) can create or edit departments");
          const incoming = p.department as Department;
          const name = String(incoming.name || "").trim().replace(/\s+/g, " ");
          if (name.length < 2) throw new Error("Department name must be at least 2 characters");
          if (name.length > 32) throw new Error("Department name is too long");
          const id = incoming.id || uid("dep");
          const duplicate = data.departments.find((x) => x.id !== id && x.name.trim().toLowerCase() === name.toLowerCase());
          if (duplicate) throw new Error(`Department "${duplicate.name}" already exists`);
          const code = String(incoming.code || name.slice(0, 6)).trim().toUpperCase();
          if (code && data.departments.some((x) => x.id !== id && String(x.code || "").toUpperCase() === code)) {
            throw new Error(`Department code ${code} is already used`);
          }
          const kind = incoming.kind === "vault" || incoming.kind === "central" || incoming.kind === "process" ? incoming.kind : "process";
          const existing = data.departments.find((x) => x.id === id);
          if (existing?.kind === "central" && kind !== "central") throw new Error("Central department type cannot be changed");
          if (kind === "central" && data.departments.some((x) => x.id !== id && (x.kind === "central" || x.name.toUpperCase() === "CENTRAL"))) {
            throw new Error("Only one Central department is allowed");
          }
          if (existing?.kind === "central" && incoming.active === false) throw new Error("Central department cannot be deactivated");
          const sequence = Number.isFinite(Number(incoming.sequence)) ? Number(incoming.sequence) : (data.departments.length + 1);
          if (sequence < 0 || sequence > 999) throw new Error("Sequence must be between 0 and 999");
          const row: Department = {
            id,
            name: existing?.kind === "central" ? existing.name : name,
            sequence,
            kind: existing?.kind === "central" ? "central" : kind,
            code,
            active: incoming.active === false ? false : true,
            note: String(incoming.note || ""),
            headName: String(incoming.headName || ""),
          };
          if (existing?.kind === "central") row.name = name || existing.name;
          const idx = data.departments.findIndex((x) => x.id === id);
          if (idx >= 0) data.departments[idx] = { ...existing, ...row };
          else data.departments.push(row);
          data.departments.sort((a, b) => a.sequence - b.sequence);
          pushAudit(data, "upsert_department", "department", id, row.name);
          break;
        }
        case "delete_department": {
          if (!canManageDepartments(user?.role)) throw new Error("Only admin (owner or manager) can remove departments");
          const id = String(p.id || "");
          const dept = data.departments.find((x) => x.id === id);
          if (!dept) throw new Error("Department not found");
          if (dept.kind === "central" || dept.name.toUpperCase() === "CENTRAL") throw new Error("Central department cannot be deleted");
          const holding = (data.ghatBags || []).filter((b) => b.departmentId === id && b.status === "active");
          if (holding.length) throw new Error(`${holding.length} active ghat bag(s) are still in ${dept.name}. Move them first.`);
          const floorBags = (data.bags || []).filter((b) => b.departmentId === id && b.status === "active");
          if (floorBags.length) throw new Error(`${floorBags.length} production bag(s) are still in ${dept.name}. Move them first.`);
          const used = (data.ghatMoves || []).some((m) => m.fromDeptId === id || m.toDeptId === id) || (data.bagMovements || []).some((m) => m.fromDeptId === id || m.toDeptId === id);
          if (used) {
            dept.active = false;
            pushAudit(data, "delete_department", "department", id, `${dept.name} deactivated because history exists`);
            break;
          }
          data.departments = data.departments.filter((x) => x.id !== id);
          pushAudit(data, "delete_department", "department", id, dept.name);
          break;
        }
        case "upsert_design": {
          const d = p.design as Design;
          const idx = data.designs.findIndex((x) => x.id === d.id);
          if (idx >= 0) data.designs[idx] = d;
          else data.designs.unshift(d);
          break;
        }
        case "create_mfg_order": {
          const order = p.order as MfgOrder;
          order.id = order.id || uid("mo");
          data.mfgOrders.unshift(order);
          break;
        }
        case "advance_mfg_stage": {
          const order = data.mfgOrders.find((x) => x.id === p.id);
          if (!order) throw new Error("MFG order not found");
          if (p.toDepartmentId) order.departmentId = String(p.toDepartmentId);
          if (p.outputWeight != null) {
            order.outputWeight = Number(p.outputWeight);
            order.lossWeight = round2(Math.max(0, order.inputWeight - order.outputWeight));
          }
          if (p.complete) order.status = "done";
          else order.status = "in_process";
          break;
        }
        case "record_wax": {
          data.waxLogs.unshift({
            id: uid("wx"),
            mfgOrderId: String(p.mfgOrderId),
            createdGrams: Number(p.createdGrams) || 0,
            consumedGrams: Number(p.consumedGrams) || 0,
            wastageGrams: Number(p.wastageGrams) || 0,
            at: new Date().toISOString(),
            note: String(p.note || ""),
          });
          break;
        }
        case "record_weight_trial": {
          data.weightTrials.unshift({
            id: uid("wt"),
            mfgOrderId: String(p.mfgOrderId),
            stage: String(p.stage || ""),
            inputGrams: Number(p.inputGrams) || 0,
            outputGrams: Number(p.outputGrams) || 0,
            lossGrams: Number(p.lossGrams) || round2(Number(p.inputGrams) - Number(p.outputGrams)),
            at: new Date().toISOString(),
          });
          break;
        }
        case "punch_attendance": {
          const userId = String(p.userId);
          const date = todayISO();
          let row = data.attendance.find((a) => a.userId === userId && a.date === date);
          if (!row) {
            row = { id: uid("at"), userId, date, biometricOk: Boolean(p.biometricOk), inAt: undefined, outAt: undefined };
            data.attendance.unshift(row);
          }
          const now = new Date().toISOString();
          if (p.type === "out") row.outAt = now;
          else row.inAt = now;
          row.biometricOk = Boolean(p.biometricOk);
          break;
        }
        case "run_payroll": {
          const rows = (p.rows as PayrollRun[]) || [];
          for (const r of rows) data.payroll.unshift({ ...r, id: r.id || uid("pr") });
          break;
        }
        case "queue_message": {
          const m = p.message as Message;
          m.id = m.id || uid("msg");
          m.status = m.status || "queued";
          m.createdAt = m.createdAt || new Date().toISOString();
          data.messages.unshift(m);
          break;
        }
        case "upsert_lead": {
          const lead = p.lead as Lead;
          const idx = data.leads.findIndex((x) => x.id === lead.id);
          if (idx >= 0) data.leads[idx] = lead;
          else data.leads.unshift(lead);
          break;
        }
        case "advance_lead": {
          const lead = data.leads.find((x) => x.id === p.id);
          if (!lead) throw new Error("Lead not found");
          lead.stage = p.stage as Lead["stage"];
          break;
        }
        case "bullion_deal": {
          const deal = p.deal as BullionDeal;
          deal.id = deal.id || uid("bd");
          deal.createdAt = deal.createdAt || todayISO();
          data.bullionDeals.unshift(deal);
          break;
        }
        case "upsert_po": {
          const po = p.po as PurchaseOrder;
          po.id = po.id || uid("po");
          po.orderNo = po.orderNo || `PO${String(data.purchaseOrders.length + 7800)}/1`;
          po.lines = po.lines || [];
          po.documents = po.documents || [];
          po.createdAt = po.createdAt || todayISO();
          const idx = data.purchaseOrders.findIndex((x) => x.id === po.id);
          if (idx >= 0) data.purchaseOrders[idx] = po;
          else data.purchaseOrders.unshift(po);
          pushAudit(data, "upsert_po", "purchaseOrder", po.id, po.orderNo);
          break;
        }
        case "upsert_bag": {
          const bag = p.bag as Bag;
          ensureStock(data);
          if (bag.styleNo && !designMatches(data, bag.styleNo)) {
            throw new Error("Bag style must match a design or style master");
          }
          bag.id = bag.id || uid("bg");
          bag.bagNo = String(bag.bagNo || "").trim() || nextFloorBagNo(data.bags);
          if (data.bags.some((row) => row.bagNo === bag.bagNo && row.id !== bag.id)) {
            throw new Error(`Bag number ${bag.bagNo} already exists`);
          }
          const grossWt = Number(bag.grossWt) || 0;
          const netWt = Number(bag.netWtB) || 0;
          const pureWt = Number(bag.pureWt) || 0;
          if (grossWt < 0 || netWt < 0 || pureWt < 0) throw new Error("Weight cannot be negative");
          if (netWt - grossWt > 0.001) throw new Error("Net weight cannot be more than gross weight");
          bag.grossWt = grossWt;
          bag.netWtB = netWt;
          bag.pureWt = pureWt;
          bag.createdAt = bag.createdAt || todayISO();
          bag.notes = bag.notes || "";
          bag.employeeName = bag.employeeName || "";
          bag.stampInstruction = bag.stampInstruction || "ORDER";
          bag.pipelineStage = bag.pipelineStage || "cad_wax";
          if (bag.repairing) bag.status = "repair";
          if (!Array.isArray(data.qcCheckpoints)) data.qcCheckpoints = [];
          if (!Array.isArray(data.karigarMetalLedger)) data.karigarMetalLedger = [];
          const idx = data.bags.findIndex((x) => x.id === bag.id);
          if (idx >= 0) data.bags[idx] = bag;
          else data.bags.unshift(bag);
          if (bag.poLineId) {
            for (const po of data.purchaseOrders) {
              const line = po.lines.find((l) => l.id === bag.poLineId);
              if (line) {
                line.bagId = bag.id;
                break;
              }
            }
          }
          pushAudit(data, "upsert_bag", "bag", bag.id, bag.bagNo);
          break;
        }
        case "move_bag": {
          const bag = data.bags.find((x) => x.id === String(p.bagId));
          if (!bag) throw new Error("Bag not found");
          const fromDeptId = bag.departmentId;
          const toDeptId = String(p.toDeptId);
          if (bag.status === "cancelled" || bag.status === "done") throw new Error("A closed or cancelled bag cannot move");
          if (!data.departments.some((dept) => dept.id === toDeptId)) throw new Error("Choose the destination department");
          const inWt = round2(Number(p.inWt ?? bag.grossWt) || 0);
          const outWt = round2(Number(p.outWt ?? inWt) || 0);
          if (!Number.isFinite(inWt) || !Number.isFinite(outWt)) throw new Error("Weight must be a number");
          if (inWt < 0 || outWt < 0) throw new Error("Weight cannot be negative");
          if (outWt - inWt > 0.009) throw new Error("Out weight cannot be more than in weight");
          const lossWt = round2(Math.max(0, inWt - outWt));
          const fineRatio = bag.grossWt > 0 ? (bag.pureWt || 0) / bag.grossWt : 0;
          const lossFine = Math.round((lossWt * fineRatio + Number.EPSILON) * 1000) / 1000;
          const fromDept = data.departments.find((d) => d.id === fromDeptId);
          bookBagLoss(data, {
            bagId: bag.id,
            bagNo: bag.bagNo,
            departmentId: fromDeptId,
            stage: fromDept?.name || fromDeptId,
            lossWt,
            lossFine,
            inWt,
            outWt,
            metal: bag.goldQty,
          });
          bag.grossWt = outWt;
          if (inWt > 0) bag.netWtB = round2((bag.netWtB || 0) * (outWt / inWt));
          bag.pureWt = Math.round((Math.max(0, (bag.pureWt || 0) - lossFine) + Number.EPSILON) * 1000) / 1000;
          data.bagMovements.unshift({
            id: uid("bm"),
            bagId: bag.id,
            bagNo: bag.bagNo,
            fromDeptId,
            toDeptId,
            inWt,
            outWt,
            lossWt,
            note: String(p.note || ""),
            at: new Date().toISOString(),
            userId: user?.id || "",
            userName: user?.name || "User",
          });
          bag.departmentId = toDeptId;
          bag.unacknowledged = Boolean(p.unacknowledged ?? true);
          bag.lastProcessDays = 0;
          if (p.employeeId) {
            bag.employeeId = String(p.employeeId);
            bag.employeeName = data.mfgEmployees.find((e) => e.id === bag.employeeId)?.name || bag.employeeName;
          }
          postProductionMetal(data, {
            partyName: bag.clientName || bag.bagNo,
            kind: "movement",
            metal: bag.goldQty || "gold",
            grossWt: outWt,
            fineWt: lossFine,
            bagId: bag.id,
            bagNo: bag.bagNo,
            source: "bag_move",
            sourceId: bag.id,
            note: `Bag moved with loss ${lossWt} g`,
            affectParty: false,
            userName: user?.name || "User",
          });
          pushAudit(data, "move_bag", "bag", bag.id, `${bag.bagNo} → ${toDeptId}`);
          break;
        }
        case "set_bag_dates_notes": {
          const bag = data.bags.find((x) => x.id === String(p.bagId));
          if (!bag) throw new Error("Bag not found");
          if (p.expDelDate !== undefined) bag.expDelDate = String(p.expDelDate || "");
          if (p.prdDelDate !== undefined) bag.prdDelDate = String(p.prdDelDate || "");
          if (p.notes !== undefined) bag.notes = String(p.notes);
          pushAudit(data, "set_bag_dates_notes", "bag", bag.id, bag.bagNo);
          break;
        }
        case "toggle_watch": {
          if (!Array.isArray(data.bags)) data.bags = [];
          const bag = data.bags.find((x) => x.id === String(p.bagId || ""));
          if (!bag) throw new Error("Bag not found");
          bag.watchList = p.watchList != null ? Boolean(p.watchList) : !bag.watchList;
          break;
        }
        case "ack_bag": {
          const bag = data.bags.find((x) => x.id === String(p.bagId));
          if (!bag) throw new Error("Bag not found");
          bag.unacknowledged = false;
          break;
        }
        case "upsert_material": {
          const lot = p.lot as MaterialLot;
          lot.id = lot.id || uid("ml");
          lot.updatedAt = todayISO();
          const idx = data.materialLots.findIndex((x) => x.id === lot.id);
          if (idx >= 0) data.materialLots[idx] = lot;
          else data.materialLots.unshift(lot);
          pushAudit(data, "upsert_material", "material", lot.id, lot.code);
          break;
        }
        case "material_txn": {
          const lot = data.materialLots.find((x) => x.id === String(p.lotId));
          if (!lot) throw new Error("Material lot not found");
          const kind = String(p.kind || "adjust") as "in" | "out" | "transfer" | "adjust";
          const weight = Number(p.weight) || 0;
          const qty = Number(p.qty) || 0;
          if (kind === "in") {
            lot.weight = round2(lot.weight + weight);
            lot.qty = round2(lot.qty + qty);
          } else if (kind === "out") {
            lot.weight = round2(Math.max(0, lot.weight - weight));
            lot.qty = round2(Math.max(0, lot.qty - qty));
          } else if (kind === "transfer") {
            if (p.toDeptId) lot.departmentId = String(p.toDeptId);
          } else if (kind === "adjust") {
            if (p.weight != null) lot.weight = weight;
            if (p.qty != null) lot.qty = qty;
          }
          lot.updatedAt = todayISO();
          data.materialTxns.unshift({
            id: uid("mt"),
            lotId: lot.id,
            kind,
            qty,
            weight,
            fromDeptId: p.fromDeptId ? String(p.fromDeptId) : undefined,
            toDeptId: p.toDeptId ? String(p.toDeptId) : undefined,
            note: String(p.note || ""),
            at: new Date().toISOString(),
            userId: user?.id || "",
          });
          break;
        }
        case "record_dust": {
          const row: DustLog = {
            id: uid("du"),
            departmentId: String(p.departmentId),
            grams: Number(p.grams) || 0,
            note: String(p.note || ""),
            at: new Date().toISOString(),
            userId: user?.id || "",
          };
          data.dustLogs.unshift(row);
          const dustLot = data.materialLots.find((l) => l.type === "dust" && l.departmentId === row.departmentId);
          if (dustLot) {
            dustLot.weight = round2(dustLot.weight + row.grams);
            dustLot.updatedAt = todayISO();
          }
          break;
        }
        case "upsert_process": {
          const proc = p.process as ProcessMaster;
          proc.id = proc.id || uid("pr");
          const idx = data.processes.findIndex((x) => x.id === proc.id);
          if (idx >= 0) data.processes[idx] = proc;
          else data.processes.unshift(proc);
          break;
        }
        case "upsert_routing": {
          const routing = p.routing as ProductionRouting;
          routing.id = routing.id || uid("rt");
          routing.steps = routing.steps || [];
          const idx = data.routings.findIndex((x) => x.id === routing.id);
          if (idx >= 0) data.routings[idx] = routing;
          else data.routings.unshift(routing);
          break;
        }
        case "upsert_bag_type": {
          const bt = p.bagType as BagType;
          bt.id = bt.id || uid("bt");
          const idx = data.bagTypes.findIndex((x) => x.id === bt.id);
          if (idx >= 0) data.bagTypes[idx] = bt;
          else data.bagTypes.unshift(bt);
          break;
        }
        case "upsert_rejection": {
          const r = p.rejection as RejectionReason;
          r.id = r.id || uid("rj");
          const idx = data.rejectionReasons.findIndex((x) => x.id === r.id);
          if (idx >= 0) data.rejectionReasons[idx] = r;
          else data.rejectionReasons.unshift(r);
          break;
        }
        case "upsert_mfg_employee": {
          const emp = p.employee as MfgEmployee;
          emp.id = emp.id || uid("me");
          const idx = data.mfgEmployees.findIndex((x) => x.id === emp.id);
          if (idx >= 0) data.mfgEmployees[idx] = emp;
          else data.mfgEmployees.unshift(emp);
          break;
        }
        case "advance_pipeline": {
          const bag = data.bags.find((x) => x.id === String(p.bagId));
          if (!bag) throw new Error("Bag not found");
          const to = (p.toStage as PipelineStage) || nextStage(bag.pipelineStage || "cad_wax");
          if (!to) {
            bag.status = "done";
            bag.pipelineStage = "vault_inward";
          } else {
            bag.pipelineStage = to;
            if (to === "vault_inward") bag.status = "done";
            else bag.status = "active";
          }
          bag.lastProcessDays = 0;
          pushAudit(data, "advance_pipeline", "bag", bag.id, `${bag.bagNo} → ${bag.pipelineStage}`);
          break;
        }
        case "record_qc": {
          const bag = data.bags.find((x) => x.id === String(p.bagId));
          if (!bag) throw new Error("Bag not found");
          const result = (p.result as QcCheckpoint["result"]) || "pending";
          const checklist =
            (p.checklist as QcCheckpoint["checklist"]) ||
            DEFAULT_QC_CHECKLIST.map((item) => ({ item, ok: result === "pass" }));
          data.qcCheckpoints.unshift({
            id: uid("qc"),
            bagId: bag.id,
            bagNo: bag.bagNo,
            stage: (p.stage as PipelineStage) || "qc_hallmark",
            result,
            checklist,
            notes: String(p.notes || ""),
            at: new Date().toISOString(),
            userId: user?.id || "",
            userName: user?.name || "User",
          });
          if (result === "fail" || result === "rework") {
            bag.repairing = true;
            bag.status = "repair";
          }
          if (result === "pass") {
            bag.repairing = false;
            bag.pipelineStage = "vault_inward";
            bag.status = "done";
          }
          break;
        }
        case "karigar_metal": {
          const row = p.entry as KarigarMetalLedger;
          row.id = row.id || uid("km");
          row.at = row.at || new Date().toISOString();
          data.karigarMetalLedger.unshift(row);
          // Wage recovery when loss exceeds 0.5g pure
          if (row.kind === "loss" && row.pureGrams > 0.5) {
            const rate = data.metalRates.gold18k || 5430;
            const recovery = round2(row.pureGrams * rate);
            pushAlert(data, "owner", "Loss over tolerance — wage recovery", `${row.employeeName}: ${row.pureGrams}g pure ≈ ${recovery}`);
            data.metalVouchers.unshift({
              id: uid("mv"),
              number: `MV-WR-${data.metalVouchers.length + 1}`,
              type: "adjustment",
              partyName: row.employeeName,
              metal: row.metal,
              grossWt: row.grams,
              pureWt: row.pureGrams,
              amount: recovery,
              employeeId: row.employeeId,
              note: `Auto wage recovery: ${row.note}`,
              at: new Date().toISOString(),
              userId: user?.id || "",
              userName: user?.name || "System",
            });
          }
          break;
        }
        case "upsert_style": {
          if (!p.style || typeof p.style !== "object") throw new Error("Style details are missing");
          if (!String((p.style as StyleMaster).styleNo || "").trim()) throw new Error("Enter a style number");
          const st = validateStyleAgainstMasters(normalizeMainMasters(data.mainMasters), p.style as StyleMaster);
          st.id = st.id || uid("st");
          st.styleNo = st.styleNo.trim();
          if (data.styleMasters.some((x) => x.id !== st.id && x.styleNo.trim().toLowerCase() === st.styleNo.toLowerCase())) {
            throw new Error(`Style ${st.styleNo} already exists. Open it from the list to edit.`);
          }
          const idx = data.styleMasters.findIndex((x) => x.id === st.id);
          if (idx >= 0) data.styleMasters[idx] = st;
          else data.styleMasters.unshift(st);
          ensureStock(data);
          const linked = data.stockDesigns.find((d) => d.styleNo === st.styleNo || d.code === st.styleNo);
          if (linked) {
            linked.name = st.name || linked.name;
            linked.metal = st.metal || linked.metal;
            linked.targetWeight = st.defaultGrossWt || linked.targetWeight;
            linked.active = st.active !== false;
          } else if (st.styleNo) {
            data.stockDesigns.unshift({
              id: uid("sd"),
              code: st.styleNo,
              name: st.name || st.styleNo,
              styleNo: st.styleNo,
              metal: st.metal || "gold",
              stamp: st.metal || "",
              tunch: 91.6,
              targetWeight: st.defaultGrossWt || 0,
              active: st.active !== false,
            });
          }
          break;
        }
        case "delete_style": {
          const st = data.styleMasters.find((x) => x.id === String(p.id || ""));
          if (!st) throw new Error("That style no longer exists. Refresh the list.");
          ensureStock(data);
          const key = st.styleNo.trim().toLowerCase();
          const linked = data.stockDesigns.find((d) => d.styleNo === st.styleNo || d.code === st.styleNo);
          let uses = 0;
          const walk = (node: unknown): void => {
            if (Array.isArray(node)) return node.forEach(walk);
            if (!node || typeof node !== "object") return;
            const o = node as Record<string, unknown>;
            if (
              (typeof o.styleNo === "string" && o.styleNo.trim().toLowerCase() === key) ||
              o.styleId === st.id ||
              (linked && o.designId === linked.id)
            ) uses += 1;
            Object.values(o).forEach(walk);
          };
          for (const [name, value] of Object.entries(data)) {
            if (name !== "styleMasters" && name !== "stockDesigns" && name !== "auditLog") walk(value);
          }
          if (uses) throw new Error(`Style ${st.styleNo} is used in ${uses} record${uses === 1 ? "" : "s"}. Switch it off instead of deleting.`);
          data.styleMasters = data.styleMasters.filter((x) => x.id !== st.id);
          if (linked) data.stockDesigns = data.stockDesigns.filter((d) => d.id !== linked.id);
          break;
        }
        case "upsert_manufacturer": {
          const m = p.manufacturer as Manufacturer;
          m.id = m.id || uid("mf");
          const idx = data.manufacturers.findIndex((x) => x.id === m.id);
          if (idx >= 0) data.manufacturers[idx] = m;
          else data.manufacturers.unshift(m);
          break;
        }
        case "upsert_dust_collector": {
          const d = p.dustCollector as DustCollectorType;
          d.id = d.id || uid("dc");
          const idx = data.dustCollectorTypes.findIndex((x) => x.id === d.id);
          if (idx >= 0) data.dustCollectorTypes[idx] = d;
          else data.dustCollectorTypes.unshift(d);
          break;
        }
        case "upsert_rejection_alloc": {
          const a = p.allocation as RejectionAllocation;
          a.id = a.id || uid("ra");
          const idx = data.rejectionAllocations.findIndex((x) => x.id === a.id);
          if (idx >= 0) data.rejectionAllocations[idx] = a;
          else data.rejectionAllocations.unshift(a);
          break;
        }
        case "upsert_bag_type_map": {
          const m = p.map as BagTypeDeptMap;
          m.id = m.id || uid("bd");
          data.bagTypeDeptMaps.unshift(m);
          break;
        }
        case "punch_worker": {
          const emp = data.mfgEmployees.find((e) => e.id === String(p.employeeId));
          if (!emp) throw new Error("Employee not found");
          const date = String(p.date || todayISO());
          let row = data.workerAttendance.find((a) => a.employeeId === emp.id && a.date === date);
          if (!row) {
            row = {
              id: uid("wa"),
              employeeId: emp.id,
              employeeName: emp.name,
              departmentId: emp.departmentId || "",
              date,
              present: true,
              note: "",
            };
            data.workerAttendance.unshift(row);
          }
          const now = new Date().toISOString();
          if (p.type === "out") row.outAt = now;
          else row.inAt = now;
          row.present = true;
          if (p.note) row.note = String(p.note);
          break;
        }
        case "reject_bag": {
          const bag = data.bags.find((x) => x.id === String(p.bagId));
          if (!bag) throw new Error("Bag not found");
          bag.repairing = true;
          bag.status = "repair";
          bag.rejectionReasonId = String(p.rejectionReasonId || "");
          bag.notes = [bag.notes, String(p.note || "Rejected")].filter(Boolean).join(" · ");
          pushAlert(data, "owner", `Bag rejected ${bag.bagNo}`, bag.notes);
          break;
        }
        case "batch_ack_bags": {
          const ids = (p.bagIds as string[]) || [];
          for (const id of ids) {
            const bag = data.bags.find((x) => x.id === id);
            if (bag) bag.unacknowledged = false;
          }
          break;
        }
        case "bulk_bag_dates": {
          const ids = (p.bagIds as string[]) || [];
          for (const id of ids) {
            const bag = data.bags.find((x) => x.id === id);
            if (!bag) continue;
            if (p.expDelDate !== undefined) bag.expDelDate = String(p.expDelDate || "");
            if (p.prdDelDate !== undefined) bag.prdDelDate = String(p.prdDelDate || "");
            if (p.notes !== undefined) bag.notes = String(p.notes);
          }
          break;
        }
        case "split_master_bag": {
          const master = data.bags.find((x) => x.id === String(p.bagId));
          if (!master) throw new Error("Bag not found");
          master.isMaster = true;
          const childCount = Math.max(1, Number(p.childCount) || 1);
          const share = round2(master.grossWt / (childCount + 1));
          for (let i = 0; i < childCount; i++) {
            const child: Bag = {
              ...master,
              id: uid("bg"),
              bagNo: `${master.bagNo}-${i + 1}`,
              parentBagId: master.id,
              isMaster: false,
              grossWt: share,
              netWtB: round2(share * 0.9),
              pureWt: round2(share * 0.585),
              diaPcs: Math.floor(master.diaPcs / (childCount + 1)),
              diaWt: round2(master.diaWt / (childCount + 1)),
              unacknowledged: true,
              createdAt: todayISO(),
            };
            data.bags.unshift(child);
          }
          break;
        }
        case "set_bag_shapes": {
          const bag = data.bags.find((x) => x.id === String(p.bagId));
          if (!bag) throw new Error("Bag not found");
          bag.shapes = (p.shapes as Bag["shapes"]) || [];
          break;
        }
        case "set_bag_image": {
          const bag = data.bags.find((x) => x.id === String(p.bagId));
          if (!bag) throw new Error("Bag not found");
          const image = String(p.dataUrl || "");
          if (image.length > 400_000) throw new Error("Bag image must be smaller than 300 KB");
          bag.imageDataUrl = image;
          bag.imageNote = String(p.note || bag.imageNote || bag.styleNo);
          break;
        }
        case "add_po_line": {
          const po = data.purchaseOrders.find((x) => x.id === String(p.poId));
          if (!po) throw new Error("PO not found");
          const line = p.line as (typeof po.lines)[0];
          line.id = line.id || uid("pl");
          po.lines.push(line);
          break;
        }
        case "update_po_line": {
          const po = data.purchaseOrders.find((x) => x.id === String(p.poId));
          if (!po) throw new Error("PO not found");
          const idx = po.lines.findIndex((l) => l.id === String(p.lineId));
          if (idx < 0) throw new Error("Line not found");
          po.lines[idx] = { ...po.lines[idx], ...(p.patch as object) };
          break;
        }
        case "delete_po_line": {
          const po = data.purchaseOrders.find((x) => x.id === String(p.poId));
          if (!po) throw new Error("PO not found");
          po.lines = po.lines.filter((l) => l.id !== String(p.lineId));
          break;
        }
        case "quote_to_po": {
          const q = data.quotations.find((x) => x.id === String(p.quotationId));
          if (!q) throw new Error("Quotation not found");
          const cust = data.customers.find((c) => c.id === q.customerId);
          const po: import("@/lib/types").PurchaseOrder = {
            id: uid("po"),
            orderNo: `PO${7800 + data.purchaseOrders.length}/1`,
            clientName: cust?.name || "Quote client",
            customerId: q.customerId,
            manufacturerId: data.manufacturers.find((m) => m.self)?.id,
            orderDate: todayISO(),
            remarks: `From quotation ${q.number}`,
            status: "pending",
            branchId: data.branches[0]?.id || "",
            lines: (q.lines || []).map((ln) => {
              const purity = String(ln.purity || "14K");
              const metal = purity.includes("18") ? "G18K" : purity.includes("22") ? "G22K" : "G14K";
              const wt = Number(ln.weight) || 0;
              const pure = round2(wt * (purity.includes("22") ? 0.916 : purity.includes("18") ? 0.75 : 0.585));
              return {
                id: uid("pl"),
                styleNo: ln.name || "STYLE",
                category: "FROM QUOTE",
                qty: 1,
                metal,
                color: "YG",
                priority: "Normal" as const,
                stockType: "Make" as const,
                stampInstruction: "ORDER",
                diamond: { pcs: 0, wt: 0, amount: 0 },
                clientDiamond: { pcs: 0, wt: 0, amount: 0 },
                metalWeights: {
                  tagWt: 0,
                  grossWt: wt,
                  netWt: wt,
                  netWtB: wt,
                  netWtNb: 0,
                  pureWt: pure,
                  pureWtB: 0,
                  lossWt: 0,
                  pureLoss: 0,
                },
              };
            }),
            documents: [],
            createdAt: todayISO(),
          };
          data.purchaseOrders.unshift(po);
          q.status = "won";
          break;
        }
        case "upsert_requisition": {
          const r = p.requisition as MaterialRequisition;
          r.id = r.id || uid("rq");
          r.number = r.number || `REQ-${String(data.materialRequisitions.length + 1).padStart(3, "0")}`;
          r.requestedAt = r.requestedAt || todayISO();
          const idx = data.materialRequisitions.findIndex((x) => x.id === r.id);
          if (idx >= 0) data.materialRequisitions[idx] = r;
          else data.materialRequisitions.unshift(r);
          break;
        }
        case "issue_requisition": {
          const r = data.materialRequisitions.find((x) => x.id === String(p.id));
          if (!r) throw new Error("Requisition not found");
          r.status = "issued";
          if (r.lotId) {
            const lot = data.materialLots.find((l) => l.id === r.lotId);
            if (lot) {
              lot.weight = round2(Math.max(0, lot.weight - r.weight));
              lot.qty = round2(Math.max(0, lot.qty - r.qty));
              data.materialTxns.unshift({
                id: uid("mt"),
                lotId: lot.id,
                kind: "out",
                qty: r.qty,
                weight: r.weight,
                toDeptId: r.departmentId,
                note: `Issued REQ ${r.number}`,
                at: new Date().toISOString(),
                userId: user?.id || "",
              });
            }
          }
          break;
        }
        case "record_recovery": {
          const row: RecoveryTxn = {
            id: uid("rc"),
            departmentId: String(p.departmentId),
            dustCollectorTypeId: p.dustCollectorTypeId ? String(p.dustCollectorTypeId) : undefined,
            grams: Number(p.grams) || 0,
            pureGrams: Number(p.pureGrams) || round2((Number(p.grams) || 0) * 0.585),
            at: new Date().toISOString(),
            note: String(p.note || ""),
            userId: user?.id || "",
          };
          data.recoveryTxns.unshift(row);
          break;
        }
        case "reconcile_stock": {
          const lot = data.materialLots.find((x) => x.id === String(p.lotId));
          if (!lot) throw new Error("Lot not found");
          const physical = Number(p.physicalWeight);
          const book = lot.weight;
          const variance = round2(physical - book);
          data.stockReconciliations.unshift({
            id: uid("sr"),
            lotId: lot.id,
            bookWeight: book,
            physicalWeight: physical,
            variance,
            at: new Date().toISOString(),
            note: String(p.note || ""),
            userId: user?.id || "",
          });
          lot.weight = physical;
          lot.updatedAt = todayISO();
          break;
        }
        case "metal_voucher": {
          const v = p.voucher as MetalAccountVoucher;
          v.id = v.id || uid("mv");
          v.number = v.number || `MV-${String(data.metalVouchers.length + 1).padStart(3, "0")}`;
          v.at = v.at || new Date().toISOString();
          v.userId = user?.id || "";
          v.userName = user?.name || "User";
          data.metalVouchers.unshift(v);
          break;
        }
        case "issue_bom_to_bag": {
          const bag = data.bags.find((x) => x.id === String(p.bagId));
          if (!bag) throw new Error("Bag not found");
          const design = data.designs.find((d) => d.code === bag.styleNo || d.id === String(p.designId));
          const bom = design?.bom || [{ material: bag.goldQty, qty: bag.grossWt, unit: "g" }];
          for (const line of bom) {
            const lot = data.materialLots.find(
              (l) => l.name.toLowerCase().includes(String(line.material).toLowerCase().slice(0, 4)) || l.type === "metal",
            );
            if (lot && line.unit === "g") {
              lot.weight = round2(Math.max(0, lot.weight - Number(line.qty)));
              data.materialTxns.unshift({
                id: uid("mt"),
                lotId: lot.id,
                kind: "out",
                qty: 1,
                weight: Number(line.qty),
                note: `BOM issue to bag ${bag.bagNo}: ${line.material}`,
                at: new Date().toISOString(),
                userId: user?.id || "",
              });
            }
          }
          data.karigarMetalLedger.unshift({
            id: uid("km"),
            employeeId: bag.employeeId || "",
            employeeName: bag.employeeName || "Floor",
            bagId: bag.id,
            bagNo: bag.bagNo,
            kind: "issue",
            metal: bag.goldQty,
            grams: bag.grossWt,
            pureGrams: bag.pureWt,
            at: new Date().toISOString(),
            note: "BOM explosion issue",
          });
          break;
        }
        case "login_demo": {
          throw new Error("Sign in from the start screen");
        }
        case "upsert_jewelry_piece": {
          const piece = p.piece as JewelryPiece;
          piece.id = piece.id || uid("jp");
          piece.tagNo = piece.tagNo || `TG-${1000 + data.jewelryPieces.length}`;
          piece.createdAt = piece.createdAt || todayISO();
          piece.acknowledged = piece.acknowledged ?? false;
          piece.status = piece.status || "stock";
          const idx = data.jewelryPieces.findIndex((x) => x.id === piece.id);
          if (idx >= 0) data.jewelryPieces[idx] = { ...data.jewelryPieces[idx], ...piece };
          else data.jewelryPieces.unshift(piece);
          data.jewelryTxns.unshift({
            id: uid("jt"),
            kind: (p.txnKind as JewelryTxn["kind"]) || "inward",
            pieceId: piece.id,
            tagNo: piece.tagNo,
            partyName: piece.partyName || "Self",
            metal: piece.metal,
            grossWt: piece.grossWt,
            amount: piece.amount,
            note: String(p.note || piece.status),
            at: new Date().toISOString(),
            userId: user?.id || "",
            userName: user?.name || "User",
          });
          break;
        }
        case "jewelry_action": {
          const piece = data.jewelryPieces.find((x) => x.id === String(p.pieceId));
          if (!piece) throw new Error("Piece not found");
          const kind = String(p.kind) as JewelryTxn["kind"];
          if (kind === "ack") piece.acknowledged = true;
          else if (kind === "unack") piece.acknowledged = false;
          else if (kind === "sale") {
            piece.status = "sold";
            piece.partyName = String(p.partyName || piece.partyName);
            piece.amount = Number(p.amount) || piece.amount;
            const soldTag = (data.stockTags || []).find((t) => t.tagNo === piece.tagNo || (piece.bagId && t.bagId === piece.bagId));
            if (soldTag) {
              soldTag.status = "sold";
              soldTag.partyName = piece.partyName;
            }
          } else if (kind === "sale_return") {
            piece.status = "stock";
            piece.acknowledged = true;
            const returnedTag = (data.stockTags || []).find((t) => t.tagNo === piece.tagNo || (piece.bagId && t.bagId === piece.bagId));
            if (returnedTag && returnedTag.status === "sold") returnedTag.status = "in_stock";
          } else if (kind === "memo_out") {
            piece.status = "memo_out";
            piece.partyName = String(p.partyName || piece.partyName);
          } else if (kind === "memo_in") {
            piece.status = "stock";
            piece.acknowledged = false;
          } else if (kind === "broken") piece.status = "broken";
          else if (kind === "lost") piece.status = "lost";
          else if (kind === "repair") piece.status = "repair";
          else if (kind === "split") {
            const share = round2(piece.grossWt / 2);
            const child: JewelryPiece = {
              ...piece,
              id: uid("jp"),
              tagNo: `${piece.tagNo}-B`,
              grossWt: share,
              netWt: round2(piece.netWt / 2),
              pureWt: round2(piece.pureWt / 2),
              diaPcs: Math.floor(piece.diaPcs / 2),
              diaWt: round2(piece.diaWt / 2),
              amount: Math.round(piece.amount / 2),
              status: "stock",
              acknowledged: false,
              createdAt: todayISO(),
            };
            piece.grossWt = share;
            piece.netWt = round2(piece.netWt);
            piece.tagNo = `${piece.tagNo}-A`;
            data.jewelryPieces.unshift(child);
          } else if (kind === "merge") {
            const other = data.jewelryPieces.find((x) => x.id === String(p.otherId));
            if (!other) throw new Error("Second piece not found");
            piece.grossWt = round2(piece.grossWt + other.grossWt);
            piece.netWt = round2(piece.netWt + other.netWt);
            piece.pureWt = round2(piece.pureWt + other.pureWt);
            piece.diaPcs += other.diaPcs;
            piece.diaWt = round2(piece.diaWt + other.diaWt);
            piece.amount += other.amount;
            other.status = "lost";
          }
          data.jewelryTxns.unshift({
            id: uid("jt"),
            kind,
            pieceId: piece.id,
            tagNo: piece.tagNo,
            partyName: String(p.partyName || piece.partyName),
            metal: piece.metal,
            grossWt: piece.grossWt,
            amount: Number(p.amount) || piece.amount,
            note: String(p.note || kind),
            at: new Date().toISOString(),
            userId: user?.id || "",
            userName: user?.name || "User",
          });
          break;
        }
        case "upsert_party_balance": {
          const row = p.party as PartyBalance;
          row.id = row.id || uid("pb");
          const idx = data.partyBalances.findIndex((x) => x.id === row.id);
          if (idx >= 0) data.partyBalances[idx] = row;
          else data.partyBalances.unshift(row);
          break;
        }
        case "upsert_wax_tree": {
          const tree = p.tree as WaxTreeCalc;
          tree.id = tree.id || uid("wt");
          tree.number = tree.number || `CD-${String(data.waxTrees.length + 1).padStart(3, "0")}`;
          tree.updatedAt = todayISO();
          tree.createdAt = tree.createdAt || todayISO();
          tree.date = tree.date || todayISO();
          tree.item = tree.item || "";
          tree.quantity = Number(tree.quantity) || 0;
          tree.colour = tree.colour || "YELLOW";
          tree.partyName = tree.partyName || "";
          tree.bagQty = Number(tree.bagQty) || 0;
          tree.waxWeightG = Number(tree.waxWeightG) || 0;
          tree.lossPct = Number(tree.lossPct) || 0;
          tree.factorOverride = Number(tree.factorOverride) || 0;
          tree.leftoverMode = tree.leftoverMode === "weight" ? "weight" : "balance";
          tree.leftovers = Array.isArray(tree.leftovers) ? tree.leftovers : [];
          tree.issueScrapG = tree.issueScrapG ?? -1;
          tree.issuePureG = tree.issuePureG ?? -1;
          tree.issueAlloyG = tree.issueAlloyG ?? -1;
          tree.issueDmWtG = Number(tree.issueDmWtG) || 0;
          tree.receiveGhatG = Number(tree.receiveGhatG) || 0;
          tree.receiveScrapG = Number(tree.receiveScrapG) || 0;
          tree.receiveDustG = Number(tree.receiveDustG) || 0;
          tree.dmMissing = Number(tree.dmMissing) || 0;
          tree.receiveGhatCount = Math.max(0, Math.round(Number(tree.receiveGhatCount) || 0));
          tree.receiveBrokenPcs = Math.max(0, Math.round(Number(tree.receiveBrokenPcs) || 0));
          tree.receiveRejectedG = Math.max(0, Number(tree.receiveRejectedG) || 0);
          tree.receiveRunnerG = Math.max(0, Number(tree.receiveRunnerG) || 0);
          tree.receiveBy = String(tree.receiveBy || "");
          tree.receiveAt = String(tree.receiveAt || "");
          tree.receiveNote = String(tree.receiveNote || "");
          tree.receiveMismatchNote = String(tree.receiveMismatchNote || "");
          tree.receiveItems = Array.isArray(tree.receiveItems) ? tree.receiveItems : [];
          if (tree.receiveGhatG < 0 || tree.receiveScrapG < 0 || tree.receiveDustG < 0) throw new Error("Receive weights cannot be negative");
          const prevTree = data.waxTrees.find((x) => x.id === tree.id);
          const prevLot = data.ghatLots.find((l) => l.castingId === tree.id);
          if (prevLot && prevLot.distributedG > 0 && tree.receiveGhatG + 0.009 < prevLot.distributedG + prevLot.centralLossG) {
            throw new Error(`Ghat weight cannot go below already bagged ${round2(prevLot.distributedG + prevLot.centralLossG)} g`);
          }
          if (prevTree && tree.receiveGhatG <= 0 && prevLot && prevLot.distributedG > 0) {
            throw new Error("Cannot clear ghat weight after bags have been made");
          }
          tree.result = tree.result || {
            metalWithLossG: 0,
            metalToAddG: 0,
            fineNeededG: 0,
            alloyNeededG: 0,
            leftoverUsedG: 0,
            leftoverUsedFineG: 0,
            leftoverSurplusG: 0,
            expectedTouch: 0,
            factor: 0,
            issueTotalG: 0,
            receiveTotalG: 0,
            castingLossG: 0,
          };
          const idx = data.waxTrees.findIndex((x) => x.id === tree.id);
          if (idx >= 0) data.waxTrees[idx] = tree;
          else data.waxTrees.unshift(tree);
          syncLotsFromCastings(data);
          const issued = Number(tree.result?.issueTotalG) || 0;
          const received = Number(tree.result?.receiveTotalG) || Number(tree.receiveGhatG) || 0;
          const castLoss = Number(tree.result?.castingLossG) || Math.max(0, issued - received);
          if (issued > 0) postMetal(data, "casting_issue", tree.id, tree.metalCode, issued, Number(tree.result?.fineNeededG) || 0, "out");
          if (received > 0) postMetal(data, "casting_receive", tree.id, tree.metalCode, received, 0, "in");
          if (castLoss > 0) postMetal(data, "casting_loss", tree.id, tree.metalCode, castLoss, 0, "loss");
          pushAudit(data, "upsert_wax_tree", "wax_tree", tree.id, tree.number);
          break;
        }
        case "save_casting_receive": {
          const treeId = String(p.treeId || "");
          const tree = data.waxTrees.find((x) => x.id === treeId);
          if (!tree) throw new Error("Save the casting tree before entering receive");
          const ghat = round2(Number(p.receiveGhatG) || 0);
          const scrap = round2(Number(p.receiveScrapG) || 0);
          const dust = round2(Number(p.receiveDustG) || 0);
          const runner = round2(Number(p.receiveRunnerG) || 0);
          const rejected = round2(Number(p.receiveRejectedG) || 0);
          if ([ghat, scrap, dust, runner, rejected].some((v) => v < 0)) throw new Error("Receive weights cannot be negative");
          if (ghat <= 0) throw new Error("Enter received ghat weight");
          const ghatCount = Math.max(0, Math.round(Number(p.receiveGhatCount) || 0));
          const brokenPcs = Math.max(0, Math.round(Number(p.receiveBrokenPcs) || 0));
          const items = Array.isArray(p.receiveItems) ? p.receiveItems : [];
          const cleanItems = items
            .map((row: Record<string, unknown>) => ({
              id: String(row.id || uid("ri")),
              itemName: String(row.itemName || "").trim(),
              pcs: Math.max(0, Math.round(Number(row.pcs) || 0)),
              brokenPcs: Math.max(0, Math.round(Number(row.brokenPcs) || 0)),
              weightG: round2(Number(row.weightG) || 0),
              size: String(row.size || ""),
              note: String(row.note || ""),
            }))
            .filter((row: { itemName: string; pcs: number; weightG: number }) => row.itemName || row.pcs || row.weightG);
          for (const row of cleanItems) {
            if (!row.itemName) throw new Error("Every item line needs a name");
            if (row.pcs <= 0) throw new Error(`${row.itemName}: pcs must be at least 1`);
            if (row.weightG < 0) throw new Error(`${row.itemName}: weight cannot be negative`);
            if (row.brokenPcs > row.pcs) throw new Error(`${row.itemName}: broken pcs cannot exceed pcs`);
          }
          const itemPcs = cleanItems.reduce((sum: number, row: { pcs: number }) => sum + row.pcs, 0);
          const itemWt = round2(cleanItems.reduce((sum: number, row: { weightG: number }) => sum + row.weightG, 0));
          const mismatchNote = String(p.receiveMismatchNote || "").trim();
          if (ghatCount > 0 && itemPcs > 0 && itemPcs !== ghatCount && !mismatchNote) {
            throw new Error(`Item pcs ${itemPcs} do not match ghat count ${ghatCount}. Add a mismatch reason, or correct the count.`);
          }
          if (itemWt > 0 && Math.abs(itemWt - ghat) > 0.05 && !mismatchNote) {
            throw new Error(`Item weights ${itemWt} g differ from ghat ${ghat} g by more than 0.05 g. Add a mismatch reason.`);
          }
          const issue = Number(tree.result?.issueTotalG) || 0;
          const receivedAll = round2(ghat + scrap + dust + runner + rejected);
          if (issue > 0 && receivedAll - issue > 0.05 && !mismatchNote) {
            throw new Error(`Received ${receivedAll} g is more than issued ${issue} g. Add a mismatch reason if the scale gain is real.`);
          }
          const lotBefore = data.ghatLots.find((l) => l.castingId === tree.id);
          if (lotBefore && lotBefore.distributedG > 0 && ghat + 0.009 < lotBefore.distributedG + lotBefore.centralLossG) {
            throw new Error(`Ghat weight cannot go below already bagged ${round2(lotBefore.distributedG + lotBefore.centralLossG)} g`);
          }
          tree.receiveGhatG = ghat;
          tree.receiveScrapG = scrap;
          tree.receiveDustG = dust;
          tree.receiveRunnerG = runner;
          tree.receiveRejectedG = rejected;
          tree.receiveGhatCount = ghatCount;
          tree.receiveBrokenPcs = brokenPcs;
          tree.receiveBy = String(p.receiveBy || user?.name || "");
          tree.receiveAt = String(p.receiveAt || todayISO());
          tree.receiveNote = String(p.receiveNote || "");
          tree.receiveMismatchNote = mismatchNote;
          tree.receiveItems = cleanItems;
          tree.updatedAt = todayISO();
          const receiveTotal = round2(ghat + scrap + dust + runner + rejected);
          tree.result = {
            ...tree.result,
            receiveTotalG: receiveTotal,
            castingLossG: round2(issue - receiveTotal),
          };
          syncLotsFromCastings(data);
          const lot = data.ghatLots.find((l) => l.castingId === tree.id);
          if (!lot) throw new Error("Central lot was not created");
          lot.ghatCount = ghatCount;
          lot.receiveBy = tree.receiveBy;
          lot.note = tree.receiveNote || lot.note;
          lot.itemSummary = cleanItems.map((row: { pcs: number; itemName: string }) => `${row.pcs} ${row.itemName}`).join(", ");

          const bagRows = Array.isArray(p.bags) ? p.bags : [];
          if (bagRows.length) {
            if (lot.status === "closed") throw new Error("This lot is closed. Reopen is not allowed after remainder was booked as loss.");
            const central = centralDept(data);
            let add = 0;
            const prepared: {
              itemName: string;
              pcs: number;
              weightG: number;
              note: string;
              size: string;
              styleNo: string;
              grossWt: number;
              netWt: number;
              stoneWt: number;
              stonePcs: number;
              tareWt: number;
              label: string;
              employeeName: string;
              toDeptId: string;
            }[] = [];
            for (const row of bagRows) {
              const itemName = String(row.itemName || "").trim();
              const pcs = Math.round(Number(row.pcs) || 0);
              const grossWt = round2(Number(row.grossWt) || 0);
              const tareWt = round2(Number(row.tareWt) || 0);
              const stoneWt = round2(Number(row.stoneWt) || 0);
              const stonePcs = Math.max(0, Math.round(Number(row.stonePcs) || 0));
              const enteredNet = Number(row.netWt);
              const metal = Number.isFinite(enteredNet) && enteredNet > 0 ? round2(enteredNet) : bagMetalWt(grossWt || Number(row.weightG) || 0, tareWt, stoneWt);
              const weightG = metal > 0 ? metal : round2(Number(row.weightG) || 0);
              if (!itemName) throw new Error("Each bag needs an item");
              if (pcs < 1) throw new Error(`${itemName}: bag pcs must be at least 1`);
              if (weightG <= 0) throw new Error(`${itemName}: bag metal weight must be more than 0`);
              if (tareWt < 0 || stoneWt < 0 || grossWt < 0) throw new Error("Bag weights cannot be negative");
              if (grossWt > 0 && weightG - grossWt > 0.009) throw new Error(`${itemName}: net metal cannot be more than gross weight`);
              const toDeptId = String(row.toDeptId || central.id);
              const dest = data.departments.find((d) => d.id === toDeptId);
              if (!dest) throw new Error("Bag destination department not found");
              if (dest.active === false) throw new Error(`${dest.name} is inactive`);
              add = round2(add + weightG);
              prepared.push({
                itemName,
                pcs,
                weightG,
                note: String(row.note || ""),
                size: String(row.size || ""),
                styleNo: String(row.styleNo || ""),
                grossWt: grossWt || weightG,
                netWt: weightG,
                stoneWt,
                stonePcs,
                tareWt,
                label: String(row.label || ""),
                employeeName: String(row.employeeName || tree.receiveBy || user?.name || ""),
                toDeptId,
              });
            }
            if (add - lot.remainingG > 0.009) throw new Error(`Bags total ${add} g is more than remaining ${lot.remainingG} g`);
            const bagPcs = prepared.reduce((sum, row) => sum + row.pcs, 0);
            if (ghatCount > 0 && bagPcs > ghatCount + brokenPcs && !mismatchNote) {
              throw new Error(`Bag pcs ${bagPcs} exceed ghat count ${ghatCount}. Add a mismatch reason if pieces were split.`);
            }
            for (const row of prepared) {
              const bag: GhatBag = {
                id: uid("gb"),
                bagNo: nextBagNo(data.ghatBags),
                lotId: lot.id,
                castingId: lot.castingId,
                treeName: lot.treeName,
                partyName: lot.partyName,
                metalCode: lot.metalCode,
                colour: lot.colour,
                itemName: row.itemName,
                pcs: row.pcs,
                startWt: row.weightG,
                currentWt: row.weightG,
                lossWt: 0,
                departmentId: central.id,
                status: "active",
                employeeName: row.employeeName,
                note: row.note,
                createdAt: todayISO(),
                updatedAt: todayISO(),
                size: row.size,
                styleNo: row.styleNo,
                grossWt: row.grossWt,
                netWt: row.netWt,
                stoneWt: row.stoneWt,
                stonePcs: row.stonePcs,
                tareWt: row.tareWt,
                label: row.label,
              };
              data.ghatBags.unshift(bag);
              data.ghatMoves.unshift({
                id: uid("gm"),
                bagId: bag.id,
                bagNo: bag.bagNo,
                lotId: lot.id,
                fromDeptId: central.id,
                toDeptId: central.id,
                inWt: row.weightG,
                outWt: row.weightG,
                lossWt: 0,
                employeeName: row.employeeName || user?.name || "Central",
                note: `Bag made · ${row.pcs} ${row.itemName}${row.size ? ` · size ${row.size}` : ""}`,
                at: new Date().toISOString(),
              });
              if (row.toDeptId && row.toDeptId !== central.id) {
                data.ghatMoves.unshift({
                  id: uid("gm"),
                  bagId: bag.id,
                  bagNo: bag.bagNo,
                  lotId: lot.id,
                  fromDeptId: central.id,
                  toDeptId: row.toDeptId,
                  inWt: row.weightG,
                  outWt: row.weightG,
                  lossWt: 0,
                  employeeName: row.employeeName || user?.name || "Central",
                  note: "Issued from receive",
                  at: new Date().toISOString(),
                });
                bag.departmentId = row.toDeptId;
                const dest = data.departments.find((d) => d.id === row.toDeptId);
                if (dest?.kind === "vault" || dest?.name.toUpperCase() === "VAULT") bag.status = "done";
              }
            }
            lot.distributedG = round2(lot.distributedG + add);
            lot.remainingG = round2(Math.max(0, lot.receiveGhatG - lot.distributedG - lot.centralLossG));
            lot.status = lot.remainingG <= 0.009 ? "split" : "partial";
          }
          pushAudit(data, "save_casting_receive", "wax_tree", tree.id, `${tree.number} ghat ${ghat} · bags ${bagRows.length}`);
          break;
        }
        case "cancel_ghat_bag": {
          const bag = data.ghatBags.find((x) => x.id === String(p.bagId));
          if (!bag) throw new Error("Bag not found");
          if (bag.status === "cancelled") throw new Error("Bag is already cancelled");
          const history = data.ghatMoves.filter((m) => m.bagId === bag.id);
          const movedOn = history.some((m) => m.fromDeptId !== m.toDeptId);
          if (movedOn || bag.departmentId !== centralDept(data).id) {
            throw new Error("Only a bag still at Central, and not yet moved, can be cancelled");
          }
          if (Math.abs(bag.currentWt - bag.startWt) > 0.009) throw new Error("Bag weight changed after making. Cancel is blocked.");
          bag.status = "cancelled";
          bag.updatedAt = todayISO();
          const lot = data.ghatLots.find((l) => l.id === bag.lotId);
          if (lot) {
            lot.distributedG = round2(Math.max(0, lot.distributedG - bag.startWt));
            lot.remainingG = round2(Math.max(0, lot.receiveGhatG - lot.distributedG - lot.centralLossG));
            lot.status = lot.distributedG <= 0.009 ? "central" : lot.remainingG <= 0.009 ? "split" : "partial";
          }
          data.ghatMoves.unshift({
            id: uid("gm"),
            bagId: bag.id,
            bagNo: bag.bagNo,
            lotId: bag.lotId,
            fromDeptId: bag.departmentId,
            toDeptId: bag.departmentId,
            inWt: bag.currentWt,
            outWt: 0,
            lossWt: 0,
            employeeName: user?.name || "",
            note: String(p.note || "Bag cancelled, weight returned to Central"),
            at: new Date().toISOString(),
          });
          pushAudit(data, "cancel_ghat_bag", "ghat_bag", bag.id, bag.bagNo);
          break;
        }
        case "split_ghat_lot": {
          syncLotsFromCastings(data);
          const lot = data.ghatLots.find((x) => x.id === String(p.lotId));
          if (!lot) throw new Error("Ghat lot not found");
          if (lot.status === "closed") throw new Error("This lot is already closed");
          const rows = Array.isArray(p.bags) ? p.bags : [];
          if (!rows.length) throw new Error("Add at least one bag");
          const central = centralDept(data);
          let add = 0;
          const prepared: { itemName: string; pcs: number; weightG: number; note: string }[] = [];
          for (const row of rows) {
            const weightG = round2(Number(row.weightG) || 0);
            const pcs = Math.max(0, Number(row.pcs) || 0);
            const itemName = String(row.itemName || "").trim();
            if (!itemName) throw new Error("Each bag needs an item name");
            if (weightG <= 0) throw new Error("Each bag needs a weight");
            add = round2(add + weightG);
            prepared.push({ itemName, pcs: pcs || 1, weightG, note: String(row.note || "") });
          }
          if (add - lot.remainingG > 0.009) throw new Error(`Bags total ${add} g is more than remaining ${lot.remainingG} g`);
          for (const row of prepared) {
            const bag: GhatBag = {
              id: uid("gb"),
              bagNo: nextBagNo(data.ghatBags),
              lotId: lot.id,
              castingId: lot.castingId,
              treeName: lot.treeName,
              partyName: lot.partyName,
              metalCode: lot.metalCode,
              colour: lot.colour,
              itemName: row.itemName,
              pcs: row.pcs,
              startWt: row.weightG,
              currentWt: row.weightG,
              lossWt: 0,
              departmentId: central.id,
              status: "active",
              employeeName: "",
              note: row.note,
              createdAt: todayISO(),
              updatedAt: todayISO(),
            };
            data.ghatBags.unshift(bag);
            const move: GhatMove = {
              id: uid("gm"),
              bagId: bag.id,
              bagNo: bag.bagNo,
              lotId: lot.id,
              fromDeptId: central.id,
              toDeptId: central.id,
              inWt: row.weightG,
              outWt: row.weightG,
              lossWt: 0,
              employeeName: user?.name || "Central",
              note: `Bag made · ${row.pcs} ${row.itemName}`,
              at: new Date().toISOString(),
            };
            data.ghatMoves.unshift(move);
          }
          lot.distributedG = round2(lot.distributedG + add);
          lot.remainingG = round2(Math.max(0, lot.receiveGhatG - lot.distributedG - lot.centralLossG));
          lot.status = lot.remainingG <= 0.009 ? "split" : "partial";
          pushAudit(data, "split_ghat_lot", "ghat_lot", lot.id, `${lot.number} · ${prepared.length} bags`);
          break;
        }
        case "close_ghat_lot": {
          const lot = data.ghatLots.find((x) => x.id === String(p.lotId)) as GhatLot | undefined;
          if (!lot) throw new Error("Ghat lot not found");
          const loss = round2(Math.max(0, lot.remainingG));
          lot.centralLossG = round2(lot.centralLossG + loss);
          lot.remainingG = 0;
          lot.status = "closed";
          lot.note = String(p.note || lot.note || "Remainder booked as central loss");
          pushAudit(data, "close_ghat_lot", "ghat_lot", lot.id, `${lot.number} loss ${loss}`);
          break;
        }
        case "move_ghat_bag": {
          const bag = data.ghatBags.find((x) => x.id === String(p.bagId));
          if (!bag) throw new Error("Bag not found");
          if (bag.status !== "active") throw new Error("Bag is not active");
          const toDeptId = String(p.toDeptId || "");
          if (!toDeptId) throw new Error("Choose a department");
          const destDept = data.departments.find((d) => d.id === toDeptId);
          if (!destDept) throw new Error("Department not found");
          if (destDept.active === false) throw new Error(`${destDept.name} is inactive`);
          const inWt = round2(Number(p.inWt ?? bag.currentWt) || bag.currentWt);
          const outWt = round2(Number(p.outWt ?? inWt) || 0);
          if (outWt < 0) throw new Error("Out weight cannot be negative");
          if (outWt - inWt > 0.009) throw new Error("Out weight cannot be more than in weight");
          const lossWt = round2(Math.max(0, inWt - outWt));
          const ghatDept = data.departments.find((d) => d.id === bag.departmentId);
          bookBagLoss(data, {
            bagId: bag.id,
            bagNo: bag.bagNo,
            departmentId: bag.departmentId,
            stage: ghatDept?.name || bag.departmentId,
            lossWt,
            lossFine: 0,
            inWt,
            outWt,
            metal: bag.metalCode,
          });
          data.ghatMoves.unshift({
            id: uid("gm"),
            bagId: bag.id,
            bagNo: bag.bagNo,
            lotId: bag.lotId,
            fromDeptId: bag.departmentId,
            toDeptId,
            inWt,
            outWt,
            lossWt,
            employeeName: String(p.employeeName || user?.name || ""),
            note: String(p.note || ""),
            at: new Date().toISOString(),
          });
          bag.departmentId = toDeptId;
          bag.currentWt = outWt;
          bag.lossWt = round2(bag.lossWt + lossWt);
          bag.employeeName = String(p.employeeName || bag.employeeName || "");
          bag.updatedAt = todayISO();
          if (p.note) bag.note = String(p.note);
          const dest = data.departments.find((d) => d.id === toDeptId);
          if (dest?.kind === "vault" || dest?.name.toUpperCase() === "VAULT") bag.status = "done";
          pushAudit(data, "move_ghat_bag", "ghat_bag", bag.id, `${bag.bagNo} → ${dest?.name || toDeptId}`);
          break;
        }
        case "weigh_ghat_bag": {
          const bag = data.ghatBags.find((x) => x.id === String(p.bagId));
          if (!bag) throw new Error("Bag not found");
          const next = round2(Number(p.weightG) || 0);
          if (next < 0) throw new Error("Weight cannot be negative");
          const lossWt = round2(Math.max(0, bag.currentWt - next));
          data.ghatMoves.unshift({
            id: uid("gm"),
            bagId: bag.id,
            bagNo: bag.bagNo,
            lotId: bag.lotId,
            fromDeptId: bag.departmentId,
            toDeptId: bag.departmentId,
            inWt: bag.currentWt,
            outWt: next,
            lossWt,
            employeeName: String(p.employeeName || user?.name || ""),
            note: String(p.note || "Weigh / process loss"),
            at: new Date().toISOString(),
          });
          bag.currentWt = next;
          bag.lossWt = round2(bag.lossWt + lossWt);
          bag.updatedAt = todayISO();
          pushAudit(data, "weigh_ghat_bag", "ghat_bag", bag.id, bag.bagNo);
          break;
        }
        case "complete_ghat_bag": {
          const bag = data.ghatBags.find((x) => x.id === String(p.bagId));
          if (!bag) throw new Error("Bag not found");
          bag.status = "done";
          bag.updatedAt = todayISO();
          pushAudit(data, "complete_ghat_bag", "ghat_bag", bag.id, bag.bagNo);
          break;
        }
        case "delete_wax_tree": {
          const id = String(p.id);
          const linked = (data.ghatBags || []).filter((b) => b.castingId === id && b.status !== "cancelled");
          if (linked.length) throw new Error("This casting has ghat bags. Cancel unmoved bags first, or keep the slip for history.");
          data.waxTrees = data.waxTrees.filter((x) => x.id !== id);
          data.ghatLots = (data.ghatLots || []).filter((l) => l.castingId !== id);
          break;
        }
        case "vault_bag_to_jewelry": {
          const bag = data.bags.find((x) => x.id === String(p.bagId));
          if (!bag) throw new Error("Bag not found");
          bag.status = "done";
          bag.pipelineStage = "vault_inward";
          const piece: JewelryPiece = {
            id: uid("jp"),
            tagNo: `TG-B${bag.bagNo}`,
            styleNo: bag.styleNo,
            category: bag.category,
            metal: bag.goldQty,
            color: "YG",
            grossWt: bag.grossWt,
            netWt: bag.netWtB,
            pureWt: bag.pureWt,
            diaPcs: bag.diaPcs,
            diaWt: bag.diaWt,
            amount: bag.estimatedCost || 0,
            partyName: bag.clientName,
            branchId: data.branches[0]?.id || "",
            bagId: bag.id,
            bagNo: bag.bagNo,
            status: "stock",
            acknowledged: false,
            imageNote: bag.imageNote,
            imageDataUrl: bag.imageDataUrl,
            createdAt: todayISO(),
          };
          data.jewelryPieces.unshift(piece);
          try {
            tagFromBag(data, bag.id, piece.tagNo);
          } catch {
            /* bag may already carry a tag */
          }
          data.jewelryTxns.unshift({
            id: uid("jt"),
            kind: "inward",
            pieceId: piece.id,
            tagNo: piece.tagNo,
            partyName: piece.partyName,
            metal: piece.metal,
            grossWt: piece.grossWt,
            amount: piece.amount,
            note: `Vault from bag ${bag.bagNo}`,
            at: new Date().toISOString(),
            userId: user?.id || "",
            userName: user?.name || "User",
          });
          break;
        }
        case "create_bags_from_po": {
          const po = data.purchaseOrders.find((x) => x.id === String(p.poId));
          if (!po) throw new Error("PO not found");
          const deptId = String(p.departmentId || data.departments[0]?.id || "");
          const bagTypeId = p.bagTypeId ? String(p.bagTypeId) : data.bagTypes[0]?.id;
          for (const line of po.lines) {
            if (line.bagId && data.bags.some((b) => b.id === line.bagId)) continue;
            const bag: Bag = {
              id: uid("bg"),
              bagNo: nextFloorBagNo(data.bags),
              poId: po.id,
              poLineId: line.id,
              orderNo: po.orderNo,
              styleNo: line.styleNo,
              clientName: po.clientName,
              category: line.category,
              bagTypeId,
              departmentId: deptId,
              employeeName: "",
              stampInstruction: line.stampInstruction || "ORDER",
              bQty: line.qty,
              goldQty: line.metal,
              grossWt: line.metalWeights?.grossWt || 0,
              netWtB: line.metalWeights?.netWtB || line.metalWeights?.netWt || 0,
              pureWt: line.metalWeights?.pureWt || 0,
              diaPcs: line.diamond?.pcs || 0,
              diaWt: line.diamond?.wt || 0,
              csPcs: 0,
              csWt: 0,
              status: "active",
              repairing: false,
              unacknowledged: true,
              watchList: false,
              notes: line.notes || "",
              lastProcessDays: 0,
              pipelineStage: "cad_wax",
              metalCost: round2((line.metalWeights?.pureWt || 0) * 5430),
              stoneCost: round2((line.diamond?.wt || 0) * 48000),
              labourCost: 2800,
              estimatedCost: 0,
              createdAt: todayISO(),
            };
            bag.estimatedCost = round2((bag.metalCost || 0) + (bag.stoneCost || 0) + (bag.labourCost || 0));
            data.bags.unshift(bag);
            line.bagId = bag.id;
          }
          po.status = "in_process";
          pushAudit(data, "create_bags_from_po", "purchaseOrder", po.id, po.orderNo);
          break;
        }
        default:
          throw new Error(`Unknown action: ${action}`);
      }
      return data;
    });

    const storeId = sessionStoreId();
    if (storeId && (action === "org_add_member" || action === "org_update_member" || action === "org_start_blank" || action === "org_save_company")) {
      await syncOrgEmails(storeId, store.users.map((user) => user.email), store.settings.name);
    }
    if (action === "org_start_blank") {
      const response = NextResponse.json(entryDirectory());
      response.headers.set("Set-Cookie", clearSessionCookie());
      return response;
    }
    return NextResponse.json(shopResponse(store));
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Unknown error" },
      { status: 400 },
    );
  }
}

// local alias for Invoice type used above
type Invoice = import("@/lib/types").Invoice;

"use client";

import Link from "next/link";
import { ArrowRight, CaretDown, Lightbulb } from "@phosphor-icons/react";

type Guide = {
  title: string;
  steps: string[];
  links?: { href: string; label: string }[];
};

const GUIDES: Record<string, Guide> = {
  dashboard: {
    title: "Each job has one desk. Open that desk, then follow its steps.",
    steps: [
      "Sign in first. A new organisation waits for super admin approval, then the owner finishes setup.",
      "A new manufacturing order starts on Product order. Save the order, then Generate bags.",
      "Metal, department movement, and stage loss all happen on Bags. Select the bag before issue or transfer.",
      "Bag status shows where a bag is. Reports print the same movement and loss.",
      "Casting is the wax tree. Ghat floor splits the received cast weight. Those ghat bags are separate from production bags.",
      "Party money and fine are on Accounts. GST, girvi, kitty, and books are on GST, girvi, books.",
    ],
    links: [
      { href: "/app/login", label: "Login" },
      { href: "/app/po-orders", label: "Product order" },
      { href: "/app/bags", label: "Bags" },
    ],
  },
  "po-orders": {
    title: "Product order is the manufacturing order. Bags are created from this desk.",
    steps: [
      "Search finds an existing order by number or client.",
      "Order Detail needs a client and a style from Style master. Enter quantity, gross weight, and diamond weight, then Save PO.",
      "Order Items adds another style line to the selected order.",
      "Document attaches the CAD or sketch.",
      "Generate bags creates one bag for each line that does not already have a bag. A line that already has a bag is skipped.",
      "Order remarks saves the phrases used on a product order, then writes the remark onto the selected order.",
      "Exploration shows the bags made from this order, with department and weight.",
      "Quote to PO converts a saved quotation. Quotation itself is entered on the Quotation desk.",
    ],
    links: [
      { href: "/app/styles", label: "Style master" },
      { href: "/app/mfg-quotations", label: "Quotation" },
      { href: "/app/bags", label: "Bags" },
    ],
  },
  bags: {
    title: "Bags is the only desk for production bag create, metal issue, department move, and stage loss.",
    steps: [
      "All bags: click a row to select it. Move opens department transfer for that bag.",
      "Create or edit: leave Bag no blank to auto-number. Style must exist in Style master. Net weight cannot be more than gross.",
      "A bag can also be created from Product order with Generate bags. After that, use this desk.",
      "Metal issue: select the bag first. Choose the metal lot. Gross must be more than 0. Tunch must be between 0 and 100. Net is gross minus less, and net must stay above 0.",
      "Fine equals net times tunch divided by 100. The lot loses the gross weight. The bag gains gross, net, and fine.",
      "Dept transfer: select the bag. Choose the next department. In weight is the weight coming in. Out weight is the weight leaving.",
      "Loss equals in weight minus out weight. The loss is booked on the department the bag is leaving. Out weight cannot be more than in weight.",
      "After transfer the bag weight becomes the out weight, pure weight drops by the loss fine, and the new department must acknowledge the bag.",
      "Tree, batch, rejection, and attendance stay on this desk. They do not create a second bag movement.",
    ],
    links: [
      { href: "/app/po-orders", label: "Product order" },
      { href: "/app/wip", label: "Bag status" },
      { href: "/app/mfg-reports?group=movement", label: "Movement reports" },
    ],
  },
  wip: {
    title: "Bag status shows the current floor. It does not move a bag.",
    steps: [
      "Filter by department, category, date, or bag number.",
      "Orange means overdue. Blue means the bag is waiting for acknowledgement. Red means repair.",
      "To change department or book loss, open Bags and use Dept transfer.",
      "Printed WIP reports are on Reports.",
    ],
    links: [
      { href: "/app/bags", label: "Bags" },
      { href: "/app/mfg-reports", label: "Reports" },
    ],
  },
  pipeline: {
    title: "Pipeline board shows the stage of a bag. It does not book weight loss.",
    steps: [
      "Drag a card to the next stage when you only need the stage picture.",
      "When the bag must change department and the weight must be recorded, use Bags, Dept transfer.",
      "Loss is booked only on that transfer, from in weight minus out weight.",
    ],
    links: [{ href: "/app/bags", label: "Bags" }],
  },
  production: {
    title: "Production jobs is the karigar job card desk. Direct bag metal stays on Bags.",
    steps: [
      "Create the job card, then open Issue and receive.",
      "Issue sends metal to the karigar on that job card. Receive brings metal back. Loss and dust are entered on receive.",
      "Transfer moves the job card to the next job. Close hisab when the job is finished.",
      "Wax feeding, kachi, and melt stay on this desk.",
      "Lots is the lot ID list. Create, consume, reject, and merge lots there.",
      "To give metal straight to a bag, open Bags and use Metal issue.",
      "Weight trials, older wax logs, and BOM design save are on the trial desk linked below.",
      "Job bags numbers the open job cards. Number them from the reports view of this desk.",
      "Karigar issue, receive, and pending lot prints are on Reports.",
    ],
    links: [
      { href: "/app/production?tab=lots", label: "Lot ID list" },
      { href: "/app/bags?tab=issue", label: "Bag metal issue" },
      { href: "/app/manufacturing", label: "Weight trials and wax logs" },
      { href: "/app/mfg-masters?tab=employees", label: "Employees" },
      { href: "/app/mfg-reports?group=mfgprint", label: "Manufacturing prints" },
    ],
  },
  casting: {
    title: "Casting calculates the tree and records receive weight.",
    steps: [
      "Enter tree number, purity, colour, wax weight, bag quantity, and party.",
      "The calculator gives metal and alloy. Issue those weights.",
      "When the cast comes back, enter receive weight. Loss is issue minus receive.",
      "Reports and graphs are the Reports tab on this same desk.",
      "After receive, split the weight on Ghat floor.",
    ],
    links: [{ href: "/app/ghat-floor", label: "Ghat floor" }],
  },
  ghat: {
    title: "Ghat floor splits cast receive into ghat bags. Production bag transfer stays on Bags.",
    steps: [
      "Central split: choose the received lot, enter each ghat item, pieces, and weight, then create the ghat bags.",
      "Department stock shows ghat weight and loss by department.",
      "Ghat bag movement moves a ghat bag and records its loss. This is the ghat bag, not the production bag from Product order.",
      "Production bags, their metal, and their department loss are handled on Bags.",
    ],
    links: [
      { href: "/app/wax-tree", label: "Casting" },
      { href: "/app/bags", label: "Production bags" },
    ],
  },
  trade: {
    title: "Customer trade is for members, customer orders, wholesale, and retail.",
    steps: [
      "Save the member before an order, girvi, or kitty.",
      "A customer order can be turned into a product order. Manufacturing lines themselves are edited on Product order.",
      "Work book lists customer work. Web order register lists orders marked as web orders.",
      "Wholesale posts fine and party balance.",
      "Retail sale marks the piece and writes the unpaid balance.",
      "Repair receive and status are on the Repair tab. GST sale, cash sale, and estimate are on GST, girvi, books.",
    ],
    links: [
      { href: "/app/po-orders", label: "Product order" },
      { href: "/app/trade?tab=repair", label: "Repair" },
      { href: "/app/books", label: "GST, girvi, books" },
    ],
  },
  quotations: {
    title: "Quotation is the estimate before a product order.",
    steps: [
      "Fill Order Detail with client and style, then save.",
      "Add lines on Order Items.",
      "Convert to PO creates the product order. After that, generate bags on Product order.",
      "Quotation terms save the valid date, wastage, and making on the selected quotation.",
    ],
    links: [{ href: "/app/po-orders", label: "Product order" }],
  },
  styles: {
    title: "Style master is the style a product order uses.",
    steps: [
      "Save style number, name, category, metal, default weights, and sizes.",
      "Product order and bag create both require a style that exists here.",
      "This is the only place to add a design. Stock and tags shows each style's bags, wax, orders, and tags under Design connections.",
    ],
    links: [{ href: "/app/po-orders", label: "Product order" }],
  },
  stock: {
    title: "Stock and tags is the item, tag, design, sauda, bullion, view, box, opening, approval, and diamond desk.",
    steps: [
      "Item master saves metal, stamp, and unit. Purity comes from the matching metal quality in Main master. Click an item to update it, set reorder, or merge it.",
      "Item masters on this desk hold group code, unit, remark, tagging code, extra field, and rates.",
      "Tag stock holds tag number, weight, tunch, fine, status, and box. A sold GST piece marks the matching tag sold.",
      "Stock views list opening stock, approval, journal, in hand, arrival, issue, weight range, age, reorder, sale cuts, and tag history.",
      "Box tags put an in-stock tag into a box and take it out again. Only a tag already in that box can come out.",
      "Diamond rates save clarity rates, Rapaport rates, label print setting, and daily in or out.",
      "Designs are added in Style master. Design connections shows where each design is used.",
      "Pending sauda settles into bullion. Bullion purchase and sale update party fine.",
      "Bullion also holds naam jama, bullion names, MCX rates, party sauda, clearing, standings, hisab print, badla, and daily bhav.",
      "Item classes and item detail are on Item master. Tag print, RFID, hallmark, split, and merge are on Tag stock.",
      "Opening stock, physical count, tagged transfer, approval, stock journal, and metal by stamp or site are on Stock views.",
      "Diamond masters and stone lots are on Diamond rates.",
    ],
    links: [
      { href: "/app/stock?tab=tags", label: "Tag print, RFID, hallmark" },
      { href: "/app/stock?tab=views", label: "Opening stock, approval, journal" },
      { href: "/app/stock?tab=diamond", label: "Diamond setup" },
      { href: "/app/jewelry", label: "Finished jewelry" },
    ],
  },
  material: {
    title: "Material lots is the only desk for lot stock, requisition, dust, and reconciliation.",
    steps: [
      "Stock as on shows each lot and its weight.",
      "Bag metal issue takes weight out of a lot. Issue metal from Bags, not from this desk.",
      "Requisition asks for material. Dust records recovery. Reconciliation compares book and physical.",
      "Material reports repeat these figures for print.",
    ],
    links: [
      { href: "/app/bags?tab=issue", label: "Issue metal to bag" },
      { href: "/app/mfg-reports?group=material", label: "Material reports" },
    ],
  },
  jewelry: {
    title: "Finished jewelry is the piece desk: inward, sale, memo, merge, and split.",
    steps: [
      "Lookup finds a piece.",
      "Self inward brings a finished piece into stock.",
      "Sale or memo issues the piece. Merge and split change piece identity. Acknowledge confirms receipt.",
      "Tag master and tag status stay on Stock and tags.",
    ],
    links: [{ href: "/app/stock?tab=tags", label: "Tag stock" }],
  },
  accounts: {
    title: "Accounts is the only desk for outstanding, party ledger, cash, bank, journal, metal voucher, and wage recovery.",
    steps: [
      "Parties can be updated, made inactive, or merged from the Parties tab. Click a party to load city, location, group, staff, and monthly target.",
      "Outstanding shows who owes amount and fine. Use the cut for receivable, payable, gold, silver, past credit days, or every account balance.",
      "Positive due means the party owes the shop. Negative due means the shop owes the party.",
      "Cash and bank post receipt, payment, and contra. Journal posts a paired entry.",
      "Metal voucher posts issue or receive and calculates fine from gross, less, and tunch.",
      "Wage recovery collects an open recovery from cash or bank.",
      "Party rates, credit limit, interest, cheque book, stamp account, and staff list stay on this desk.",
      "Bank registration, statement, balance enquiry, online payment, and bank reconcile stay on the Bank tab. Cash and bank vouchers stay on Cash / bank.",
      "Bill-wise and age-wise outstanding are on Outstanding. Account groups, sub accounts, and currency are on Account setup.",
      "Metal hisab vouchers and karigar loss posting are on the hisab desk linked below. Receivable figures themselves stay on Outstanding.",
    ],
    links: [
      { href: "/app/account", label: "Metal hisab and karigar loss" },
      { href: "/app/accounts?tab=rates", label: "Party rates" },
      { href: "/app/accounts?tab=interest", label: "Interest" },
      { href: "/app/books", label: "GST, girvi, books" },
    ],
  },
  hisab: {
    title: "Metal hisab posts the older metal voucher and karigar loss. Party outstanding stays on Accounts.",
    steps: [
      "Metal hisab and Issue or return post issue, return, receipt, payment, or adjustment against a party.",
      "Karigar loss above half a gram of pure can create a wage recovery. Collect that recovery on Accounts, Wage recovery.",
      "Who owes money and fine is listed on Accounts, Outstanding.",
    ],
    links: [
      { href: "/app/accounts", label: "Accounts outstanding" },
      { href: "/app/accounts?tab=wage", label: "Wage recovery" },
    ],
  },
  books: {
    title: "GST, girvi, kitty, and books is the billing and scheme desk.",
    steps: [
      "GST sale and purchase calculate CGST and SGST inside the state, and IGST outside. The invoice is written on the party ledger. Unpaid amount updates the party. Paid amount is a cash receipt or payment.",
      "A bill can take salesman, coupon, online payment reference, narration, labour, polish, making, wastage, discount, and a bill sundry for that kind.",
      "When party rates are switched on, a matching saved rate fills labour and wastage if those are left blank.",
      "Billing vouchers post commission, naam, jama, depreciation, society, and capital interest against the party.",
      "Catalogue group and e-catalogue items are saved on the Catalogue tab of this desk.",
      "Girvi pledge needs a member, weight, tunch, and principal. Payment clears interest first, then principal. Redeem needs the full outstanding.",
      "Opening girvi, opening amount receipt, multiple receipt, transfer, piece details, pledge place, loss, remarks, and Hindi dates are on the Girvi tab.",
      "Kitty installment must equal the plan amount. The last installment credits the bonus. Member card points and online kitty are on the Kitty tab.",
      "Girvi receipt, return, and transfer numbers follow the series on Login.",
      "Day book, stock book, and fine book read the vouchers already posted.",
      "Cash sale, estimate, sale return, purchase return, old gold, and bill sundries are on the GST tab.",
      "Daily sheet, GSTR, tax deduction, and statements are on the Day book tab. Print stays on Reports.",
      "Freeze, day close, backup, reminders, and messages are on Login, Owner tools, Shop.",
    ],
    links: [
      { href: "/app/books?tab=gst", label: "Cash sale, estimate, returns" },
      { href: "/app/books?tab=girvi", label: "Girvi transfer, place, and loss" },
      { href: "/app/books?tab=day", label: "GSTR, TDS, statements" },
      { href: "/app/login?tab=owner", label: "Freeze, close, backup" },
      { href: "/app/mfg-reports", label: "Girvi and books print" },
    ],
  },
  reports: {
    title: "Reports is the print desk. Daily entry stays on the desk that owns the work.",
    steps: [
      "Search or choose a group on the left, then the report.",
      "Manufacturing reports keep department, date, and bag filters.",
      "Shop reports use from date, to date, party, and a search, then Show report.",
      "Export Excel or CSV, or print the current cut.",
      "To bill, receive, or move stock, use GST, Stock and tags, Accounts, or Bags.",
      "Loss and costing tables, plus a manual karigar metal entry, are on the loss desk linked below.",
    ],
    links: [
      { href: "/app/bags", label: "Bags" },
      { href: "/app/wip", label: "Bag status" },
      { href: "/app/analytics", label: "Loss, costing, karigar metal" },
      { href: "/app/books", label: "GST, girvi, books" },
      { href: "/app/accounts", label: "Accounts" },
    ],
  },
  analytics: {
    title: "This desk keeps loss lists, bag costing, and a manual karigar metal entry.",
    steps: [
      "Floor charts live on Dashboard.",
      "Loss and recovery lists each transfer loss and each dust entry.",
      "Bag costing lists metal, stone, labour, and total for each bag.",
      "Karigar metal posts a manual issue, return, loss, or recovery for an employee.",
      "Automatic bag loss is booked when a bag is transferred on Bags.",
    ],
    links: [
      { href: "/app", label: "Dashboard" },
      { href: "/app/bags?tab=move", label: "Bag transfer" },
    ],
  },
  manufacturing: {
    title: "Weight trials, wax logs, and BOM design save live here. Floor position lives on Dashboard.",
    steps: [
      "Weight trial: choose the order and stage, enter in weight and out weight, then save. Loss is in minus out.",
      "Wax log records created and consumed wax against an old manufacturing order.",
      "BOM design save stores a design code, metal, target weight, and material lines.",
      "Production wax feeding and job cards stay on Production jobs. Bag loss stays on Bags.",
    ],
    links: [
      { href: "/app/production", label: "Production jobs" },
      { href: "/app", label: "Dashboard" },
    ],
  },
  masters: {
    title: "Production masters hold the main master, base metal rules, bag type, process, routing, rejection, employee, manufacturer, labour, alloy, sites, holiday, and salary.",
    steps: [
      "Main master holds category, collection, size, stock type, currency, raw material, metal, and stone lists. Pick a list (left rail on a computer, the Master box on a phone), fill the form, and press Add. Click any row to edit it.",
      "Style master and Product order suggest category, metal, and colour from Main master. Product order works out pure weight from the metal quality purity %.",
      "Base metal calc says which weight metal is counted on: gross or net, plus stone weights added back. Carat weights convert to grams.",
      "Create the bag type and process before production starts.",
      "Routing lists the departments in order.",
      "Employee is the person assigned on a bag or job.",
      "Departments themselves are created on the Departments desk.",
      "Report setup chooses the bag material columns, the default report tunch, and whether lot prints use effective tunch.",
      "Job opening records opening job stock by job number. Job number wise totals the same openings.",
      "Labour holds the weight-range rate. Alloy holds the mix. Sites hold site and branch. Holiday and salary are on their tab.",
      "Voucher series and rights are on Login.",
    ],
    links: [
      { href: "/app/mfg-masters?tab=mainmaster", label: "Main master" },
      { href: "/app/mfg-masters?tab=basemetal", label: "Base metal calc" },
      { href: "/app/departments", label: "Departments" },
      { href: "/app/mfg-masters?tab=labour", label: "Labour, alloy, sites" },
      { href: "/app/login", label: "Series and rights" },
      { href: "/app/mfg-masters?tab=reportsetup", label: "Report setup" },
      { href: "/app/mfg-masters?tab=jobopening", label: "Job opening" },
    ],
  },
  departments: {
    title: "Departments are the places a bag can move to.",
    steps: [
      "An owner or manager adds the department name and sequence.",
      "Bags move only to a department that exists here.",
      "The first department is used when bags are generated from a product order.",
    ],
    links: [{ href: "/app/bags?tab=move", label: "Bag transfer" }],
  },
  login: {
    title: "Create an organisation or sign in. Super admin approval comes before a new shop can log in.",
    steps: [
      "The start screen has two choices: create an organisation, or sign in.",
      "A new organisation waits until super admin approves it. Then the owner signs in and finishes setup.",
      "The owner creates each member with an email and a password.",
      "Sign in with that email and password. The dashboard and desks follow that member role.",
      "Owner can open every desk. Other roles follow the rights saved for that user.",
      "Series, rights, and the 19 feature switches are on this desk.",
      "Owner tools on this desk close and change the year, transfer registers, streamline numbers, close a zero account, finish ready hisab, save and verify a report, keep mail requirements, and compare data.",
      "The Shop view saves company name, freeze date, day close, backup, reminders, to-dos, messages, audit, and tally export.",
      "After login, start from Dashboard.",
    ],
    links: [{ href: "/app", label: "Dashboard" }],
  },
  complete: {
    title: "This address now opens the desk that owns each job.",
    steps: [
      "A tab link sends you to Production masters, Production jobs, Customer trade, GST, Accounts, Stock and tags, Reports, or Login.",
      "Without a tab, this page lists those desks.",
    ],
    links: [
      { href: "/app/mfg-masters?tab=labour", label: "Production masters" },
      { href: "/app/stock", label: "Stock and tags" },
      { href: "/app/books", label: "GST, girvi, books" },
    ],
  },
  missing: {
    title: "This address now opens the desk that owns each job.",
    steps: [
      "A tab link sends you to GST, Accounts, Stock and tags, or Login.",
      "Without a tab, this page lists those desks.",
    ],
    links: [
      { href: "/app/books", label: "GST, girvi, books" },
      { href: "/app/accounts", label: "Accounts" },
      { href: "/app/stock", label: "Stock and tags" },
    ],
  },
};

export function DeskGuide({ desk }: { desk: keyof typeof GUIDES | string }) {
  const guide = GUIDES[desk];
  if (!guide) return null;
  return (
    <details className="group mb-5 rounded-2xl border border-[var(--line)] bg-[var(--paper)] open:pb-4">
      <summary className="flex cursor-pointer select-none items-center gap-2.5 rounded-2xl px-4 py-3 text-sm font-medium text-[var(--ink)] hover:bg-[#fafbfc]">
        <Lightbulb size={17} weight="duotone" className="text-[var(--gold-deep)]" aria-hidden />
        How to use this desk
        <CaretDown size={14} className="ml-auto text-[var(--muted)] transition-transform duration-200 group-open:rotate-180" aria-hidden />
      </summary>
      <div className="px-4">
        <p className="max-w-3xl text-sm font-medium text-[var(--ink)]">{guide.title}</p>
        <ol className="mt-3 grid max-w-4xl gap-2 text-[13.5px] leading-relaxed text-[var(--ink-soft)]">
          {guide.steps.map((step, index) => (
            <li key={step} className="flex gap-3">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--mist)] text-[11px] font-semibold tabular-nums text-[var(--ink-soft)]">
                {index + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
        {guide.links?.length ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {guide.links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--line)] px-2.5 py-1 text-[13px] font-medium text-[var(--accent-deep)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]"
              >
                {link.label}
                <ArrowRight size={12} aria-hidden />
              </Link>
            ))}
          </div>
        ) : null}
      </div>
    </details>
  );
}

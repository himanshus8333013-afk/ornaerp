export type NavItem = {
  href: string;
  label: string;
  hint: string;
  keywords: string;
};

export type NavSection = {
  title: string;
  items: NavItem[];
};

export const NAV_SECTIONS: NavSection[] = [
  {
    title: "Home",
    items: [
      { href: "/app", label: "Dashboard", hint: "Floor position and the one place for each job", keywords: "home analytics charts kpi" },
    ],
  },
  {
    title: "Orders",
    items: [
      { href: "/app/po-orders", label: "Product order", hint: "Save the order, add lines, generate bags, order remarks", keywords: "po order quote document bags remarks" },
      { href: "/app/mfg-quotations", label: "Quotation", hint: "Quote first, then convert it to a product order", keywords: "quote qo estimate terms" },
      { href: "/app/trade", label: "Customer trade", hint: "Members, customer orders, wholesale, retail, repair", keywords: "customer order member wholesale retail repair" },
      { href: "/app/styles", label: "Style master", hint: "Style used on a product order", keywords: "style sizes image" },
    ],
  },
  {
    title: "Floor",
    items: [
      { href: "/app/bags", label: "Bags", hint: "Create bag, issue metal, move department, book loss", keywords: "bag generate transfer metal issue loss" },
      { href: "/app/wip", label: "Bag status", hint: "Where each bag is now", keywords: "wip what where overdue" },
      { href: "/app/pipeline", label: "Pipeline board", hint: "Stage picture only. Weight and loss stay on Bags", keywords: "kanban stage cad" },
      { href: "/app/production", label: "Production jobs", hint: "Job card, karigar issue, receive, wax, melt, lot list", keywords: "job card karigar wax kachi melt lot job bag" },
      { href: "/app/wax-tree", label: "Casting", hint: "Wax tree, issue, receive, casting reports", keywords: "casting wax scrap alloy" },
      { href: "/app/ghat-floor", label: "Ghat floor", hint: "Split cast weight into ghat bags", keywords: "ghat central split" },
    ],
  },
  {
    title: "Stock",
    items: [
      { href: "/app/stock", label: "Stock and tags", hint: "Items, tags, designs, sauda, bullion, MCX", keywords: "item tag design sauda bullion mcx badla naam opening approval journal diamond rfid hallmark bhav" },
      { href: "/app/material", label: "Material lots", hint: "Lots, requisition, dust, reconciliation", keywords: "lot dust requisition recon" },
      { href: "/app/jewelry", label: "Finished jewelry", hint: "Piece inward, sale, memo, merge, split", keywords: "jewelry sale memo" },
    ],
  },
  {
    title: "Accounts",
    items: [
      { href: "/app/accounts", label: "Accounts", hint: "Outstanding, ledger, cash, metal, wage, bank", keywords: "party receivable payable metal hisab wage bank statement online payment group currency reconcile age" },
      { href: "/app/books", label: "GST, girvi, books", hint: "Tax, pledge, opening girvi, kitty, day book", keywords: "gst girvi kitty day book opening hindi cash sale estimate return gstr tds old gold" },
    ],
  },
  {
    title: "Reports",
    items: [
      { href: "/app/mfg-reports", label: "Reports", hint: "WIP, books, sale, stock, girvi print", keywords: "excel movement loss costing ledger outstanding sale purchase" },
    ],
  },
  {
    title: "Setup",
    items: [
      { href: "/app/mfg-masters", label: "Production masters", hint: "Bag type, process, routing, employee, job opening", keywords: "routing process bag type manufacturer job opening report setup labour alloy site holiday salary" },
      { href: "/app/departments", label: "Departments", hint: "Floor departments bags move through", keywords: "department central filing" },
      { href: "/app/login", label: "Login", hint: "Choose the signed-in user, rights, and owner tools", keywords: "user session password year streamline backup compare freeze reminder shop" },
    ],
  },
];

export const NAV_ITEMS = NAV_SECTIONS.flatMap((section) => section.items);

# OrnaERP — Jewelry Manufacturing (Bag / WIP)

Manufacturing-floor ERP inspired by dense Indian jewellery systems (SJE PLUS–style bags, WIP, PO items, material & production masters).  
Original UI/code — not affiliated with any commercial ERP vendor.

## Focus (what’s in the app shell)

| Area | Capabilities |
|---|---|
| **PO Order** | Search, Order Detail / Items / Document / Exploration; diamond + client-diamond + metal weight grids; generate bags |
| **Bag desk** | Create/edit bags, watch list, department transfer, movement history |
| **Bag Status WIP** | Filters, dept groups, repair / unacked / overdue colours, image preview, grid + pivot |
| **Mfg reports** | Full WIP / Movement / Material report tree (What-is-Where, floor stock, dust, in-out weight, …) |
| **Material** | Stock as-on, ledger, dust recovery, dept in-out weights |
| **Jewelry** | Style / bag lookup with piece card |
| **Production masters** | Bag type, process, routing, rejection, employee, watch list, dept what-is-where |

Retail extras (POS, Girvi, kitty, CRM, etc.) are **not** in the nav — this build is manufacturing-only.

## Setup

```bash
cd ornaerp
npm install
npm run dev
```

- Landing: http://localhost:3000  
- ERP: http://localhost:3000/app  

Reset demo data from the dashboard, or:

```bash
curl -X DELETE http://localhost:3000/api/store
```

Smoke test (server must be running):

```bash
npm run smoke
```

## Stack

Next.js 15 · TypeScript · Tailwind CSS 4 · JSON store locally · PostgreSQL when `DATABASE_URL` is set · Route Handlers

## Production, 200+ clients

Run one always-on Node server (`npm run build` then `npm run start`) behind HTTPS. Point `DATABASE_POOL_URL` at a PostgreSQL transaction pooler. Each browser signs in on its own cookie. Copy `.env.example` and set `SESSION_SECRET`. Health: `/api/health`.

## Docs

- `../ORNAERP_PLAN.md` — original plan  
- `../ORNAERP_DEEP_ANALYSIS.md` — REA gap list vs Jwelly versions  

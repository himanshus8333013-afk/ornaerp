import { NextResponse } from "next/server";
import { currentUser } from "@/lib/audit";
import { readProductionIndex, readStore, storeBackend } from "@/lib/store";
import { usingReplica } from "@/lib/db";
import { readSessionUserId, requireLogin, withSession } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const userId = readSessionUserId(req.headers.get("cookie"));
  return withSession(userId, async () => {
    if (requireLogin()) {
      const store = await readStore();
      if (!currentUser(store)) {
        return NextResponse.json({ error: "Sign in first" }, { status: 401 });
      }
    }
    const url = new URL(req.url);
    const limit = Number(url.searchParams.get("limit") || 200);
    const offset = Number(url.searchParams.get("offset") || 0);
    const index = await readProductionIndex({
      bagNo: (url.searchParams.get("bagNo") || "").trim(),
      department: (url.searchParams.get("department") || "").trim(),
      status: (url.searchParams.get("status") || "").trim(),
      party: (url.searchParams.get("party") || "").trim(),
      from: (url.searchParams.get("from") || "").trim(),
      to: (url.searchParams.get("to") || "").trim(),
      limit: Number.isFinite(limit) ? limit : 200,
      offset: Number.isFinite(offset) ? offset : 0,
    });

    return NextResponse.json({
      backend: storeBackend(),
      replica: usingReplica(),
      bags: index.total,
      jobCards: index.jobCards,
      movements: index.movements,
      losses: index.losses,
      rows: index.bags,
    });
  });
}

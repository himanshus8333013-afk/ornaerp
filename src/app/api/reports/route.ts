import { NextResponse } from "next/server";
import { currentUser } from "@/lib/audit";
import { withStoreScope } from "@/lib/org-scope";
import { approvedOrg, ensurePlatform } from "@/lib/platform";
import { readProductionIndex, readStore, storeBackend } from "@/lib/store";
import { usingReplica } from "@/lib/db";
import { setupNeeded } from "@/lib/org";
import { isSuperSession, readSession, sessionStoreId, withSession } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const session = readSession(req.headers.get("cookie"));
  return withSession(session, async () => {
    await ensurePlatform();
    if (isSuperSession() || !sessionStoreId()) {
      return NextResponse.json({ error: "Sign in first" }, { status: 401 });
    }
    const storeId = sessionStoreId() || "main";
    const org = await approvedOrg(storeId);
    if (!org) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
    return withStoreScope(storeId, async () => {
      const store = await readStore();
      if (!currentUser(store)) {
        return NextResponse.json({ error: "Sign in first" }, { status: 401 });
      }
      if (setupNeeded(store)) {
        return NextResponse.json({ error: "Finish organisation setup first" }, { status: 403 });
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
  });
}

import { NextResponse } from "next/server";
import { currentUser } from "@/lib/audit";
import { desksFor } from "@/lib/desks";
import { setupNeeded, setupSummary } from "@/lib/org";
import { withStoreScope } from "@/lib/org-scope";
import { publicStore } from "@/lib/passwords";
import {
  approvedOrg,
  ensurePlatform,
  entryDirectory,
  listPlatformOrgs,
  superDirectory,
} from "@/lib/platform";
import { readReportStore, readStore, resetStore } from "@/lib/store";
import { isSuperSession, readSession, requireLogin, sessionStoreId, withSession } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function shopPayload(view: string | null) {
  const store = view === "report" ? await readReportStore() : await readStore();
  const user = currentUser(store);
  if (!user) return entryDirectory();
  return {
    ...publicStore(store),
    loginRequired: false,
    entryRequired: false,
    setupNeeded: setupNeeded(store),
    setup: setupSummary(store),
    superAdmin: false,
    deskRole: user.role,
    allowedDesks: desksFor(user.role),
  };
}

export async function GET(req: Request) {
  const session = readSession(req.headers.get("cookie"));
  return withSession(session, async () => {
    await ensurePlatform();
    if (isSuperSession()) {
      return NextResponse.json(superDirectory(await listPlatformOrgs()));
    }
    const storeId = sessionStoreId();
    if (!storeId) return NextResponse.json(entryDirectory());
    const org = await approvedOrg(storeId);
    if (!org) return NextResponse.json(entryDirectory());
    const view = new URL(req.url).searchParams.get("view");
    return NextResponse.json(await withStoreScope(storeId, () => shopPayload(view)));
  });
}

export async function DELETE(req: Request) {
  const session = readSession(req.headers.get("cookie"));
  return withSession(session, async () => {
    await ensurePlatform();
    if (isSuperSession() || !sessionStoreId()) {
      return NextResponse.json({ error: "Sign in first" }, { status: 401 });
    }
    const storeId = sessionStoreId() || "main";
    return withStoreScope(storeId, async () => {
      const current = await readStore();
      const user = currentUser(current);
      if (requireLogin() && !user) {
        return NextResponse.json({ error: "Sign in first" }, { status: 401 });
      }
      if (!user || (user.role !== "owner" && !user.permissions.includes("*"))) {
        return NextResponse.json({ error: "Only the owner can reset the store" }, { status: 403 });
      }
      const store = await resetStore();
      return NextResponse.json(publicStore(store));
    });
  });
}

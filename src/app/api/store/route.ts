import { NextResponse } from "next/server";
import { currentUser } from "@/lib/audit";
import { loginDirectory, publicStore } from "@/lib/passwords";
import { readReportStore, readStore, resetStore } from "@/lib/store";
import { readSessionUserId, requireLogin, withSession } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const userId = readSessionUserId(req.headers.get("cookie"));
  return withSession(userId, async () => {
    const view = new URL(req.url).searchParams.get("view");
    const store = view === "report" ? await readReportStore() : await readStore();
    if (requireLogin() && !currentUser(store)) {
      return NextResponse.json(loginDirectory(store));
    }
    return NextResponse.json(publicStore(store));
  });
}

export async function DELETE(req: Request) {
  const userId = readSessionUserId(req.headers.get("cookie"));
  return withSession(userId, async () => {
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
}

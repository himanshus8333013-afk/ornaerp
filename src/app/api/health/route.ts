import { NextResponse } from "next/server";
import { readHealthCounts, storeBackend } from "@/lib/store";
import { usingPooler, usingPostgres, usingReplica } from "@/lib/db";
import { requireLogin } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const counts = await readHealthCounts();
  return NextResponse.json({
    ok: true,
    backend: storeBackend(),
    pooler: usingPooler(),
    replica: usingReplica(),
    loginRequired: requireLogin(),
    postgres: usingPostgres(),
    bags: counts.bags,
    jobCards: counts.jobCards,
    version: counts.version,
  });
}

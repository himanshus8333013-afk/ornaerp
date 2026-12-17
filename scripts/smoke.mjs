const base = process.env.BASE_URL || "http://127.0.0.1:3000";

/** Manufacturing / SJE-style routes only */
const routes = [
  "/",
  "/app",
  "/app/pipeline",
  "/app/production",
  "/app/bags",
  "/app/wax-tree",
  "/app/ghat-floor",
  "/app/departments",
  "/app/analytics",
  "/app/po-orders",
  "/app/styles",
  "/app/mfg-quotations",
  "/app/bags",
  "/app/wip",
  "/app/jewelry",
  "/app/material",
  "/app/account",
  "/app/accounts",
  "/app/stock",
  "/app/trade",
  "/app/books",
  "/app/login",
  "/app/mfg-reports",
  "/app/mfg-masters",
  "/app/manufacturing",
  "/api/store",
  "/api/store?view=report",
  "/api/reports",
  "/api/health",
];

async function loginCookie() {
  const health = await fetch(base + "/api/health").then((res) => res.json());
  if (!health.loginRequired) return "";
  const directory = await fetch(base + "/api/store").then((res) => res.json());
  const email = directory.users?.[0]?.email;
  if (!email) throw new Error("No user available for smoke login");
  const res = await fetch(base + "/api/action", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "login_demo", payload: { email, password: "" } }),
  });
  if (!res.ok) throw new Error("Smoke login failed");
  return res.headers.get("set-cookie")?.split(";")[0] || "";
}

async function main() {
  let failed = 0;
  const cookie = await loginCookie();
  const headers = cookie ? { cookie } : {};
  for (const path of routes) {
    const res = await fetch(base + path, { headers });
    const ok = res.status >= 200 && res.status < 400;
    console.log(ok ? "OK " : "FAIL", res.status, path);
    if (!ok) failed++;
  }
  const billProbe = await fetch(base + "/api/store", { headers });
  const store = await billProbe.json();
  if (!store.bags?.length) {
    console.log("FAIL store has no bags");
    failed++;
  } else {
    console.log("OK  store bags", store.bags.length, "POs", store.purchaseOrders?.length || 0);
  }
  if (failed) {
    console.error(`Smoke failed: ${failed}`);
    process.exit(1);
  }
  console.log("Smoke passed");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

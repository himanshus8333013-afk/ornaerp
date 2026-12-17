import { NAV_ITEMS } from "./nav";
import type { Role } from "./types";

export type DeskRole = Role | "superadmin";

const ALL = NAV_ITEMS.map((item) => item.href);

const BY_ROLE: Record<DeskRole, string[]> = {
  owner: ALL,
  manager: ALL,
  cashier: ["/app", "/app/trade", "/app/stock", "/app/jewelry", "/app/books", "/app/login"],
  karigar: ["/app", "/app/bags", "/app/wip", "/app/pipeline", "/app/production", "/app/wax-tree", "/app/ghat-floor", "/app/login"],
  viewer: ["/app", "/app/mfg-reports", "/app/login"],
  superadmin: ["/app", "/app/login"],
};

export function desksFor(role: string | undefined | null) {
  if (role && role in BY_ROLE) return BY_ROLE[role as DeskRole];
  return BY_ROLE.viewer;
}

export function deskAllowed(pathname: string, role: string | undefined | null) {
  const allowed = desksFor(role);
  return allowed.some((href) => {
    if (href === "/app") return pathname === "/app";
    return pathname === href || pathname.startsWith(`${href}/`);
  });
}

import { uid } from "./money";
import { requireLogin, sessionUserId } from "./session";
import type { Alert, AuditEntry, StoreData } from "./types";

export function currentUser(data: StoreData) {
  const sessionId = sessionUserId();
  if (sessionId) {
    return data.users.find((u) => u.id === sessionId && u.active) || null;
  }
  if (requireLogin()) return null;
  return data.users.find((u) => u.id === data.settings.currentUserId) || data.users[0];
}

export function pushAudit(
  data: StoreData,
  action: string,
  entity: string,
  entityId: string,
  detail: string,
): AuditEntry {
  const user = currentUser(data);
  const entry: AuditEntry = {
    id: uid("au"),
    at: new Date().toISOString(),
    userId: user?.id || "system",
    userName: user?.name || "System",
    action,
    entity,
    entityId,
    detail,
  };
  data.auditLog.unshift(entry);
  if (data.auditLog.length > 2000) data.auditLog.length = 2000;
  return entry;
}

export function pushAlert(
  data: StoreData,
  type: Alert["type"],
  title: string,
  body: string,
): void {
  data.alerts.unshift({
    id: uid("al"),
    type,
    title,
    body,
    createdAt: new Date().toISOString(),
    read: false,
  });
  if (data.alerts.length > 500) data.alerts.length = 500;
}

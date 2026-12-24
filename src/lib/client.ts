"use client";

import { useCallback, useEffect, useState } from "react";
import type { StoreData } from "./types";

export async function apiGetStore(report = false): Promise<StoreData> {
  const res = await fetch(report ? "/api/store?view=report" : "/api/store", { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load store");
  return res.json();
}

export async function apiAction<T = StoreData>(
  action: string,
  payload: Record<string, unknown> = {},
): Promise<T> {
  const res = await fetch("/api/action", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, payload }),
  });
  const data = await res.json();
  if (!res.ok) throw new ActionError(data.error || "Action failed", typeof data.code === "string" ? data.code : undefined);
  return data as T;
}

export class ActionError extends Error {
  constructor(message: string, readonly code?: string) {
    super(message);
  }
}

export function useStore(report = false) {
  const [store, setStore] = useState<StoreData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const next = await apiGetStore(report);
      setStore(next);
      window.dispatchEvent(new Event("ornaerp:store"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Load failed");
    } finally {
      setLoading(false);
    }
  }, [report]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const run = useCallback(
    async (action: string, payload: Record<string, unknown> = {}) => {
      const next = await apiAction<StoreData>(action, payload);
      setStore(next);
      window.dispatchEvent(new Event("ornaerp:store"));
      return next;
    },
    [],
  );

  return { store, error, loading, reload, run };
}

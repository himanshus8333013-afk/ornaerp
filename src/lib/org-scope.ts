import { AsyncLocalStorage } from "async_hooks";

const scope = new AsyncLocalStorage<{ storeId: string }>();

export function activeStoreId() {
  return scope.getStore()?.storeId || "main";
}

export function withStoreScope<T>(storeId: string, fn: () => Promise<T>) {
  return scope.run({ storeId }, fn);
}

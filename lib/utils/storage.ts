import { STORE_CONFIG } from "@/lib/config";

export interface StorageUsage {
  usedBytes: number;
  budgetBytes: number;
  ratio: number;
  nearFull: boolean;
}

/** Approximate LocalStorage usage (UTF-16: 2 bytes per char). */
export function getStorageUsage(): StorageUsage {
  let chars = 0;
  if (typeof window !== "undefined") {
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (!key) continue;
      chars += key.length + (window.localStorage.getItem(key)?.length ?? 0);
    }
  }
  const usedBytes = chars * 2;
  const budgetBytes = STORE_CONFIG.storageBudgetBytes;
  const ratio = usedBytes / budgetBytes;
  return { usedBytes, budgetBytes, ratio, nearFull: ratio >= STORE_CONFIG.storageWarnRatio };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

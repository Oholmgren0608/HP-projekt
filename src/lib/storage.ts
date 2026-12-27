import { storageGet, storageSet } from "@/lib/sync/storage-sync";

export { emitEvent } from "@/lib/platform";

/**
 * Läser en JSON-serialiserad nyckel från storage och tolkar den.
 * Returnerar `fallback` om vi kör på servern, nyckeln saknas eller
 * tolkningen misslyckas.
 */
export function loadJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = storageGet(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveJson(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  storageSet(key, JSON.stringify(value));
}

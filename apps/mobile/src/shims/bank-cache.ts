/** Appens variant av src/lib/content/bank-cache.ts: en egen SQLite-fil i stället för IndexedDB. */
import { SQLiteStorage } from "expo-sqlite/kv-store";

const store = new SQLiteStorage("hp-topp-bank");

export async function readCacheValue<T>(key: string): Promise<T | null> {
  try {
    const raw = await store.getItemAsync(key);
    return raw === null ? null : (JSON.parse(raw) as T);
  } catch {
    return null;
  }
}

export async function writeCacheValue(key: string, value: unknown): Promise<boolean> {
  try {
    await store.setItemAsync(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

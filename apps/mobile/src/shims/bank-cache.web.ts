/** Förhandsvisningen i webbläsaren har ingen SQLite: den börjar alltid med den inbyggda banken. */
export async function readCacheValue<T>(_key: string): Promise<T | null> {
  return null;
}

export async function writeCacheValue(_key: string, _value: unknown): Promise<boolean> {
  return false;
}

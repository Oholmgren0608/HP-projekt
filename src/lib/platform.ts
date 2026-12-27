/**
 * Det som skiljer webbläsaren från iOS-appen (docs/ios-app/plan.md). Den delade
 * koden använder bara de här funktionerna; appen byter ut modulen mot
 * `apps/mobile/src/shims/platform.ts`.
 */

type Unsubscribe = () => void;

const nothing: Unsubscribe = () => {};

/** Laddar om hela appen så att allt i minnet läses på nytt från lagringen. */
export function reloadApp(): void {
  window.location.reload();
}

/** Webbplatsens adress, för länkar i mejl. */
export function siteOrigin(): string {
  return window.location.origin;
}

/** Adressen till en API-väg. */
export function apiUrl(path: string): string {
  return path;
}

/** Fetch som kan läsa ett svar medan det strömmas. */
export const streamingFetch: typeof fetch = (input, init) => fetch(input, init);

/** Anropas när nätet kommer tillbaka. */
export function onOnline(fn: () => void): Unsubscribe {
  if (typeof window === "undefined") return nothing;
  window.addEventListener("online", fn);
  return () => window.removeEventListener("online", fn);
}

/** Anropas när appen visas igen. */
export function onVisible(fn: () => void): Unsubscribe {
  if (typeof document === "undefined") return nothing;
  const handler = () => {
    if (document.visibilityState === "visible") fn();
  };
  document.addEventListener("visibilitychange", handler);
  return () => document.removeEventListener("visibilitychange", handler);
}

/** Anropas när en annan flik har skrivit till lagringen. `key` är null om allt rensades. */
export function onOtherTabWrite(fn: (key: string | null) => void): Unsubscribe {
  if (typeof window === "undefined") return nothing;
  const handler = (event: StorageEvent) => fn(event.key);
  window.addEventListener("storage", handler);
  return () => window.removeEventListener("storage", handler);
}

/** Skickar en händelse till resten av appen (no-op på servern). */
export function emitEvent(name: string): void {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(name));
}

export function onEvent(name: string, fn: () => void): Unsubscribe {
  if (typeof window === "undefined") return nothing;
  window.addEventListener(name, fn);
  return () => window.removeEventListener(name, fn);
}

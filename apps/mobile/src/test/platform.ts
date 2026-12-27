/** Plattformslagret i testerna: händelser fungerar, resten gör ingenting. */
const listeners = new Map<string, Set<() => void>>();
const never = () => () => {};

export function onEvent(name: string, fn: () => void): () => void {
  const set = listeners.get(name) ?? new Set();
  listeners.set(name, set);
  set.add(fn);
  return () => {
    set.delete(fn);
  };
}
export function emitEvent(name: string): void {
  for (const fn of [...(listeners.get(name) ?? [])]) fn();
}
export const reloadApp = () => emitEvent("app-reload");
export const onReload = (fn: () => void) => onEvent("app-reload", fn);
export const siteOrigin = () => "https://example.test";
export const apiUrl = (path: string) => `https://example.test${path}`;
export const streamingFetch = fetch;
export const onOnline = never;
export const onVisible = never;
export const onOtherTabWrite = never;

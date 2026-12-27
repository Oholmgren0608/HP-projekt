/** iOS-appens variant av src/lib/platform.ts. */
import { fetch as expoFetch } from "expo/fetch";
import * as Network from "expo-network";
import { AppState } from "react-native";

type Unsubscribe = () => void;

const listeners = new Map<string, Set<() => void>>();

export function onEvent(name: string, fn: () => void): Unsubscribe {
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

const RELOAD = "app-reload";

/** Bygger om alla skärmar från lagringen (`AppRoot` lyssnar). */
export function reloadApp(): void {
  emitEvent(RELOAD);
}

export function onReload(fn: () => void): Unsubscribe {
  return onEvent(RELOAD, fn);
}

/** Webbplatsen: API:et och länkarna i mejl. */
const SITE = (process.env.EXPO_PUBLIC_SITE_URL ?? "https://hp-lift.mangeolennart.workers.dev").replace(/\/$/, "");

export function siteOrigin(): string {
  return SITE;
}

export function apiUrl(path: string): string {
  return SITE + path;
}

export const streamingFetch = expoFetch as unknown as typeof fetch;

export function onOnline(fn: () => void): Unsubscribe {
  let connected: boolean | undefined;
  const subscription = Network.addNetworkStateListener((state) => {
    const now = state.isConnected === true && state.isInternetReachable !== false;
    if (now && connected === false) fn();
    connected = now;
  });
  return () => subscription.remove();
}

export function onVisible(fn: () => void): Unsubscribe {
  const subscription = AppState.addEventListener("change", (state) => {
    if (state === "active") fn();
  });
  return () => subscription.remove();
}

/** Appen har inga flikar. */
export function onOtherTabWrite(_fn: (key: string | null) => void): Unsubscribe {
  return () => {};
}

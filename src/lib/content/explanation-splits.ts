"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { SplitExplanation } from "@/lib/explanation";

type Splits = Record<string, SplitExplanation>;

/** Indelade förklaringar (scripts/forklaringar/README.md), en fil per delprov som hämtas när den behövs. */
const FILES: Record<string, () => Promise<{ default: Splits }>> = {
  ord: () => import("../../../content/forklaringar/ord.json"),
  mek: () => import("../../../content/forklaringar/mek.json"),
  las: () => import("../../../content/forklaringar/las.json"),
  elf: () => import("../../../content/forklaringar/elf.json"),
  xyz: () => import("../../../content/forklaringar/xyz.json"),
  kva: () => import("../../../content/forklaringar/kva.json"),
  nog: () => import("../../../content/forklaringar/nog.json"),
  dtk: () => import("../../../content/forklaringar/dtk.json"),
};

const loaded = new Map<string, Splits>();
const pending = new Set<string>();
const listeners = new Set<() => void>();

function load(kind: string) {
  const file = FILES[kind];
  if (!file || loaded.has(kind) || pending.has(kind)) return;
  pending.add(kind);
  file()
    .then((module) => {
      loaded.set(kind, module.default);
      for (const listener of listeners) listener();
    })
    // Utan nät visas hela texten, och nästa fråga försöker igen.
    .catch(() => undefined)
    .finally(() => pending.delete(kind));
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** Frågans indelning. Anropas redan när frågan visas, så att den finns när svaret kommer. */
export function useExplanationSplit(kind: string, id: string): SplitExplanation | undefined {
  useEffect(() => load(kind), [kind]);
  return useSyncExternalStore(subscribe, () => loaded.get(kind)?.[id], () => undefined);
}

import { emitEvent, loadJson, saveJson } from "@/lib/storage";
import { countedKnowledge } from "@/lib/restart";
import { loadRestart } from "@/lib/restart-store";
import type { SparaKunskapInput } from "./types";

/**
 * Kunskapskartan: det läraren har sett om elevens förståelse, ett påstående per
 * rad ("I NOG räcker det att avgöra om svaret är entydigt, inte att räkna ut
 * det."). Läraren skriver hit med verktyget spara_kunskap och läser en
 * sammanfattning i början av varje lektion. Synkas med kontot.
 */

export const KNOWLEDGE_KEY = "hp-lift-larare-karta-v1";
export const KNOWLEDGE_EVENT = "hp-lift-larare-karta-changed";
/** Kartan hålls liten; de äldsta raderna faller bort först. */
export const MAX_KNOWLEDGE_ITEMS = 200;

export type KnowledgeItem = SparaKunskapInput & {
  id: string;
  updatedAt: string;
};

export type KnowledgeMap = Record<string, KnowledgeItem>;

/** Stabilt id för ett påstående: samma mening (oavsett versaler och mellanslag) ger samma rad. */
export function knowledgeId(delprov: string, pastaende: string): string {
  const norm = `${delprov}|${pastaende.toLowerCase().replace(/\s+/g, " ").trim()}`;
  let h = 5381;
  for (let i = 0; i < norm.length; i++) h = ((h << 5) + h + norm.charCodeAt(i)) | 0;
  return `k${(h >>> 0).toString(36)}`;
}

function isItem(v: unknown): v is KnowledgeItem {
  if (!v || typeof v !== "object") return false;
  const o = v as Record<string, unknown>;
  return (
    typeof o.id === "string" &&
    typeof o.delprov === "string" &&
    typeof o.pastaende === "string" &&
    (o.status === "sitter" || o.status === "osaker" || o.status === "missuppfattning") &&
    typeof o.belagg === "string" &&
    typeof o.updatedAt === "string"
  );
}

export function parseKnowledge(value: unknown): KnowledgeMap {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out: KnowledgeMap = {};
  for (const [id, item] of Object.entries(value)) if (isItem(item) && item.id === id) out[id] = item;
  return out;
}

function prune(map: KnowledgeMap): KnowledgeMap {
  const items = Object.values(map);
  if (items.length <= MAX_KNOWLEDGE_ITEMS) return map;
  items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return Object.fromEntries(items.slice(0, MAX_KNOWLEDGE_ITEMS).map((i) => [i.id, i]));
}

/** Lägger till eller uppdaterar en rad. Ren funktion; se `recordKnowledge` för lagring. */
export function applyKnowledge(map: KnowledgeMap, input: SparaKunskapInput, now: string): KnowledgeMap {
  const pastaende = input.pastaende.trim().slice(0, 300);
  if (!pastaende) return map;
  const id = knowledgeId(input.delprov, pastaende);
  return prune({
    ...map,
    [id]: { ...input, pastaende, belagg: input.belagg.trim().slice(0, 300), id, updatedAt: now },
  });
}

/** Synk: för varje rad vinner den senast uppdaterade versionen. */
export function mergeKnowledge(local: KnowledgeMap, remote: KnowledgeMap): KnowledgeMap {
  const out: KnowledgeMap = { ...remote };
  for (const [id, item] of Object.entries(local)) {
    const other = out[id];
    if (!other || item.updatedAt >= other.updatedAt) out[id] = item;
  }
  return prune(out);
}

export function loadKnowledge(): KnowledgeMap {
  return parseKnowledge(loadJson<unknown>(KNOWLEDGE_KEY, {}));
}

/** Kartan utan det som sågs innan eleven började om mätningen. */
export function loadCountedKnowledge(): KnowledgeMap {
  return countedKnowledge(loadKnowledge(), loadRestart());
}

export function recordKnowledge(input: SparaKunskapInput): void {
  saveJson(KNOWLEDGE_KEY, applyKnowledge(loadKnowledge(), input, new Date().toISOString()));
  emitEvent(KNOWLEDGE_EVENT);
}

const STATUS_LABEL = { sitter: "sitter", osaker: "osäker", missuppfattning: "missuppfattning" } as const;

/** Text till lärarens underlag: de senaste raderna, grupperade per delprov. */
export function summarizeKnowledge(map: KnowledgeMap, limit = 40): string {
  const items = Object.values(map)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, limit);
  if (items.length === 0) return "Kunskapskartan är tom (första lektionen).";
  const byDelprov = new Map<string, KnowledgeItem[]>();
  for (const item of items) byDelprov.set(item.delprov, [...(byDelprov.get(item.delprov) ?? []), item]);
  const lines: string[] = [];
  for (const [delprov, rows] of byDelprov) {
    lines.push(`${delprov === "ALLMANT" ? "Allmänt" : delprov}:`);
    for (const r of rows) lines.push(`- [${STATUS_LABEL[r.status]}] ${r.pastaende} (${r.belagg})`);
  }
  return lines.join("\n");
}

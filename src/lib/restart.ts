import { addDays, isDateKey, todayKey } from "@/lib/exam-date";
import type { KnowledgeItem, KnowledgeMap } from "@/lib/larare/knowledge";
import type { HistoryEvent, QuizHistoryEvent } from "@/lib/progress-history";
import { SUBTESTS } from "@/lib/subtests";

/**
 * "Börja om mätningen": resultat från före omstarten räknas inte längre, men
 * ingenting raderas, så omstarten går att ångra. Historik och kunskapskarta har
 * datum och jämförs med det. Bemästrade frågor och felkort saknar datum, så för
 * dem sparas vilka id:n som är nollställda. Bara rena funktioner; lagringen
 * ligger i restart-store.ts.
 */
export const RESTART_KEY = "hp-lift-omstart-v1";
/** Så många dagar utan övning innan startsidan frågar om eleven vill börja om. */
export const BREAK_DAYS = 30;

export type Block = "kvant" | "verbal";
export type RestartScope = Block | "allt";

type Counted = {
  /** ISO-tid som blocket räknas från, eller null när allt räknas. */
  kvant: string | null;
  verbal: string | null;
  /** Bemästrade frågor som börjar om från noll. */
  fragor: string[];
  /** Felkort som inte visas. */
  kort: string[];
};

export type Restart = Counted & {
  /** ISO-tid för senaste omstarten eller ångringen, "" innan någon har gjorts. */
  id: string;
  /** Läget före senaste omstarten, för att kunna ångra. */
  forra: Counted | null;
  /** Dagen för den senaste övningen när eleven avböjde frågan efter ett uppehåll. */
  avbojd: string | null;
};

const NOTHING: Counted = { kvant: null, verbal: null, fragor: [], kort: [] };
export const NO_RESTART: Restart = { ...NOTHING, id: "", forra: null, avbojd: null };

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const time = (v: unknown): string | null => (typeof v === "string" && !Number.isNaN(Date.parse(v)) ? v : null);
const ids = (v: unknown): string[] => (Array.isArray(v) ? v.filter((id): id is string => typeof id === "string") : []);

function parseCounted(v: Record<string, unknown>): Counted {
  return { kvant: time(v.kvant), verbal: time(v.verbal), fragor: ids(v.fragor), kort: ids(v.kort) };
}

export function parseRestart(value: unknown): Restart {
  if (!isObj(value)) return NO_RESTART;
  return {
    ...parseCounted(value),
    id: time(value.id) ?? "",
    forra: isObj(value.forra) ? parseCounted(value.forra) : null,
    avbojd: isDateKey(value.avbojd) ? value.avbojd : null,
  };
}

const union = (a: string[], b: string[]) => [...new Set([...a, ...b])];
const intersect = (a: string[], b: string[]) => {
  const other = new Set(b);
  return a.filter((id) => other.has(id));
};

export function applyRestart(current: Restart, scope: RestartScope, hide: { fragor: string[]; kort: string[] }, now: string): Restart {
  const { kvant, verbal, fragor, kort } = current;
  return {
    id: now,
    kvant: scope === "verbal" ? kvant : now,
    verbal: scope === "kvant" ? verbal : now,
    fragor: union(fragor, hide.fragor),
    kort: union(kort, hide.kort),
    forra: { kvant, verbal, fragor, kort },
    avbojd: current.avbojd,
  };
}

/** Det som eleven har svarat på efter omstarten räknas även efter ångringen. */
export function undoRestart(current: Restart, now: string): Restart {
  if (!current.forra) return current;
  const { kvant, verbal, fragor, kort } = current.forra;
  return {
    id: now,
    kvant,
    verbal,
    fragor: intersect(fragor, current.fragor),
    kort: intersect(kort, current.kort),
    forra: null,
    avbojd: current.avbojd,
  };
}

/** Synk: den senaste omstarten vinner. Är det samma omstart är en fråga som svarats på någonstans med igen. */
export function mergeRestart(local: Restart, remote: Restart): Restart {
  const avbojd = [local.avbojd, remote.avbojd].filter((d) => d !== null).sort().pop() ?? null;
  if (local.id !== remote.id) return { ...(local.id > remote.id ? local : remote), avbojd };
  return { ...local, fragor: intersect(local.fragor, remote.fragor), kort: intersect(local.kort, remote.kort), avbojd };
}

export function blockOf(kindOrId: string): Block | null {
  return SUBTESTS.find((s) => s.kind === kindOrId || s.id === kindOrId)?.block ?? null;
}

function counts(at: string, kind: string, restart: Counted): boolean {
  const block = blockOf(kind);
  const from = block && restart[block];
  return !from || at >= from;
}

/** Ett pass utan de delprov som har börjat om, eller null om inget är kvar. */
function countedQuiz(e: QuizHistoryEvent, restart: Counted): QuizHistoryEvent | null {
  const kinds = e.kinds.filter((k) => counts(e.at, k, restart));
  if (kinds.length === e.kinds.length) return e;
  if (kinds.length === 0) return null;
  let { correct, total } = e;
  let perKind = e.perKind;
  if (perKind) {
    perKind = Object.fromEntries(Object.entries(perKind).filter(([k]) => kinds.includes(k)));
    const rows = Object.values(perKind);
    correct = rows.reduce((sum, r) => sum + r.correct, 0);
    total = rows.reduce((sum, r) => sum + r.total, 0);
  } else {
    // Äldre pass saknar perKind: samma proportionella delning som i cumulativeKindStats.
    correct = (correct * kinds.length) / e.kinds.length;
    total = (total * kinds.length) / e.kinds.length;
  }
  if (total <= 0) return null;
  const durationMs = e.durationMs && e.total > 0 ? (e.durationMs * total) / e.total : e.durationMs;
  return { ...e, kinds, correct, total, perKind, durationMs };
}

/** Historiken som prognosen och Sherpan räknar på. Inmatade HP-resultat är alltid med. */
export function countedHistory(events: readonly HistoryEvent[], restart: Counted): HistoryEvent[] {
  if (!restart.kvant && !restart.verbal) return [...events];
  return events.flatMap((e) => (e.type === "quiz" ? (countedQuiz(e, restart) ?? []) : e));
}

function countsKnowledge(item: KnowledgeItem, restart: Counted): boolean {
  if (item.delprov !== "ALLMANT") return counts(item.updatedAt, item.delprov, restart);
  // Allmänna iakttagelser gäller båda blocken och faller bort först när båda har börjat om.
  return !restart.kvant || !restart.verbal || item.updatedAt >= restart.kvant || item.updatedAt >= restart.verbal;
}

export function countedKnowledge(map: KnowledgeMap, restart: Counted): KnowledgeMap {
  return Object.fromEntries(Object.entries(map).filter(([, item]) => countsKnowledge(item, restart)));
}

/** Omstarten som en rad i Sherpans underlag. */
export function restartText({ kvant, verbal }: Counted): string | null {
  const from = [kvant ? `kvantitativa delprov ${kvant.slice(0, 10)}` : null, verbal ? `verbala delprov ${verbal.slice(0, 10)}` : null].filter(Boolean);
  if (from.length === 0) return null;
  return `Eleven har börjat om mätningen (${from.join(", ")}) och kan ha lärt sig mer utanför appen. Äldre resultat är inte med här. Utgå inte från att eleven är nybörjare; ta reda på nivån.`;
}

/** Posterna vars id inte är nollställt. */
export function withoutIds<T>(map: Record<string, T>, hidden: readonly string[]): Record<string, T> {
  if (hidden.length === 0) return map;
  const skip = new Set(hidden);
  return Object.fromEntries(Object.entries(map).filter(([id]) => !skip.has(id)));
}

/**
 * Antal dagar sedan senaste övningen när startsidan ska fråga om eleven vill
 * börja om, annars null. `events` är den historik som räknas.
 */
export function breakToAskAbout(
  events: readonly HistoryEvent[],
  lastActive: string | null,
  restart: Restart,
  today: string,
): { days: number; since: string } | null {
  const quizDays = events.flatMap((e) => (e.type === "quiz" && time(e.at) ? todayKey(new Date(e.at)) : []));
  if (quizDays.length === 0) return null;
  const since = [...quizDays, ...(isDateKey(lastActive) ? [lastActive] : [])].sort().pop()!;
  if (since > addDays(today, -BREAK_DAYS)) return null;
  if (restart.avbojd && restart.avbojd >= since) return null;
  return { days: Math.round((Date.parse(today) - Date.parse(since)) / 86_400_000), since };
}

import { addDays, isDateKey, todayKey } from "@/lib/exam-date";
import type { KnowledgeItem, KnowledgeMap } from "@/lib/larare/knowledge";
import type { HistoryEvent, QuizHistoryEvent } from "@/lib/progress-history";
import { SUBTESTS } from "@/lib/subtests";

/**
 * "Börja om mätningen": resultat från före omstarten räknas inte längre, men
 * ingenting raderas, så omstarten går att ångra. Kvant och verbalt har var sin
 * omstart, så att två enheter som börjar om var sitt block inte tar ut varandra.
 * Historik, kunskapskarta och felkort har tider och jämförs med omstartens.
 * Bemästrade frågor saknar tid, så för dem sparas vilka id:n som är nollställda.
 * Bara rena funktioner; lagringen ligger i restart-store.ts.
 */
export const RESTART_KEY = "hp-lift-omstart-v1";
/** Så många dagar utan övning innan startsidan frågar om eleven vill börja om. */
export const BREAK_DAYS = 30;

export type Block = "kvant" | "verbal";
export type RestartScope = Block | "allt";
const BLOCKS: readonly Block[] = ["kvant", "verbal"];

type Counted = {
  /** ISO-tid som resultaten räknas från, eller null när allt räknas. */
  fran: string | null;
  /** Felkort som senast missades före den här tiden visas inte. */
  kortFran: string | null;
  /** Bemästrade frågor som börjar om från noll. */
  fragor: string[];
};

export type BlockRestart = Counted & {
  /** ISO-tid för senaste omstarten eller ångringen, "" innan någon har gjorts. */
  id: string;
  /** Läget före omstarten, för att kunna ångra. */
  forra: Counted | null;
};

export type Restart = Record<Block, BlockRestart> & {
  /** Dagen för den senaste övningen när eleven avböjde frågan efter ett uppehåll. */
  avbojd: string | null;
};

const NOTHING: BlockRestart = { fran: null, kortFran: null, fragor: [], id: "", forra: null };
export const NO_RESTART: Restart = { kvant: NOTHING, verbal: NOTHING, avbojd: null };

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const time = (v: unknown): string | null => (typeof v === "string" && !Number.isNaN(Date.parse(v)) ? v : null);

function parseCounted(v: Record<string, unknown>): Counted {
  return {
    fran: time(v.fran),
    kortFran: time(v.kortFran),
    fragor: Array.isArray(v.fragor) ? v.fragor.filter((id): id is string => typeof id === "string") : [],
  };
}

function parseBlock(v: unknown): BlockRestart {
  if (!isObj(v)) return NOTHING;
  return { ...parseCounted(v), id: time(v.id) ?? "", forra: isObj(v.forra) ? parseCounted(v.forra) : null };
}

export function parseRestart(value: unknown): Restart {
  if (!isObj(value)) return NO_RESTART;
  return { kvant: parseBlock(value.kvant), verbal: parseBlock(value.verbal), avbojd: isDateKey(value.avbojd) ? value.avbojd : null };
}

const intersect = (a: string[], b: string[]) => {
  const other = new Set(b);
  return a.filter((id) => other.has(id));
};

/** `mastered`: id:n som nollställs i varje block. `hideCards`: göm också felkorten. */
export function applyRestart(
  current: Restart,
  scope: RestartScope,
  { mastered, hideCards }: { mastered: Record<Block, string[]>; hideCards: boolean },
  now: string,
): Restart {
  const next = { ...current };
  for (const block of BLOCKS) {
    if (scope !== "allt" && scope !== block) continue;
    const { fran, kortFran, fragor } = current[block];
    next[block] = {
      id: now,
      fran: now,
      kortFran: hideCards ? now : kortFran,
      fragor: [...new Set([...fragor, ...mastered[block]])],
      forra: { fran, kortFran, fragor },
    };
  }
  return next;
}

/** Blocken som den senaste omstarten gällde och som går att ångra. */
function undoable(restart: Restart): Block[] {
  const open = BLOCKS.filter((b) => restart[b].forra);
  const last = open.map((b) => restart[b].id).sort().pop();
  return open.filter((b) => restart[b].id === last);
}

export const canUndo = (restart: Restart): boolean => undoable(restart).length > 0;

/** Det som eleven har svarat på efter omstarten räknas även efter ångringen. */
export function undoRestart(current: Restart, now: string): Restart {
  const next = { ...current };
  for (const block of undoable(current)) {
    const { forra, fragor } = current[block];
    if (forra) next[block] = { ...forra, fragor: intersect(forra.fragor, fragor), id: now, forra: null };
  }
  return next;
}

/** Synk: i varje block vinner den senaste omstarten. Är det samma omstart är en fråga som besvarats på någon enhet med igen. */
export function mergeRestart(local: Restart, remote: Restart): Restart {
  const merge = (a: BlockRestart, b: BlockRestart): BlockRestart =>
    a.id === b.id ? { ...a, fragor: intersect(a.fragor, b.fragor) } : a.id > b.id ? a : b;
  return {
    kvant: merge(local.kvant, remote.kvant),
    verbal: merge(local.verbal, remote.verbal),
    avbojd: [local.avbojd, remote.avbojd].filter((d) => d !== null).sort().pop() ?? null,
  };
}

/** Bemästrade frågor som är nollställda i något block. */
export function restartedQuestions(restart: Restart): Set<string> {
  return new Set([...restart.kvant.fragor, ...restart.verbal.fragor]);
}

export function blockOf(kindOrId: string): Block | null {
  return SUBTESTS.find((s) => s.kind === kindOrId || s.id === kindOrId)?.block ?? null;
}

/** Visas felkortet? Kort från före omstarten kan sakna tid. */
export function countsCard(card: { kind: string; missad?: string }, restart: Restart): boolean {
  const block = blockOf(card.kind);
  const from = block && restart[block].kortFran;
  return !from || (card.missad ?? "") >= from;
}

function counts(at: string, kind: string, restart: Restart): boolean {
  const block = blockOf(kind);
  const from = block && restart[block].fran;
  return !from || at >= from;
}

/** Ett pass utan de delprov som har börjat om, eller null om inget är kvar. */
function countedQuiz(e: QuizHistoryEvent, restart: Restart): QuizHistoryEvent | null {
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
export function countedHistory(events: readonly HistoryEvent[], restart: Restart): HistoryEvent[] {
  if (!restart.kvant.fran && !restart.verbal.fran) return [...events];
  return events.flatMap((e) => (e.type === "quiz" ? (countedQuiz(e, restart) ?? []) : e));
}

function countsKnowledge(item: KnowledgeItem, restart: Restart): boolean {
  if (item.delprov !== "ALLMANT") return counts(item.updatedAt, item.delprov, restart);
  const { kvant, verbal } = restart;
  // Allmänna iakttagelser gäller båda blocken och faller bort först när båda har börjat om.
  return !kvant.fran || !verbal.fran || item.updatedAt >= kvant.fran || item.updatedAt >= verbal.fran;
}

export function countedKnowledge(map: KnowledgeMap, restart: Restart): KnowledgeMap {
  return Object.fromEntries(Object.entries(map).filter(([, item]) => countsKnowledge(item, restart)));
}

/** Omstarten som en rad i Sherpans underlag. */
export function restartText({ kvant, verbal }: Restart): string | null {
  const from = [
    kvant.fran ? `kvantitativa delprov ${kvant.fran.slice(0, 10)}` : null,
    verbal.fran ? `verbala delprov ${verbal.fran.slice(0, 10)}` : null,
  ].filter(Boolean);
  if (from.length === 0) return null;
  return `Eleven har börjat om mätningen (${from.join(", ")}) och kan ha lärt sig mer utanför appen. Äldre resultat är inte med här. Utgå inte från att eleven är nybörjare; ta reda på nivån.`;
}

/** Posterna vars id inte är nollställt. */
export function withoutIds<T>(map: Record<string, T>, hidden: ReadonlySet<string>): Record<string, T> {
  if (hidden.size === 0) return map;
  return Object.fromEntries(Object.entries(map).filter(([id]) => !hidden.has(id)));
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

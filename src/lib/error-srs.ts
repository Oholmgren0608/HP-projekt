import { isBankFromDatabase } from "@/lib/content/questions-provider";
import { todayKey } from "@/lib/exam-date";
import { findQuestionById, type ChoiceQuestion } from "@/lib/practice";
import { isCorrect } from "@/lib/quiz";
import { countsCard } from "@/lib/restart";
import { loadRestart } from "@/lib/restart-store";
import { storageSet } from "@/lib/sync/storage-sync";
import { emitEvent, loadJson } from "@/lib/storage";
import { isAllowedUhrQuestion, isUhrQuestionId } from "@/lib/uhr";

export const SRS_STORAGE_KEY = "hp-lift-srs-v1";
export const SRS_EVENT = "hp-lift-srs-changed";

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

/** Så många kort repeteras innan det blir paus. */
export const SRS_BATCH_SIZE = 15;

export type SrsGrade = "fel" | "gissade" | "kunde";

export type SrsCard = {
  id: string;
  front: string;
  back: string;
  explain: string;
  kind: string;
  due: string;
  interval: number;
  ease: number;
  reps: number;
  lapses: number;
  /** ISO-tid för den senaste missen. Saknas på kort från före 2026-12-27. */
  missad?: string;
  passage?: string;
  options?: string[];
};

function emitSrsChanged() {
  emitEvent(SRS_EVENT);
}

/** Local calendar day, whether stored as YYYY-MM-DD or a legacy ISO timestamp. */
function toLocalDateKey(isoOrKey: string): string {
  if (DATE_KEY.test(isoOrKey)) return isoOrKey;
  return todayKey(new Date(isoOrKey));
}

function addDays(dateKey: string, days: number): string {
  const key = toLocalDateKey(dateKey);
  const [y, m, d] = key.split("-").map(Number);
  return todayKey(new Date(y, m - 1, d + days));
}

function sameOptions(a: string[] | undefined, b: string[]): boolean {
  return !!a && a.length === b.length && a.every((option, i) => option === b[i]);
}

function hydrateCard(card: SrsCard): SrsCard {
  const q = findQuestionById(card.id);
  if (!q) return card;
  const next: SrsCard = { ...card };
  if (!card.passage && q.passage) next.passage = q.passage;
  // Alternativ, rätt svar och prompt kan ha ändrats i banken sedan kortet skapades
  // — kortet måste rätta mot aktuellt facit, annars lär det ut ett gammalt svar.
  // Jämför innehållet, inte referensen: ett nytt array varje gång får loadSrs
  // att skriva, och korten att laddas upp, vid varje läsning.
  if (q.options.length && !sameOptions(card.options, q.options)) next.options = q.options;
  if (q.prompt !== card.front) next.front = q.prompt;
  const liveBack = q.options[q.correctIndex];
  if (liveBack && liveBack !== card.back) next.back = liveBack;
  if (q.explain !== card.explain) next.explain = q.explain;
  return next;
}

export function loadSrs(): Record<string, SrsCard> {
  const parsed = loadJson<Record<string, SrsCard>>(SRS_STORAGE_KEY, {});
  try {
    if (!parsed || typeof parsed !== "object") return {};
    let changed = false;
    const hydrated: Record<string, SrsCard> = {};
    for (const [id, card] of Object.entries(parsed)) {
      // Verbala UHR-frågor visas aldrig; kortets kopia av UHR:s text tas bort.
      if (isBlockedUhrCard(id, card)) {
        changed = true;
        continue;
      }
      const next = hydrateCard(card);
      if (
        next.passage !== card.passage ||
        next.options !== card.options ||
        next.explain !== card.explain ||
        next.back !== card.back ||
        next.front !== card.front
      ) {
        changed = true;
      }
      hydrated[id] = next;
    }
    if (changed) {
      storageSet(SRS_STORAGE_KEY, JSON.stringify(hydrated));
    }
    return hydrated;
  } catch {
    return {};
  }
}

function saveSrs(map: Record<string, SrsCard>) {
  if (typeof window === "undefined") return;
  storageSet(SRS_STORAGE_KEY, JSON.stringify(map));
  emitSrsChanged();
}

/**
 * Kort för en UHR-fråga (id "hp-…") som aldrig får visas: de verbala, som inte
 * har tillstånd (AGENTS.md regel 1). Kvantitativa UHR-frågor får felkort sedan 0040.
 */
export function isBlockedUhrCard(id: string, card: { kind?: unknown }): boolean {
  return isUhrQuestionId(id) && !isAllowedUhrQuestion({ id, kind: typeof card.kind === "string" ? card.kind : "" });
}

/**
 * Kortet sparar en kopia av frågan, så en fråga som inte längre är publicerad
 * (indragen efter felrapporter, avvisad eller en provfråga från före 0017)
 * skulle annars fortsätta visas. Kort göms när banken kommer från databasen men
 * saknar frågan. Ett kort för en UHR-fråga visas bara när frågan finns i den
 * laddade banken, så att bara publicerade kvantitativa UHR-frågor syns. Kortet
 * ligger kvar och dyker upp igen om frågan publiceras på nytt.
 */
function isShowable(card: SrsCard): boolean {
  if (isBlockedUhrCard(card.id, card)) return false;
  if (isUhrQuestionId(card.id)) return findQuestionById(card.id) !== undefined;
  return !isBankFromDatabase() || findQuestionById(card.id) !== undefined;
}

/** Felkorten utan dem som eleven tog bort när mätningen började om. */
export function loadCountedSrs(): Record<string, SrsCard> {
  const restart = loadRestart();
  return Object.fromEntries(Object.entries(loadSrs()).filter(([, card]) => countsCard(card, restart)));
}

export function dueCards(map = loadCountedSrs()): SrsCard[] {
  const today = todayKey();
  return Object.values(map)
    .filter((c) => isShowable(c) && toLocalDateKey(c.due) <= today)
    .sort((a, b) => toLocalDateKey(a.due).localeCompare(toLocalDateKey(b.due)));
}

/**
 * Omgången under ett besök: `graded` är antalet rättade kort och `limit` hur
 * många som får rättas före nästa paus.
 */
export function srsBatch(due: number, graded: number, limit: number): { left: number; paused: boolean } {
  return { left: Math.max(0, Math.min(due, limit - graded)), paused: due > 0 && graded >= limit };
}

/** Felsvar blir kort till i morgon. Obesvarade frågor räknas inte. */
export function recordMissedQuestions(questions: ChoiceQuestion[], answers: Record<string, number>) {
  const map = loadSrs();
  const today = todayKey();
  const restart = loadRestart();
  for (const q of questions) {
    if (answers[q.id] === undefined || isCorrect(q, answers)) continue;
    const old = map[q.id];
    const existing = old && countsCard(old, restart) ? old : undefined;
    map[q.id] = {
      id: q.id,
      front: q.prompt,
      back: q.options[q.correctIndex],
      explain: q.explain,
      kind: q.kind,
      passage: q.passage,
      options: q.options,
      due: addDays(today, 1),
      interval: 1,
      ease: existing?.ease ?? 2.3,
      reps: 0,
      lapses: (existing?.lapses ?? 0) + 1,
      missad: new Date().toISOString(),
    };
  }
  saveSrs(map);
}

export function reviewSrsCard(id: string, grade: SrsGrade) {
  const map = loadSrs();
  const card = map[id];
  if (!card) return;
  const today = todayKey();
  if (grade === "gissade") {
    map[id] = { ...card, due: addDays(today, 1), interval: 1, reps: 0 };
  } else if (grade === "fel") {
    map[id] = {
      ...card,
      due: addDays(today, 1),
      interval: 1,
      reps: 0,
      lapses: card.lapses + 1,
      missad: new Date().toISOString(),
      ease: Math.max(1.3, card.ease - 0.2),
    };
  } else {
    const interval =
      card.reps === 0 ? 1 : card.reps === 1 ? 3 : Math.round(card.interval * card.ease);
    map[id] = {
      ...card,
      due: addDays(today, interval),
      interval,
      reps: card.reps + 1,
      ease: Math.min(2.8, card.ease + 0.05),
    };
  }
  saveSrs(map);
}

import { describe, expect, it } from "vitest";
import type { KnowledgeItem } from "@/lib/larare/knowledge";
import { cumulativeKindStats, prognosisFromExercises, type HistoryEvent, type QuizHistoryEvent } from "@/lib/progress-history";
import {
  applyRestart,
  breakToAskAbout,
  canUndo,
  countedHistory,
  countedKnowledge,
  countsCard,
  mergeRestart,
  NO_RESTART,
  parseRestart,
  undoRestart,
} from "./restart";

const BEFORE = "2026-09-01T10:00:00.000Z";
const RESTART = "2026-12-01T10:00:00.000Z";
const AFTER = "2026-12-02T10:00:00.000Z";
const LATER = "2026-12-03T10:00:00.000Z";
const none = { mastered: { kvant: [], verbal: [] }, hideCards: false };
const hide = (kvant: string[], verbal: string[] = []) => ({ mastered: { kvant, verbal }, hideCards: true });

const quiz = (at: string, perKind: QuizHistoryEvent["perKind"], extra: Partial<QuizHistoryEvent> = {}): QuizHistoryEvent => {
  const rows = Object.values(perKind ?? {});
  return {
    type: "quiz", at, source: "free", kinds: Object.keys(perKind ?? {}), perKind, estimatedNorm: 1,
    correct: rows.reduce((n, r) => n + r.correct, 0), total: rows.reduce((n, r) => n + r.total, 0), ...extra,
  };
};
const scores: HistoryEvent = { type: "scores", at: BEFORE, quantNorm: 1, verbalNorm: 1, overall: 1 };

describe("countedHistory", () => {
  const old = quiz(BEFORE, { xyz: { correct: 2, total: 20 } });
  const fresh = quiz(AFTER, { xyz: { correct: 18, total: 20 } });

  it("gamla resultat drar inte ner prognosen efter omstarten", () => {
    const restart = applyRestart(NO_RESTART, "allt", none, RESTART);
    expect(prognosisFromExercises([old, fresh])?.percent).toBe(50);
    expect(prognosisFromExercises(countedHistory([old, fresh], restart))).toMatchObject({ percent: 90, n: 20 });
  });

  it("behåller inmatade HP-resultat", () => {
    expect(countedHistory([scores, old], applyRestart(NO_RESTART, "allt", none, RESTART))).toEqual([scores]);
  });

  it("ett blandat pass behåller det block som inte började om", () => {
    const mixed = quiz(BEFORE, { xyz: { correct: 1, total: 10 }, ord: { correct: 8, total: 10 } }, { durationMs: 1000 });
    const [event] = countedHistory([mixed], applyRestart(NO_RESTART, "kvant", none, RESTART));
    expect(event).toMatchObject({ kinds: ["ord"], correct: 8, total: 10, durationMs: 500, perKind: { ord: { correct: 8, total: 10 } } });
    expect(event).not.toHaveProperty("perKind.xyz");
  });

  it("ett gammalt pass utan perKind delas som i prognosen", () => {
    const mixed = quiz(BEFORE, undefined, { kinds: ["xyz", "ord"], correct: 10, total: 20 });
    const stats = cumulativeKindStats(countedHistory([mixed], applyRestart(NO_RESTART, "kvant", none, RESTART)));
    expect([...stats]).toEqual([["ord", { correct: 5, total: 10 }]]);
  });

  it("utan omstart ändras ingenting", () => {
    expect(countedHistory([scores, old, fresh], NO_RESTART)).toEqual([scores, old, fresh]);
  });
});

describe("countedKnowledge", () => {
  const item = (id: string, delprov: KnowledgeItem["delprov"], updatedAt: string): KnowledgeItem => ({
    id, delprov, updatedAt, pastaende: id, status: "sitter", belagg: "",
  });
  const map = Object.fromEntries(
    [item("a", "XYZ", BEFORE), item("b", "XYZ", AFTER), item("c", "ORD", BEFORE), item("d", "ALLMANT", BEFORE)].map((i) => [i.id, i]),
  );
  it("glömmer bara det block som började om", () => {
    expect(Object.keys(countedKnowledge(map, applyRestart(NO_RESTART, "kvant", none, RESTART)))).toEqual(["b", "c", "d"]);
    expect(Object.keys(countedKnowledge(map, applyRestart(NO_RESTART, "allt", none, RESTART)))).toEqual(["b"]);
  });
});

describe("ångra och synk", () => {
  const first = applyRestart(NO_RESTART, "kvant", hide(["q1", "q2"]), RESTART);

  it("ångringen ger tillbaka läget före omstarten", () => {
    expect(canUndo(first)).toBe(true);
    const undone = undoRestart(first, AFTER);
    expect(undone.kvant).toMatchObject({ fran: null, kortFran: null, fragor: [], forra: null });
    expect(canUndo(undone)).toBe(false);
  });

  it("en andra omstart kan ångras utan att den första försvinner", () => {
    const second = applyRestart(first, "allt", hide(["q3"], ["v1"]), AFTER);
    expect(second.kvant).toMatchObject({ fran: AFTER, fragor: ["q1", "q2", "q3"] });
    // q1 har besvarats efter den andra omstarten och ska inte nollställas igen.
    const undone = undoRestart({ ...second, kvant: { ...second.kvant, fragor: ["q2", "q3"] } }, LATER);
    expect(undone.kvant).toMatchObject({ fran: RESTART, kortFran: RESTART, fragor: ["q2"] });
    expect(undone.verbal).toMatchObject({ fran: null, fragor: [] });
  });

  it("ångrar den senaste omstarten, inte den förra i det andra blocket", () => {
    const undone = undoRestart(applyRestart(first, "verbal", hide([], ["v1"]), AFTER), LATER);
    expect(undone.verbal.fran).toBeNull();
    expect(undone.kvant).toEqual(first.kvant);
    // Den förra går att ångra sedan.
    expect(canUndo(undone)).toBe(true);
    expect(undoRestart(undone, LATER).kvant.fran).toBeNull();
  });

  it("var sitt block på två enheter: båda omstarterna gäller", () => {
    const other = applyRestart(NO_RESTART, "verbal", hide([], ["v1"]), AFTER);
    const merged = mergeRestart(first, other);
    expect(merged).toEqual(mergeRestart(other, first));
    expect([merged.kvant.fran, merged.verbal.fran]).toEqual([RESTART, AFTER]);
  });

  it("den senaste omstarten eller ångringen vinner på båda enheterna", () => {
    const undone = undoRestart(first, AFTER);
    expect(mergeRestart(first, undone)).toEqual(mergeRestart(undone, first));
    expect(mergeRestart(first, undone).kvant.fran).toBeNull();
    expect(mergeRestart(NO_RESTART, first)).toEqual(first);
  });

  it("samma omstart: en fråga som besvarats på en enhet räknas igen på båda", () => {
    const answered = { ...first, kvant: { ...first.kvant, fragor: ["q1"] } };
    expect(mergeRestart(answered, { ...first, avbojd: "2026-12-01" })).toEqual({ ...answered, avbojd: "2026-12-01" });
  });

  it("felkort från före omstarten göms, även de som saknar tid", () => {
    expect(countsCard({ kind: "xyz", missad: BEFORE }, first)).toBe(false);
    expect(countsCard({ kind: "xyz" }, first)).toBe(false);
    expect(countsCard({ kind: "xyz", missad: AFTER }, first)).toBe(true);
    expect(countsCard({ kind: "ord" }, first)).toBe(true);
    expect(countsCard({ kind: "xyz" }, applyRestart(NO_RESTART, "allt", none, RESTART))).toBe(true);
  });

  it("trasig data blir ingen omstart", () => {
    expect(parseRestart({ kvant: { fran: "i går", fragor: [1, "q"], forra: 3, id: 7 }, verbal: "x" })).toEqual({
      ...NO_RESTART, kvant: { ...NO_RESTART.kvant, fragor: ["q"] },
    });
    expect(parseRestart(null)).toEqual(NO_RESTART);
  });
});

describe("breakToAskAbout", () => {
  const today = "2026-12-27";
  const last = quiz("2026-10-14T12:00:00.000Z", { xyz: { correct: 5, total: 10 } });

  it("frågar efter minst 30 dagar", () => {
    expect(breakToAskAbout([last], null, NO_RESTART, today)).toEqual({ days: 74, since: "2026-10-14" });
    expect(breakToAskAbout([last], "2026-11-28", NO_RESTART, today)).toBeNull();
    expect(breakToAskAbout([last], "2026-11-27", NO_RESTART, today)?.days).toBe(30);
  });

  it("frågar inte den som inte har några resultat eller redan har svarat nej", () => {
    expect(breakToAskAbout([scores], "2026-01-01", NO_RESTART, today)).toBeNull();
    expect(breakToAskAbout([last], null, { ...NO_RESTART, avbojd: "2026-10-14" }, today)).toBeNull();
    expect(breakToAskAbout([last], null, { ...NO_RESTART, avbojd: "2026-05-01" }, today)).not.toBeNull();
  });
});

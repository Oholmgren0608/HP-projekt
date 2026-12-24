import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** Motorn läser lagringen när modulen laddas, så varje test får en egen. */
async function freshEngine() {
  vi.resetModules();
  return import("./engine");
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-22T10:00:00Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("streaken som visas", () => {
  it("står kvar i dag och i morgon men är bruten dagen därpå", async () => {
    const { visibleStreak } = await freshEngine();
    const streak = { current: 9, best: 9, lastActive: "2026-12-22" };
    expect(visibleStreak(streak, new Date("2026-12-22T23:00:00Z"))).toBe(9);
    expect(visibleStreak(streak, new Date("2026-12-23T23:00:00Z"))).toBe(9);
    expect(visibleStreak(streak, new Date("2026-12-24T00:30:00Z"))).toBe(0);
  });

  it("klarar månadsskifte och att inget har gjorts än", async () => {
    const { visibleStreak } = await freshEngine();
    expect(visibleStreak({ current: 3, best: 3, lastActive: "2026-12-31" }, new Date("2027-01-01T09:00:00Z"))).toBe(3);
    expect(visibleStreak({ current: 0, best: 0, lastActive: null })).toBe(0);
  });
});

describe("dygnsskifte med appen öppen", () => {
  it("byter till dagens uppdrag när appen tas fram igen", async () => {
    const engine = await freshEngine();
    engine.recordEvent({ type: "question", correct: true });
    expect(engine.getGamificationState().today.questions).toBe(1);

    vi.setSystemTime(new Date("2026-12-23T07:00:00Z"));
    const seen = vi.fn();
    const unsubscribe = engine.subscribeGamification(seen);
    engine.refreshToday();

    const state = engine.getGamificationState();
    expect(state.today).toMatchObject({ date: "2026-12-23", questions: 0 });
    expect(state.quests.date).toBe("2026-12-23");
    expect(state.stats.questionsAnswered).toBe(1);
    expect(seen).toHaveBeenCalledTimes(1);

    engine.refreshToday();
    expect(seen).toHaveBeenCalledTimes(1);
    unsubscribe();
  });
});

describe("avslutat prov", () => {
  it("räknar de besvarade frågorna mot uppdrag och statistik", async () => {
    const engine = await freshEngine();
    engine.recordEvent({ type: "mock_exam_complete", answered: 32, correct: 20 });
    const { stats, today } = engine.getGamificationState();
    expect(stats).toMatchObject({ mockExams: 1, questionsAnswered: 32, correctAnswers: 20 });
    expect(today).toMatchObject({ practice: 1, questions: 32, correct: 20 });
  });
});

describe("prestationer", () => {
  it("visar nivåtestets märke bara för den som redan har det", async () => {
    const { ACHIEVEMENTS, visibleAchievements } = await import("./config");
    const ids = (unlocked: Record<string, unknown>) => visibleAchievements(unlocked).map((a) => a.id);
    expect(ids({})).not.toContain("leveltest_1");
    expect(ids({})).toHaveLength(ACHIEVEMENTS.length - 1);
    expect(ids({ leveltest_1: {} })).toContain("leveltest_1");
  });
});

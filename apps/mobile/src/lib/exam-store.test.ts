import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemStorage } from "@/test/sync-world";

const START = Date.parse("2026-12-27T10:00:00Z");
const OWNER = "hp-lift-sync-owner-v1";
let storage: MemStorage;

/** Startar appen på nytt: modulerna laddas om, bara lagringen finns kvar. */
async function launch() {
  vi.resetModules();
  vi.stubGlobal("window", globalThis);
  vi.stubGlobal("localStorage", storage);
  await import("../boot");
  const { loadQuestions, getQuestions } = await import("@/lib/content/questions-provider");
  await loadQuestions();
  const store = await import("./exam-store");
  const modes = await import("@/lib/practice-modes");
  const history = await import("@/lib/progress-history");
  const engine = await import("@/lib/gamification/engine");
  const available: Record<string, number> = {};
  for (const q of getQuestions()) available[q.kind] = (available[q.kind] ?? 0) + 1;
  return {
    ...store,
    ...history,
    ...engine,
    begin: () => store.startExam({ block: "kvant", questions: modes.buildProvpass("kvant", "provpass:1", available), seconds: 55 * 60, now: START }),
  };
}

const quizzes = (app: Awaited<ReturnType<typeof launch>>) => app.loadHistory().filter((e) => e.type === "quiz");

beforeEach(() => {
  storage = new MemStorage();
});

describe("provpass", () => {
  it("fortsätter med samma frågor, svar, plats och sluttid efter att appen stängts", async () => {
    const first = await launch();
    const { info } = first.begin();
    expect(info.questions).toHaveLength(40);
    const answers = { [info.questions[0].id]: 1, [info.questions[4].id]: 0 };
    first.saveProgress(info.id, { index: 7, answers, selected: 2 });

    const again = (await launch()).loadExam();
    expect(again?.info).toEqual(info);
    expect(again?.info.deadline).toBe(START + 55 * 60_000);
    expect(again?.progress).toMatchObject({ phase: "quiz", index: 7, answers, selected: 2 });
  });

  it("räknar resultatet en gång, även om det lämnas in igen efter omstart", async () => {
    const first = await launch();
    const { info } = first.begin();
    const answers = Object.fromEntries(info.questions.map((q) => [q.id, q.correctIndex]));
    first.finishExam(info, answers, false, START + 60_000);
    const second = await launch();
    second.finishExam(info, {}, false, START + 90_000);

    expect(quizzes(second)).toHaveLength(1);
    expect(second.getGamificationState().stats.mockExams).toBe(1);
    expect(second.loadExam()?.progress).toMatchObject({ phase: "review", answers, finishedAt: START + 60_000 });
  });

  it("räknar inget halvt om appen stängs medan resultatet sparas", async () => {
    // Avbryt efter varje möjlig skrivning och kontrollera omstarten.
    for (let allowed = 0; ; allowed++) {
      storage = new MemStorage();
      const app = await launch();
      const { info } = app.begin();
      const answers = { [info.questions[0].id]: info.questions[0].correctIndex };
      app.saveProgress(info.id, { index: 1, answers, selected: null });

      const write = storage.setItem.bind(storage);
      const remove = storage.removeItem.bind(storage);
      let left = allowed;
      let killed = false;
      const guard = <A extends unknown[]>(fn: (...args: A) => void) => (...args: A) => {
        if (killed || left-- <= 0) {
          killed = true;
          return;
        }
        fn(...args);
      };
      storage.setItem = guard(write);
      storage.removeItem = guard(remove);
      app.finishExam(info, answers, false, START + 60_000);
      storage.setItem = write;
      storage.removeItem = remove;

      const next = await launch();
      const exam = next.loadExam();
      const counted = exam?.progress.phase === "review" ? 1 : 0;
      expect([allowed, quizzes(next).length, next.getGamificationState().stats.mockExams]).toEqual([allowed, counted, counted]);
      if (!counted) {
        next.finishExam(info, answers, false, START + 60_000);
        expect(quizzes(next)).toHaveLength(1);
      }
      if (!killed) break;
      expect(allowed).toBeLessThan(60);
    }
  });

  it("räknar inte tid efter sluttiden", async () => {
    const app = await launch();
    const { info } = app.begin();
    expect(app.finishExam(info, {}, true, START + 9 * 3_600_000)?.finishedAt).toBe(info.deadline);
  });

  it("ändrar inte ett inlämnat eller utbytt pass", async () => {
    const app = await launch();
    const { info } = app.begin();
    app.saveProgress("ett annat pass", { index: 3, answers: {}, selected: 1 });
    expect(app.loadExam()?.progress.index).toBe(0);
    app.finishExam(info, {}, false, START + 1000);
    app.saveProgress(info.id, { index: 3, answers: {}, selected: 1 });
    expect(app.loadExam()?.progress).toMatchObject({ phase: "review", index: 0, selected: null });
  });

  it("visar aldrig ett pass för ett annat konto", async () => {
    storage.setItem(OWNER, "anna");
    const app = await launch();
    app.begin();
    storage.setItem(OWNER, "bo");
    expect(app.loadExam()).toBeNull();
    storage.removeItem(OWNER);
    expect(app.loadExam()).toBeNull();
    storage.setItem(OWNER, "anna");
    expect(app.loadExam()).not.toBeNull();
  });

  it("följer med gästen in i kontot en gång", async () => {
    const app = await launch();
    const { info } = app.begin();
    storage.setItem(OWNER, "anna");
    expect(app.loadExam()?.info.id).toBe(info.id);
    storage.removeItem(OWNER);
    expect(app.loadExam()).toBeNull();
  });
});

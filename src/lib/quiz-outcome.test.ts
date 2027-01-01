/** Ett avbrutet övningspass: det besvarade sparas, resten lämnas orört. */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { World, answered } from "@/test/sync-world";

const hoisted = vi.hoisted(() => ({ client: null as unknown }));
vi.mock("@/lib/supabase/client", () => ({
  getSupabase: () => hoisted.client,
  isSupabaseConfigured: () => true,
}));

const HISTORY = "hp-lift-history-v1";

let world: World;
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"] });
  world = new World(hoisted, Date.UTC(2026, 10, 2, 8));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function start() {
  const device = world.device("A");
  await world.openApp(device);
  return {
    device,
    outcome: await import("@/lib/quiz-outcome"),
    srs: await import("@/lib/error-srs"),
    practice: await import("@/lib/practice"),
  };
}

describe("recordInterruptedQuiz", () => {
  it("räknar bara de besvarade frågorna", async () => {
    const { device, outcome, srs, practice } = await start();
    const questions = practice.buildQuiz("ord", "avbrutet", 10);
    expect(questions).toHaveLength(10);
    const done = questions.slice(0, 4);
    const wrong = done.slice(0, 2);
    const answers = Object.fromEntries(
      done.map((q, i) => [q.id, i < 2 ? (q.correctIndex + 1) % q.options.length : q.correctIndex]),
    );

    expect(outcome.recordInterruptedQuiz({ source: "free", questions, answers, kinds: ["ord"] })).toBe(true);

    const history = JSON.parse(device.storage.getItem(HISTORY)!);
    expect(answered(device.storage.getItem(HISTORY))).toBe(4);
    expect(history).toMatchObject([{ correct: 2, total: 4 }]);
    expect(Object.keys(srs.loadSrs()).sort()).toEqual(wrong.map((q) => q.id).sort());
    expect([...(practice.loadLastShownQuestionIds("ord"))].sort()).toEqual(done.map((q) => q.id).sort());
  });

  it("skriver ingenting utan svar", async () => {
    const { device, outcome, srs, practice } = await start();
    const questions = practice.buildQuiz("ord", "tomt", 10);
    const write = vi.spyOn(device.storage, "setItem");

    expect(outcome.recordInterruptedQuiz({ source: "free", questions, answers: {}, kinds: ["ord"] })).toBe(false);

    expect(write).not.toHaveBeenCalled();
    expect(device.storage.getItem(HISTORY)).toBeNull();
    expect(srs.loadSrs()).toEqual({});
  });
});

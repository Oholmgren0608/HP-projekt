import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { World, type Device } from "@/test/sync-world";
import type { ChoiceQuestion } from "@/lib/practice-types";

const hoisted = vi.hoisted(() => ({ client: null as unknown }));
vi.mock("@/lib/supabase/client", () => ({
  getSupabase: () => hoisted.client,
  isSupabaseConfigured: () => true,
}));

const DAY = 86_400_000;

const question = (id: string): ChoiceQuestion => ({
  id,
  kind: "ord",
  prompt: `Fråga ${id}`,
  options: ["a", "b", "c"],
  correctIndex: 0,
  explain: "Förklaring",
});
const q = question("t1");
const wrong = { t1: 1 };

let world: World;
let device: Device;
let srs: typeof import("@/lib/error-srs");

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"] });
  world = new World(hoisted, Date.UTC(2027, 0, 31, 12));
  device = world.device("A");
  await world.openApp(device);
  srs = await import("@/lib/error-srs");
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function nextDay() {
  world.advance(DAY);
  world.activate(device);
}
const card = () => srs.loadSrs().t1;

describe("nya felkort", () => {
  it("ett obesvarat svar ger inget kort", () => {
    srs.recordMissedQuestions([q, question("t2")], { t2: 2 });
    expect(Object.keys(srs.loadSrs())).toEqual(["t2"]);
  });

  it("ett obesvarat svar rör inte ett befintligt kort", () => {
    srs.recordMissedQuestions([q], wrong);
    const before = card();
    nextDay();
    srs.recordMissedQuestions([q], {});
    expect(card()).toEqual(before);
  });

  it("ett felsvar blir ett kort till i morgon, även över ett månadsskifte", () => {
    srs.recordMissedQuestions([q], wrong);
    expect(card()).toMatchObject({ due: "2027-02-01", interval: 1, reps: 0, lapses: 1 });
    expect(srs.dueCards()).toEqual([]);
    nextDay();
    expect(srs.dueCards().map((c) => c.id)).toEqual(["t1"]);
  });
});

describe("rättning av ett kort", () => {
  /** Ett kort som klarats två gånger: intervall 3, säkerhet 2,4. */
  function practisedCard() {
    srs.recordMissedQuestions([q], wrong);
    nextDay();
    srs.reviewSrsCard("t1", "kunde");
    nextDay();
    srs.reviewSrsCard("t1", "kunde");
    expect(card()).toMatchObject({ due: "2027-02-05", interval: 3, reps: 2, lapses: 1 });
    expect(card().ease).toBeCloseTo(2.4);
    return card();
  }

  it("kunde: längre intervall och högre säkerhet", () => {
    practisedCard();
    srs.reviewSrsCard("t1", "kunde");
    expect(card()).toMatchObject({ due: "2027-02-09", interval: 7, reps: 3, lapses: 1 });
    expect(card().ease).toBeCloseTo(2.45);
  });

  it("fel: igen i morgon, en miss till och lägre säkerhet", () => {
    const before = practisedCard();
    srs.reviewSrsCard("t1", "fel");
    expect(card()).toMatchObject({ due: "2027-02-03", interval: 1, reps: 0, lapses: 2 });
    expect(card().ease).toBeCloseTo(2.2);
    expect(card().missad).not.toBe(before.missad);
  });

  it("gissade: igen i morgon utan att räknas som miss", () => {
    const before = practisedCard();
    srs.reviewSrsCard("t1", "gissade");
    expect(card()).toEqual({ ...before, due: "2027-02-03", interval: 1, reps: 0 });
  });
});

describe("omgångar", () => {
  const size = () => srs.SRS_BATCH_SIZE;

  it("visar högst 15 kort åt gången", () => {
    expect(size()).toBe(15);
    expect(srs.srsBatch(200, 0, size())).toEqual({ left: 15, paused: false });
    expect(srs.srsBatch(186, 14, size())).toEqual({ left: 1, paused: false });
  });

  it("pausar efter 15 rättade kort om fler väntar", () => {
    expect(srs.srsBatch(185, 15, size())).toEqual({ left: 0, paused: true });
    expect(srs.srsBatch(0, 15, size())).toEqual({ left: 0, paused: false });
  });

  it("fortsätter med upp till 15 till", () => {
    expect(srs.srsBatch(185, 15, 30)).toEqual({ left: 15, paused: false });
    expect(srs.srsBatch(4, 15, 30)).toEqual({ left: 4, paused: false });
  });
});

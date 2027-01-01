/** Omstarten hela vägen genom lagringen och synken, med flera enheter mot samma konto. */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { World, answered, srsIds, xpOf, type Device } from "@/test/sync-world";

const hoisted = vi.hoisted(() => ({ client: null as unknown }));
vi.mock("@/lib/supabase/client", () => ({
  getSupabase: () => hoisted.client,
  isSupabaseConfigured: () => true,
}));

const UID = "11111111-2222-4333-8444-555555555555";
const HISTORY = "hp-lift-history-v1";
const SRS = "hp-lift-srs-v1";
const PLAN = "hp-lift-larare-plan-v1";
const XP = "hp-lift-gamification-v1";
const DAY = 86_400_000;

let world: World;
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"] });
  world = new World(hoisted, Date.UTC(2026, 10, 2, 8));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/** Startar enheten och laddar modulerna som hör till just den. */
async function start(device: Device) {
  await world.openApp(device);
  return {
    results: await import("@/lib/restart-results"),
    history: await import("@/lib/progress-history"),
    srs: await import("@/lib/error-srs"),
    mastery: await import("@/lib/question-mastery"),
    practice: await import("@/lib/practice"),
  };
}
type App = Awaited<ReturnType<typeof start>>;
const countedAnswers = (app: App) => answered(JSON.stringify(app.history.loadCountedHistory()));

describe("Börja om mätningen", () => {
  it("nollställer resultaten men raderar inget, och går att ångra", async () => {
    const a = world.device("A");
    const app = await start(a);
    const { wrongIds } = world.practice(a, "ord", 10, "a1");
    const xp = a.storage.getItem(XP);
    world.advance(DAY);
    world.activate(a);

    await app.results.restartResults("allt", true);
    expect(countedAnswers(app)).toBe(0);
    expect(app.srs.dueCards()).toEqual([]);
    expect(answered(a.storage.getItem(HISTORY))).toBe(10);
    expect(a.storage.getItem(XP)).toBe(xp);

    app.results.undoRestartResults();
    expect(countedAnswers(app)).toBe(10);
    expect(app.srs.dueCards().map((c) => c.id).sort()).toEqual([...wrongIds].sort());
  });

  it("bara kvant: verbala resultat och felkort är kvar", async () => {
    const a = world.device("A");
    const app = await start(a);
    const verbal = world.practice(a, "ord", 10, "a1");
    world.practice(a, "kva", 10, "a2");
    world.advance(DAY);
    world.activate(a);
    await app.results.restartResults("kvant", true);
    expect(countedAnswers(app)).toBe(10);
    expect(app.srs.dueCards().map((c) => c.id).sort()).toEqual([...verbal.wrongIds].sort());
  });

  it("felkorten är kvar om eleven inte väljer bort dem", async () => {
    const a = world.device("A");
    const app = await start(a);
    const { wrongIds } = world.practice(a, "ord", 10, "a1");
    world.advance(DAY);
    world.activate(a);
    await app.results.restartResults("allt", false);
    expect(app.srs.dueCards()).toHaveLength(wrongIds.length);
  });

  it("en bemästrad fråga börjar om från noll och behöver tre rätt igen", async () => {
    const a = world.device("A");
    const app = await start(a);
    const [q] = app.practice.buildQuiz("ord", "m", 1);
    const right = { [q.id]: q.correctIndex };
    for (let i = 0; i < 3; i++) app.mastery.recordMasteryAnswers([q], right);
    expect(app.mastery.loadMasteredQuestionIds().has(q.id)).toBe(true);

    await app.results.restartResults("verbal", false);
    expect(app.mastery.loadMasteredQuestionIds().has(q.id)).toBe(false);
    app.mastery.recordMasteryAnswers([q], right);
    expect(app.mastery.loadMasteredQuestionIds().has(q.id)).toBe(false);
    app.mastery.recordMasteryAnswers([q], right);
    app.mastery.recordMasteryAnswers([q], right);
    expect(app.mastery.loadMasteredQuestionIds().has(q.id)).toBe(true);
  });

  it("en ny miss på ett borttaget felkort ger ett nytt kort", async () => {
    const a = world.device("A");
    const app = await start(a);
    const [q] = app.practice.buildQuiz("ord", "m", 1);
    const wrong = { [q.id]: (q.correctIndex + 1) % q.options.length };
    app.srs.recordMissedQuestions([q], wrong);
    app.srs.recordMissedQuestions([q], wrong);
    world.advance(DAY);
    world.activate(a);
    await app.results.restartResults("allt", true);
    expect(app.srs.dueCards()).toEqual([]);
    app.srs.recordMissedQuestions([q], wrong);
    world.advance(DAY);
    world.activate(a);
    expect(app.srs.dueCards()).toMatchObject([{ id: q.id, lapses: 1 }]);
  });

  it("en telefon som varit utan nät tar inte tillbaka de gamla resultaten", async () => {
    const a = world.device("A");
    await start(a);
    await world.login(a, UID);
    world.practice(a, "ord", 10, "a1");
    await world.settle(a);

    const b = world.device("B");
    await start(b);
    await world.login(b, UID);
    world.server.offline = true;
    const unsynced = world.practice(b, "kva", 6, "b1");
    await world.settle(b);
    world.server.offline = false;

    world.advance(DAY);
    const appA = await start(a);
    await appA.results.restartResults("allt", true);
    await world.settle(a);
    const xpA = xpOf(a.storage.getItem(XP)).xp;

    world.advance(DAY);
    const appB = await start(b);
    expect(countedAnswers(appB)).toBe(0);
    // Inget har försvunnit: övningen och XP från båda enheterna finns i kontot.
    expect(answered(world.cloud(UID, HISTORY))).toBe(16);
    expect(xpOf(world.cloud(UID, XP)).xp).toBeGreaterThan(xpA);
    expect(srsIds(world.cloud(UID, SRS))).toEqual(expect.arrayContaining(unsynced.wrongIds));

    // Nya resultat räknas, och ångringen på B når A.
    world.practice(b, "ord", 4, "b2");
    expect(countedAnswers(appB)).toBe(4);
    appB.results.undoRestartResults();
    await world.settle(b);
    const againA = await start(a);
    expect(countedAnswers(againA)).toBe(20);
  });

  it("ett felkort från en telefon utan nät göms, men en ny miss överlever synken", async () => {
    const a = world.device("A");
    const first = await start(a);
    await world.login(a, UID);
    const [q] = first.practice.buildQuiz("ord", "m", 1);
    const wrong = { [q.id]: (q.correctIndex + 1) % q.options.length };
    first.srs.recordMissedQuestions([q], wrong);
    first.srs.recordMissedQuestions([q], wrong);
    await world.settle(a);
    const b = world.device("B");
    await start(b);
    await world.login(b, UID);
    world.server.offline = true;
    const { wrongIds } = world.practice(b, "kva", 6, "b1");
    await world.settle(b);
    world.server.offline = false;

    world.advance(DAY);
    const appA = await start(a);
    await appA.results.restartResults("allt", true);
    world.advance(1000);
    world.activate(a);
    appA.srs.recordMissedQuestions([q], wrong);
    await world.settle(a);

    // B:s gamla kort på samma fråga har fler misstag men får inte vinna.
    world.advance(DAY);
    const appB = await start(b);
    expect(wrongIds.length).toBeGreaterThan(0);
    expect(appB.srs.dueCards()).toMatchObject([{ id: q.id, lapses: 1 }]);
  });

  it("en gammal plan på en enhet vinner inte över en nyare för att mätningen börjar om", async () => {
    const plan = (id: string, updatedAt: string) => ({
      id, updatedAt, granskad: "2026-11-02", mal: id, tillganglighet: "", provdatum: null, senare: [], underlag: { poang: null, ovning: {} },
      pass: [{ id: `${id}-0`, datum: "2026-12-01", delprov: "XYZ", typ: "lektion", titel: "t", minuter: 30, varfor: "", klar: null, andrad: updatedAt }],
    });
    const a = world.device("A");
    const app = await start(a);
    a.storage.setItem(PLAN, JSON.stringify(plan("p1", "2026-11-02T08:00:00.000Z")));
    world.advance(DAY);
    world.activate(a);
    await app.results.restartResults("allt", false);
    const { mergePlans, parsePlan } = await import("@/lib/larare/plan");
    const old = parsePlan(JSON.parse(a.storage.getItem(PLAN)!));
    expect(mergePlans(old, parsePlan(plan("p2", "2026-11-02T09:00:00.000Z")))?.id).toBe("p2");
  });

  it("en bemästrad UHR-fråga börjar om med kvant även när appens bank saknar den", async () => {
    const a = world.device("A");
    const app = await start(a);
    a.storage.setItem("hp-lift-mastery-v2", JSON.stringify({ "hp-2099-01-01-p1-q1": 3 }));
    await app.results.restartResults("verbal", false);
    expect(app.mastery.loadMasteredQuestionIds().size).toBe(1);
    await app.results.restartResults("kvant", false);
    expect(app.mastery.loadMasteredQuestionIds().size).toBe(0);
  });
});

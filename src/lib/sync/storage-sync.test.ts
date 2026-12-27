/**
 * Två enheter mot samma konto (docs/KNOWN_ISSUES.md, "Login sync can
 * overwrite progress"). Varje test beskriver ett scenario där ingenting får
 * försvinna, oavsett ordning, nätverk eller enheternas klockor.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { World, answered, objectKeys, srsIds, xpOf } from "@/test/sync-world";

const hoisted = vi.hoisted(() => ({ client: null as unknown }));
vi.mock("@/lib/supabase/client", () => ({
  getSupabase: () => hoisted.client,
  isSupabaseConfigured: () => true,
}));

const UID = "11111111-2222-4333-8444-555555555555";
const HISTORY = "hp-lift-history-v1";
const GAMIFICATION = "hp-lift-gamification-v1";
const SRS = "hp-lift-srs-v1";
const PRACTICE_MODE = "hp-lift-practice-mode-v1";
const REPORTED_DUELS = "hp-lift-reported-duels-v1";
/** Måndag 2 november 2026 kl. 08.00 UTC. */
const START = Date.UTC(2026, 10, 2, 8, 0, 0);
const HOUR = 3_600_000;

let world: World;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"] });
  world = new World(hoisted, START);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("synk mellan två enheter", () => {
  it("T1: gästens övning på en ny telefon skriver inte över kontots historik", async () => {
    const a = world.device("A");
    await world.openApp(a);
    await world.login(a, UID);
    const fromA = world.practice(a, "ord", 10, "a1");
    await world.settle(a);
    const xpA = xpOf(a.storage.getItem(GAMIFICATION)).xp;

    world.advance(HOUR);
    const b = world.device("B");
    await world.openApp(b);
    const fromB = world.practice(b, "kva", 5, "b1");
    await world.settle(b);
    const xpB = xpOf(b.storage.getItem(GAMIFICATION)).xp;
    await world.login(b, UID);

    expect(answered(world.cloud(UID, HISTORY))).toBe(15);
    expect(answered(b.storage.getItem(HISTORY))).toBe(15);
    expect(xpOf(world.cloud(UID, GAMIFICATION)).questionsAnswered).toBe(15);
    expect(xpOf(world.cloud(UID, GAMIFICATION)).xp).toBeGreaterThanOrEqual(xpA + xpB);
    expect(srsIds(world.cloud(UID, SRS))).toEqual(
      expect.arrayContaining([...fromA.wrongIds, ...fromB.wrongIds]),
    );
  });

  it("T2: är molnet nyare försvinner inte gästens övning vid inloggning", async () => {
    const b = world.device("B");
    await world.openApp(b);
    world.practice(b, "kva", 5, "b1");
    await world.settle(b);

    world.advance(HOUR);
    const a = world.device("A");
    await world.openApp(a);
    await world.login(a, UID);
    world.practice(a, "ord", 10, "a1");
    await world.settle(a);

    world.advance(HOUR);
    await world.login(b, UID);

    expect(answered(b.storage.getItem(HISTORY))).toBe(15);
    expect(answered(world.cloud(UID, HISTORY))).toBe(15);
    expect(xpOf(world.cloud(UID, GAMIFICATION)).questionsAnswered).toBe(15);
  });

  it("T3: två inloggade enheter som övar samtidigt skriver inte över varandra", async () => {
    const a = world.device("A");
    await world.openApp(a);
    await world.login(a, UID);
    world.practice(a, "ord", 6, "a1");
    await world.settle(a);

    const b = world.device("B");
    await world.openApp(b);
    await world.login(b, UID);
    expect(answered(b.storage.getItem(HISTORY))).toBe(6);

    world.practice(a, "mek", 3, "a2");
    await world.settle(a);
    world.practice(b, "xyz", 4, "b1");
    await world.settle(b);

    // Båda apparna startas om och synkar igen.
    await world.openApp(a);
    await world.openApp(b);
    await world.openApp(a);

    expect(answered(world.cloud(UID, HISTORY))).toBe(13);
    expect(answered(a.storage.getItem(HISTORY))).toBe(13);
    expect(answered(b.storage.getItem(HISTORY))).toBe(13);
    expect(xpOf(world.cloud(UID, GAMIFICATION)).questionsAnswered).toBe(13);
  });

  it("T4: övning offline laddas upp när nätet kommer tillbaka, utan omstart", async () => {
    const a = world.device("A");
    await world.openApp(a);
    await world.login(a, UID);
    world.practice(a, "ord", 6, "a1");
    await world.settle(a);
    expect(answered(world.cloud(UID, HISTORY))).toBe(6);

    world.server.offline = true;
    world.practice(a, "kva", 5, "a2");
    await world.settle(a);
    world.server.offline = false;
    a.win.dispatchEvent(new Event("online"));
    await world.settle(a);

    expect(answered(world.cloud(UID, HISTORY))).toBe(11);
  });

  it("T5: rapporterade dueller följer med kontot och rensas vid utloggning", async () => {
    const a = world.device("A");
    await world.openApp(a);
    await world.login(a, UID);
    a.mods.engine.recordEvent({
      type: "duel_end",
      result: "win",
      matchId: "match-1",
      forfeit: false,
      answers: 10,
    });
    await world.settle(a);

    const b = world.device("B");
    await world.openApp(b);
    await world.login(b, UID);
    expect(objectKeys(b.storage.getItem(REPORTED_DUELS))).toContain("match-1");

    await world.logout(b);
    expect(b.storage.getItem(REPORTED_DUELS)).toBeNull();
  });

  it("T6: en enhet vars klocka går ett dygn före vinner inte över en senare ändring", async () => {
    const a = world.device("A", 24 * HOUR);
    await world.openApp(a);
    await world.login(a, UID);
    a.mods.modes.savePracticeModeSettings({ timeLimit: "normal", reveal: "immediate" });
    await world.settle(a);

    world.advance(HOUR);
    const b = world.device("B");
    await world.openApp(b);
    await world.login(b, UID);
    b.mods.modes.savePracticeModeSettings({ timeLimit: "extended", reveal: "after" });
    await world.settle(b);

    world.advance(HOUR);
    await world.openApp(a);

    expect(JSON.parse(world.cloud(UID, PRACTICE_MODE) ?? "{}")).toMatchObject({ timeLimit: "extended" });
    expect(JSON.parse(a.storage.getItem(PRACTICE_MODE) ?? "{}")).toMatchObject({ timeLimit: "extended" });
  });

  it("T8: data som synkades med den äldre koden räknas inte dubbelt", async () => {
    const quiz = (minute: number) => ({
      type: "quiz",
      at: `2026-11-01T08:${String(minute).padStart(2, "0")}:00.000Z`,
      source: "free",
      kinds: ["ord"],
      correct: 1,
      total: 2,
    });
    const shared = Array.from({ length: 5 }, (_, i) => quiz(i));
    const game = (xp: number, answered: number) =>
      JSON.stringify({ xp, stats: { questionsAnswered: answered }, streak: { current: 1, best: 1, lastActive: "2026-11-01" } });
    for (const [key, value] of [
      [HISTORY, JSON.stringify(shared)],
      [GAMIFICATION, game(500, 10)],
    ] as const) {
      world.server.rows.set(`${UID}|${key}`, {
        user_id: UID,
        storage_key: key,
        value: { v: value },
        updated_at: world.server.stamp(),
      });
    }
    // Enheten har samma historik plus ett pass som aldrig hann upp, och ingen synkpost.
    const a = world.device("A");
    a.storage.setItem(HISTORY, JSON.stringify([...shared, quiz(30)]));
    a.storage.setItem(GAMIFICATION, game(520, 12));
    a.storage.setItem("hp-lift-sync-meta-v1", JSON.stringify({ [HISTORY]: 1, [GAMIFICATION]: 1 }));
    a.userId = UID;
    await world.openApp(a);

    expect(answered(world.cloud(UID, HISTORY))).toBe(12);
    expect(xpOf(world.cloud(UID, GAMIFICATION))).toMatchObject({ xp: 520, questionsAnswered: 12 });
  });

  it("T9: utloggning, gästövning och ny inloggning på samma konto tappar ingenting", async () => {
    const a = world.device("A");
    await world.openApp(a);
    await world.login(a, UID);
    world.practice(a, "ord", 6, "a1");
    await world.settle(a);

    await world.logout(a);
    expect(answered(a.storage.getItem(HISTORY))).toBe(0);
    world.practice(a, "kva", 4, "a2");
    await world.settle(a);
    await world.login(a, UID);

    expect(answered(a.storage.getItem(HISTORY))).toBe(10);
    expect(answered(world.cloud(UID, HISTORY))).toBe(10);
    expect(xpOf(world.cloud(UID, GAMIFICATION)).questionsAnswered).toBe(10);
  });

  it("T10: ett raderat konto lämnar ingen undanlagd data på enheten", async () => {
    const a = world.device("A");
    await world.openApp(a);
    await world.login(a, UID);
    world.practice(a, "ord", 4, "a1");
    await world.settle(a);

    a.mods.sync.forgetAccountOnDevice(UID);
    await world.logout(a);

    expect(a.storage.getItem(`hp-lift-archive-${UID}`)).toBeNull();
    expect(a.storage.getItem(HISTORY)).toBeNull();
  });

  it("T11: gick sessionen ut när appen var stängd hamnar datan inte hos nästa konto", async () => {
    const world = new World(hoisted, START);
    const shared = world.device("familjens dator");
    await world.openApp(shared);
    await world.login(shared, "user-a");
    world.practice(shared, "ord", 10, "t11-a");
    await world.settle(shared);
    const cloudA = world.cloud("user-a", HISTORY);
    expect(answered(cloudA)).toBe(10);

    // Sessionen har gått ut: appen startar som gäst utan någon utloggning.
    shared.userId = null;
    await world.openApp(shared);

    await world.login(shared, "user-b");
    expect(answered(world.cloud("user-b", HISTORY))).toBe(0);
    expect(xpOf(world.cloud("user-b", GAMIFICATION)).xp).toBe(0);

    await world.logout(shared);
    await world.login(shared, "user-a");
    expect(answered(shared.storage.getItem(HISTORY))).toBe(10);
  });

  it("T12: gick sessionen ut visas inte kontots övning i gästläget, men den kommer tillbaka", async () => {
    const world = new World(hoisted, START);
    const phone = world.device("familjens telefon");
    await world.openApp(phone);
    await world.login(phone, UID);
    world.practice(phone, "ord", 10, "t12");
    await world.settle(phone);

    phone.userId = null;
    await world.openApp(phone);
    expect(phone.storage.getItem(HISTORY)).toBeNull();
    expect(phone.mods.engine.getGamificationState().xp).toBe(0);
    expect(phone.storage.getItem("hp-lift-session-expired-v1")).toBe("1");

    await world.login(phone, UID);
    expect(answered(phone.storage.getItem(HISTORY))).toBe(10);
    expect(answered(world.cloud(UID, HISTORY))).toBe(10);
    expect(phone.storage.getItem("hp-lift-session-expired-v1")).toBeNull();
  });

  it("T13: utan nät går sessionen inte att förnya, och då är kontots övning kvar", async () => {
    const world = new World(hoisted, START);
    const phone = world.device("telefon");
    await world.openApp(phone);
    await world.login(phone, UID);
    world.practice(phone, "ord", 10, "t13");
    await world.settle(phone);

    // Supabase behåller sessionen i lagringen men svarar att ingen är inloggad.
    phone.storage.setItem("hp-lift-auth", "{}");
    phone.userId = null;
    await world.openApp(phone);
    expect(answered(phone.storage.getItem(HISTORY))).toBe(10);
    world.practice(phone, "mek", 5, "t13-offline");

    await world.login(phone, UID);
    expect(answered(phone.storage.getItem(HISTORY))).toBe(15);
    expect(answered(world.cloud(UID, HISTORY))).toBe(15);
  });

  it("T14: är lagringen nästan full försvinner inte osynkad övning vid utloggning", async () => {
    const world = new World(hoisted, START);
    const phone = world.device("full telefon");
    await world.openApp(phone);
    await world.login(phone, UID);
    world.server.offline = true;
    world.practice(phone, "ord", 10, "t14");
    await world.settle(phone);
    // Kopian får inte plats bredvid originalet.
    phone.storage.limitTo(Math.round(phone.storage.size() * 1.5));

    await world.logout(phone);
    expect(phone.storage.getItem(HISTORY)).toBeNull();
    world.server.offline = false;
    await world.login(phone, UID);
    expect(answered(phone.storage.getItem(HISTORY))).toBe(10);
  });

  it("T15: får inte hela kopian plats läggs det osynkade undan och resten hämtas från molnet", async () => {
    const world = new World(hoisted, START);
    const phone = world.device("nästan full telefon");
    await world.openApp(phone);
    await world.login(phone, UID);
    phone.storage.setItem("hp-reading-done-v1", JSON.stringify("x".repeat(20_000)));
    phone.mods.sync.storageSet("hp-reading-done-v1", JSON.stringify("x".repeat(20_000)));
    await world.settle(phone);
    world.server.offline = true;
    phone.mods.sync.storageSet(PRACTICE_MODE, JSON.stringify({ timeLimit: "normal", reveal: "after" }));
    await world.settle(phone);
    phone.storage.limitTo(15_000);

    await world.logout(phone);
    world.server.offline = false;
    phone.storage.limitTo(Infinity);
    await world.login(phone, UID);
    expect(phone.storage.getItem(PRACTICE_MODE)).toContain("normal");
    expect(phone.storage.getItem("hp-reading-done-v1")).toHaveLength(20_002);
  });

  it("T16: synken laddar inte om medan ett pass pågår, och inget skrivs över", async () => {
    const world = new World(hoisted, START);
    const laptop = world.device("dator");
    await world.openApp(laptop);
    await world.login(laptop, UID);
    world.practice(laptop, "ord", 10, "t16-dator");
    await world.settle(laptop);
    const before = xpOf(world.cloud(UID, GAMIFICATION)).questionsAnswered;

    const phone = world.device("telefon");
    phone.userId = UID;
    await world.boot(phone);
    const release = phone.mods.sync.holdReload();
    phone.mods.sync.onAuthChanged(UID);
    for (let i = 0; i < 20; i++) await vi.advanceTimersByTimeAsync(250);
    expect(phone.win.reloadRequested).toBe(false);
    world.practice(phone, "mek", 5, "t16-telefon");
    release();
    expect(phone.win.reloadRequested).toBe(true);
    await world.settle(phone);

    expect(answered(world.cloud(UID, HISTORY))).toBe(15);
    expect(xpOf(world.cloud(UID, GAMIFICATION)).questionsAnswered).toBe(before + 5);
  });

  it("T17: loggas man ut mitt i ett pass sparas resultatet på kontot, inte hos gästen", async () => {
    const world = new World(hoisted, START);
    const phone = world.device("telefon");
    await world.openApp(phone);
    await world.login(phone, UID);
    const release = phone.mods.sync.holdReload();
    phone.userId = null;
    phone.mods.sync.onAuthChanged(null);
    expect(phone.win.reloadRequested).toBe(false);
    world.practice(phone, "ord", 10, "t17");
    release();
    await world.settle(phone);
    expect(phone.storage.getItem(HISTORY)).toBeNull();

    await world.login(phone, UID);
    expect(answered(world.cloud(UID, HISTORY))).toBe(10);
  });

  it("T18: loggar man in igen på samma konto nollställs inte XP när man svarar på nästa fråga", async () => {
    const phone = world.device("telefon");
    await world.openApp(phone);
    await world.login(phone, UID);
    world.practice(phone, "ord", 10, "t18");
    await world.settle(phone);
    const before = xpOf(world.cloud(UID, GAMIFICATION));

    await world.logout(phone);
    await world.login(phone, UID);
    phone.mods.engine.recordEvent({ type: "question", correct: true });
    await world.settle(phone);

    const after = xpOf(world.cloud(UID, GAMIFICATION));
    expect(after.questionsAnswered).toBe(before.questionsAnswered + 1);
    expect(after.xp).toBeGreaterThan(before.xp);
  });

  it("T19: byts kontot i iOS-appen, där modulerna inte laddas om, hämtas det nya kontots övning", async () => {
    const other = world.device("dator");
    await world.openApp(other);
    await world.login(other, "user-b");
    world.practice(other, "ord", 7, "t19-b");
    await world.settle(other);

    const phone = world.device("telefon");
    await world.openApp(phone);
    await world.login(phone, "user-a");
    world.practice(phone, "mek", 10, "t19-a");
    await world.settle(phone);
    // Sessionen gick inte att förnya utan nät, så kontots data ligger kvar.
    phone.storage.setItem("hp-lift-auth", "{}");
    phone.userId = null;
    await world.openApp(phone);

    phone.userId = "user-b";
    phone.mods.sync.onAuthChanged("user-b");
    for (let round = 0; round < 40; round++) {
      await vi.advanceTimersByTimeAsync(250);
      if (!phone.win.reloadRequested) continue;
      // Appens omladdning bygger bara om skärmarna.
      phone.win.reloadRequested = false;
      phone.mods.sync.onAuthChanged("user-b");
    }

    expect(answered(phone.storage.getItem(HISTORY))).toBe(7);
    expect(phone.mods.engine.getGamificationState().stats.questionsAnswered).toBe(7);
    expect(answered(world.cloud("user-b", HISTORY))).toBe(7);
  });
});

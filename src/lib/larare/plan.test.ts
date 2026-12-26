import { describe, expect, it } from "vitest";
import { mergeValues } from "@/lib/sync/merge";
import { SYNCED_KEYS } from "@/lib/sync/storage-sync";
import { buildLearnerContext } from "./context";
import { parseToolCall } from "./conversation";
import type { Lesson } from "./lessons";
import {
  calendarText, createPlan, keepPlan, lessonFinishesPass, mergePlans, parsePlan, parsePlanInput, PLAN_KEY, planDateError,
  reviewReason, rollForward, setPass, summarizePlan, type PlanBasis, type StudyPlan,
} from "./plan";
import { validateLarareRequest } from "./request";
import type { StudieplanInput } from "./types";

// 2026-12-28 är en måndag.
const MON = "2026-12-28";
const pass = (datum: string, titel = datum) => ({
  datum, delprov: "NOG" as const, typ: "ovning" as const, titel, minuter: 30, varfor: "Låg andel rätt.",
});
const input = (dates: string[], over: Partial<StudieplanInput> = {}): StudieplanInput => ({
  mal: "Klara 1,5", provdatum: "2027-04-10", tillganglighet: "mån, ons, 30 min", pass: dates.map((d) => pass(d)), senare: [], ...over,
});
const basis: PlanBasis = { poang: "1/1", ovning: { NOG: { procent: 50, antal: 20 } } };
const make = (dates: string[], over: Partial<StudieplanInput> = {}): StudyPlan =>
  createPlan(input(dates, over), null, basis, { id: "p", today: MON, now: "2026-12-28T08:00:00.000Z" });
const dates = (p: StudyPlan) => p.pass.map((x) => x.datum);

describe("Sherpans förslag", () => {
  it("sorterar passen och nekar trasiga förslag", () => {
    const ok = parsePlanInput(input(["2026-12-30", MON]));
    expect("error" in ok ? null : ok.pass.map((p) => p.datum)).toEqual([MON, "2026-12-30"]);
    expect(parsePlanInput(input([]))).toHaveProperty("error");
    expect(parsePlanInput(input(["2026-02-30"]))).toHaveProperty("error");
    expect(parsePlanInput(input([MON], { provdatum: "2026-12-01" }))).toHaveProperty("error");
    expect(parsePlanInput({ ...input([MON]), pass: [{ ...pass(MON), delprov: "NO" }] })).toHaveProperty("error");
    expect(parseToolCall({ type: "tool_use", id: "1", name: "studieplan", input: {} })).toHaveProperty("error");
  });

  it("nekar datum i det förflutna och för långt fram, men bara när förslaget kommer", () => {
    expect(planDateError(input([MON]), MON)).toBeNull();
    expect(planDateError(input(["2026-12-27"]), MON)).toContain("I dag är det 2026-12-28");
    expect(planDateError(input(["2027-01-12"]), MON)).not.toBeNull();
  });

  it("servern godkänner läget planering", () => {
    expect(validateLarareRequest({ mode: "planering", context: "", messages: [{ role: "user", content: "Hej" }] }).ok).toBe(true);
  });
});

describe("missade pass", () => {
  it("flyttas fram i ordning utan att en dag får fler pass", () => {
    const plan = make([MON, "2026-12-30", "2027-01-04"]);
    const rolled = rollForward(plan, "2026-12-29");
    expect(dates(rolled)).toEqual(["2026-12-30", "2027-01-04", "2027-01-06"]);
    expect(rolled.pass.map((p) => p.titel)).toEqual([MON, "2026-12-30", "2027-01-04"]);
    expect(rolled.pass.map((p) => Boolean(p.flyttad))).toEqual([true, false, false]);
  });

  it("rör inte gjorda pass, dagens pass eller en plan utan missar", () => {
    const plan = setPass(make([MON, "2026-12-30"]), "p-0", { klar: MON }, "2026-12-28T10:00:00.000Z");
    expect(rollForward(plan, "2026-12-30")).toBe(plan);
  });

  it("klarar en lång paus och släpper pass som inte hinns före provet", () => {
    const rolled = rollForward(make([MON, "2026-12-30"], { provdatum: "2027-01-19" }), "2027-01-15");
    expect(dates(rolled)).toEqual(["2027-01-18"]);
  });
});

describe("att bocka av", () => {
  const lesson = (over: Partial<Lesson>) =>
    ({ mode: "lektion", plan: null, answers: {}, picked: {}, messages: [], ...over }) as unknown as Lesson;
  const a = { index: 0, text: "", sakerhet: 50 };
  it("en lektion är klar när alla steg är det", () => {
    const steg = (n: number) => lesson({ plan: { mal: "", steg: ["a", "b"], aktuellt_steg: n } });
    expect(lessonFinishesPass(steg(1), pass(MON))).toBe(false);
    expect(lessonFinishesPass(steg(2), pass(MON))).toBe(true);
    expect(lessonFinishesPass(lesson({}), pass(MON))).toBe(false);
  });
  it("en övning är klar efter tillräckligt många besvarade bankfrågor", () => {
    const ids = ["1", "2", "3", "4", "5", "6"];
    const picked = Object.fromEntries(ids.map((i) => [i, `q${i}`]));
    const answered = (n: number) => lesson({ mode: "ovning", picked, answers: Object.fromEntries(ids.slice(0, n).map((i) => [i, a])) });
    expect(lessonFinishesPass(answered(5), pass(MON))).toBe(false);
    expect(lessonFinishesPass(answered(6), pass(MON))).toBe(true);
  });
});

describe("när planen bör ses över", () => {
  const plan = make([MON, "2026-12-30"]);
  it("vid ny vecka, nya resultat, ändrad andel rätt och när passen är slut", () => {
    expect(reviewReason(plan, MON, basis)).toBeNull();
    expect(reviewReason(plan, "2027-01-04", basis)?.text).toContain("ny vecka");
    expect(reviewReason(plan, MON, { ...basis, poang: "2/1" })?.text).toContain("HP-resultat");
    expect(reviewReason(plan, MON, { ...basis, ovning: { NOG: { procent: 70, antal: 40 } } })?.text).toContain("NOG");
    expect(reviewReason(plan, MON, { ...basis, ovning: { NOG: { procent: 70, antal: 25 } } })).toBeNull();
    expect(reviewReason({ ...plan, pass: [] }, MON, basis)?.slut).toBe(true);
  });
  it("tystnar när eleven behåller planen", () => {
    const now = { ...basis, poang: "2/1" };
    expect(reviewReason(keepPlan(plan, now, "2027-01-04", "x"), "2027-01-04", now)).toBeNull();
  });
});

describe("ny plan, lagring och synk", () => {
  it("behåller nyligen gjorda pass men inte gamla ogjorda", () => {
    const old = setPass(make([MON, "2026-12-30"]), "p-0", { klar: MON }, "2026-12-28T10:00:00.000Z");
    const next = createPlan(input(["2027-01-04"]), old, basis, { id: "n", today: "2027-01-02", now: "2027-01-02T08:00:00.000Z" });
    expect(next.pass.map((p) => p.id)).toEqual(["p-0", "n-0"]);
  });

  it("läser tillbaka det som sparades och nekar skräp", () => {
    const plan = make([MON]);
    expect(parsePlan(JSON.parse(JSON.stringify(plan)))).toEqual(plan);
    for (const bad of [null, [], {}, { ...plan, underlag: null }, { ...plan, provdatum: "snart" }]) expect(parsePlan(bad)).toBeNull();
  });

  it("pass som bockats av på var sin enhet blir båda klara", () => {
    const plan = make([MON, "2026-12-30"]);
    const a = setPass(plan, "p-0", { klar: MON }, "2026-12-28T10:00:00.000Z");
    const b = setPass(plan, "p-1", { klar: MON }, "2026-12-28T11:00:00.000Z");
    for (const m of [mergePlans(a, b), mergePlans(b, a)]) expect(m?.pass.every((p) => p.klar)).toBe(true);
    const merged = mergeValues(PLAN_KEY, { known: false }, JSON.stringify(a), JSON.stringify(b));
    expect(parsePlan(JSON.parse(merged))?.pass.every((p) => p.klar)).toBe(true);
    expect(SYNCED_KEYS).toContain(PLAN_KEY);
  });

  it("den nyaste planen vinner när de är olika", () => {
    const newer = createPlan(input([MON]), null, basis, { id: "q", today: MON, now: "2026-12-29T08:00:00.000Z" });
    expect(mergePlans(make([MON]), newer)?.id).toBe("q");
    expect(mergePlans(null, newer)?.id).toBe("q");
  });
});

describe("underlaget", () => {
  it("ger Sherpan datum med veckodag, provdatum och planen", () => {
    const calendar = calendarText(MON, "2027-04-10");
    expect(calendar).toContain("I dag är det måndag 2026-12-28");
    expect(calendar).toContain("onsdag 2026-12-30");
    expect(calendar).toContain("103 dagar kvar");
    const text = buildLearnerContext({ profile: null, history: [], srs: {}, knowledge: {}, plan: summarizePlan(make([MON])), calendar });
    expect(text).toContain("## Studieplan");
    expect(text).toContain("Klara 1,5");
  });
});

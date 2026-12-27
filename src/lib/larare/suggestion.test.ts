import { describe, expect, it } from "vitest";
import type { HistoryEvent } from "@/lib/progress-history";
import type { KnowledgeItem } from "./knowledge";
import type { Lesson } from "./lessons";
import type { PlanPass, StudyPlan } from "./plan";
import { suggestNext } from "./suggestion";

const NOW = Date.parse("2026-12-27T12:00:00Z");
const nothing = { lessons: [], plan: null, knowledge: {}, history: [], profile: null, today: "2026-12-27", now: NOW };

const quiz = (kind: string, correct: number, total: number): HistoryEvent => ({
  type: "quiz", at: "2026-12-20T10:00:00Z", source: "free", kinds: [kind], correct, total, estimatedNorm: 1, perKind: { [kind]: { correct, total } },
});
const lesson = (updatedAt: string, first = "Hej"): Lesson => ({
  id: "l1", mode: "lektion", title: "Bråk", context: "", plan: null, answers: {}, picked: {}, pending: {}, createdAt: updatedAt, updatedAt,
  messages: [
    { role: "user", content: first },
    { role: "assistant", content: [{ type: "tool_use", id: "q", name: "ovningsfraga", input: { delprov: "XYZ", anledning: "" } }] },
  ],
});
const wrong: KnowledgeItem = { id: "k", delprov: "XYZ", pastaende: "Procentenheter är inte procent", status: "missuppfattning", belagg: "", updatedAt: "2026-12-26T10:00:00Z" };
const plan = (datum: string, klar: string | null = null) =>
  ({ pass: [{ id: "p", datum, klar, delprov: "LAS", typ: "ovning", titel: "Läs en text", minuter: 30, varfor: "", andrad: "" } satisfies PlanPass] }) as unknown as StudyPlan;

describe("Sherpans förslag", () => {
  it("en ny elev får ta reda på nivån", () => {
    expect(suggestNext(nothing)).toMatchObject({ typ: "ny", mode: "lektion", delprov: null, titel: "Ta reda på var du står" });
  });

  it("det inmatade resultatet används tills eleven har övat", () => {
    const profile = { focusIds: ["NOG" as const] };
    expect(suggestNext({ ...nothing, profile })).toMatchObject({ delprov: "NOG" });
    expect(suggestNext({ ...nothing, profile, history: [quiz("ord", 4, 10), quiz("xyz", 9, 10)] })).toMatchObject({ mode: "ovning", delprov: "ORD" });
  });

  it("för få svar räknas inte, och ett starkt delprov kallas inte svagt", () => {
    expect(suggestNext({ ...nothing, history: [quiz("ord", 0, 9)] })).toMatchObject({ delprov: null });
    expect(suggestNext({ ...nothing, history: [quiz("ord", 9, 10)] })).toMatchObject({ titel: "Hitta nästa sak att bli bättre på" });
  });

  it("dagens pass går före svagheter, men inte ett pass som är gjort eller kommer senare", () => {
    const history = [quiz("ord", 4, 10)];
    expect(suggestNext({ ...nothing, history, plan: plan("2026-12-27") })).toMatchObject({ typ: "pass", titel: "Läs en text" });
    expect(suggestNext({ ...nothing, history, plan: plan("2026-12-28") }).typ).toBe("ny");
    expect(suggestNext({ ...nothing, history, plan: plan("2026-12-27", "2026-12-27") }).typ).toBe("ny");
  });

  it("en pausad lektion går först i tre dagar", () => {
    expect(suggestNext({ ...nothing, lessons: [lesson("2026-12-26T10:00:00Z")], plan: plan("2026-12-27") })).toMatchObject({ typ: "fortsatt", lessonId: "l1" });
    expect(suggestNext({ ...nothing, lessons: [lesson("2026-12-20T10:00:00Z")] }).typ).toBe("ny");
  });

  it("en missuppfattning föreslås tills den har fått en lektion", () => {
    const knowledge = { k: wrong };
    expect(suggestNext({ ...nothing, knowledge })).toMatchObject({ delprov: "XYZ", topic: wrong.pastaende });
    const taught = lesson("2026-12-20T10:00:00Z", `XYZ: ${wrong.pastaende}`);
    expect(suggestNext({ ...nothing, knowledge, lessons: [taught] })).toMatchObject({ delprov: null });
  });
});

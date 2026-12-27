import { describe, expect, it } from "vitest";
import { explanationParts, questionFingerprint, solutionSections, splitProblem, stripMarkers } from "@/lib/explanation";
import type { ChoiceQuestion } from "@/lib/practice-types";
import bank from "../../generated/bank.json";
import split from "../../generated/explanations.json";
import { partsOf } from "./explanations";

const questions = bank.questions as ChoiceQuestion[];
const entries = Object.entries(split as Record<string, { fp: string; text: string }>);
const squash = (text: string) => text.replace(/\s/g, "");

describe("förklaringarna i appens bank", () => {
  it("varje indelning hör till sin fråga, ordagrant och utan koppling till rätt svar", () => {
    expect(entries.length).toBeGreaterThan(0);
    for (const [id, entry] of entries) {
      const q = questions.find((x) => x.id === id)!;
      expect([id, splitProblem(q, entry.text)]).toEqual([id, null]);
      expect([id, entry.fp]).toEqual([id, questionFingerprint(q)]);
      expect(stripMarkers(entry.text)).toBe(q.explain);
    }
  });

  it("inga ord försvinner för någon fråga, med eller utan indelning", () => {
    for (const q of questions) {
      expect(squash(partsOf(q).map((p) => p.text).join(""))).toBe(squash(q.explain));
    }
  });

  it("NOG får ett avsnitt för vart och ett av påståendena, och brickan säger samma sak som facit", () => {
    for (const q of questions.filter((x) => x.kind === "nog")) {
      for (const parts of [partsOf(q), explanationParts(q, undefined)]) {
        const sections = solutionSections("nog", parts.filter((p) => p.role !== "wrong"));
        const of = (n: number) => sections.filter((s) => s.title === `Påstående (${n})`);
        expect([q.id, of(1).length, of(2).length]).toEqual([q.id, 1, 1]);
        // A: bara (1). B: bara (2). C: tillsammans. D: var för sig. E: inget.
        const first = [true, false, false, true, false][q.correctIndex];
        const second = [false, true, false, true, false][q.correctIndex];
        expect([q.id, of(1)[0].enough ?? first, of(2)[0].enough ?? second]).toEqual([q.id, first, second]);
      }
    }
  });
});

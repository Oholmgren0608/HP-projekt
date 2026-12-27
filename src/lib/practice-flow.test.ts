import { describe, expect, it } from "vitest";
import { answersOnLeave, primaryLabel, sessionSeconds } from "./practice-flow";

describe("övningspassets flöde", () => {
  it("lämnar inte in ett svar som eleven inte har tryckt Svara på", () => {
    const answers = { a: 1 };
    expect(answersOnLeave(answers, "b", 2, false)).toBe(answers);
    expect(answersOnLeave(answers, "b", 2, true)).toEqual({ a: 1, b: 2 });
    expect(answersOnLeave(answers, "b", null, true)).toBe(answers);
  });

  it("säger Svara även på sista frågan tills den är rättad", () => {
    expect(primaryLabel({ isLast: true, immediate: true, graded: false })).toBe("Svara");
    expect(primaryLabel({ isLast: true, immediate: true, graded: true })).toBe("Visa resultat");
    expect(primaryLabel({ isLast: false, immediate: true, graded: true })).toBe("Nästa fråga");
    expect(primaryLabel({ isLast: true, immediate: false, graded: false })).toBe("Visa resultat");
  });

  it("visar den verkliga tiden även när klockan inte har tickat (pass med tidsgräns)", () => {
    const start = 1_000_000;
    expect(sessionSeconds(start, start, start + 83_500)).toBe(83);
    expect(sessionSeconds(start, start + 5_000, null)).toBe(5);
  });
});

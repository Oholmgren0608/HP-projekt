import { describe, expect, it } from "vitest";
import { answersOnLeave, primaryLabel, Stopwatch } from "./practice-flow";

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

  it("räknar inte tiden medan rättningen läses", () => {
    const watch = new Stopwatch();
    expect(watch.read(500)).toBe(0);
    watch.start(1_000);
    watch.pause(31_000);
    expect(watch.read(500_000)).toBe(30_000);
    watch.start(500_000);
    expect(watch.read(512_500)).toBe(42_500);
  });

  it("tappar ingen tid om timern startas två gånger", () => {
    const watch = new Stopwatch();
    watch.start(1_000);
    watch.start(5_000);
    expect(watch.read(11_000)).toBe(10_000);
  });
});

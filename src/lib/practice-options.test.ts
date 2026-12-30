import { describe, expect, it } from "vitest";
import { chosenCount, questionCounts } from "./practice-options";

describe("antal frågor i en övning", () => {
  it("går upp till 50 frågor när banken räcker", () => {
    expect(questionCounts(false, 163)).toEqual([5, 10, 15, 20, 30, 40, 50]);
  });

  it("erbjuder aldrig fler frågor än banken har", () => {
    expect(questionCounts(false, 34)).toEqual([5, 10, 15, 20, 30]);
    expect(questionCounts(false, 3)).toEqual([3]);
    expect(questionCounts(false, 0)).toEqual([]);
  });

  it("håller läsdelproven på högst fem frågor", () => {
    expect(questionCounts(true, 200)).toEqual([1, 2, 3, 4, 5]);
  });

  it("tar det största antalet som går när det önskade saknas", () => {
    expect(chosenCount([5, 10, 15], 10)).toBe(10);
    expect(chosenCount([1, 2, 3, 4, 5], 10)).toBe(5);
    expect(chosenCount([], 10)).toBe(0);
  });
});

import { describe, expect, it } from "vitest";
import { buildScoreProfile, priorityFromPercent } from "./score-profile";
import { DEFAULT_SCORES } from "./hp-scores";

describe("buildScoreProfile", () => {
  it("ger prioriteringar per delprov utan någon veckoplan", () => {
    const profile = buildScoreProfile(DEFAULT_SCORES);
    expect(profile.focusIds).toHaveLength(3);
    expect(profile.delprovScores).toHaveLength(8);
    expect(profile).not.toHaveProperty("weeklyPlans");
    expect(profile).not.toHaveProperty("dailyTemplate");
  });

  it("lägger fokus på svagaste delprovet", () => {
    const delprov = { ...DEFAULT_SCORES.delprov, NOG: 0 };
    const profile = buildScoreProfile({ ...DEFAULT_SCORES, delprov });
    expect(profile.focusIds[0]).toBe("NOG");
  });
});

describe("priorityFromPercent", () => {
  it("följer gränserna 50, 65 och 80 %", () => {
    expect(priorityFromPercent(49)).toBe("kritiskt");
    expect(priorityFromPercent(50)).toBe("huvudfokus");
    expect(priorityFromPercent(65)).toBe("underhall");
    expect(priorityFromPercent(80)).toBe("styrka");
  });
});

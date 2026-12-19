import { describe, expect, it } from "vitest";
import { MAX_KNOWLEDGE_ITEMS, applyKnowledge, knowledgeId, mergeKnowledge, parseKnowledge, summarizeKnowledge } from "./knowledge";
import { DEFAULT_LARARE_DAILY_LIMIT, larareDailyLimit } from "./limits";

const row = { delprov: "NOG" as const, pastaende: "Båda påståendena kan behövas.", status: "osaker" as const, belagg: "svarade fel" };

describe("kunskapskartan", () => {
  it("samma påstående uppdaterar samma rad", () => {
    let map = applyKnowledge({}, row, "2026-12-01T10:00:00.000Z");
    map = applyKnowledge(map, { ...row, pastaende: "  båda påståendena  kan behövas. ", status: "sitter" }, "2026-12-02T10:00:00.000Z");
    expect(Object.keys(map)).toEqual([knowledgeId("NOG", row.pastaende)]);
    expect(Object.values(map)[0].status).toBe("sitter");
  });

  it("håller kartan under taket och tappar de äldsta raderna", () => {
    let map = {};
    for (let i = 0; i <= MAX_KNOWLEDGE_ITEMS; i++) {
      map = applyKnowledge(map, { ...row, pastaende: `Påstående ${i}` }, new Date(Date.UTC(2026, 0, 1, 0, i)).toISOString());
    }
    expect(Object.keys(map)).toHaveLength(MAX_KNOWLEDGE_ITEMS);
    expect(Object.values(map).some((r) => (r as { pastaende: string }).pastaende === "Påstående 0")).toBe(false);
  });

  it("slår ihop två enheter och tar den nyaste versionen", () => {
    const a = applyKnowledge({}, row, "2026-12-01T10:00:00.000Z");
    const b = applyKnowledge({}, { ...row, status: "sitter" }, "2026-12-03T10:00:00.000Z");
    expect(Object.values(mergeKnowledge(a, b))[0].status).toBe("sitter");
    expect(Object.values(mergeKnowledge(b, a))[0].status).toBe("sitter");
  });

  it("slänger trasiga rader och visar en läsbar sammanfattning", () => {
    expect(parseKnowledge({ x: { id: "x", status: "okänd" } })).toEqual({});
    const map = applyKnowledge({}, row, "2026-12-01T10:00:00.000Z");
    expect(summarizeKnowledge(map)).toContain("[osäker] Båda påståendena kan behövas.");
    expect(summarizeKnowledge({})).toContain("tom");
  });
});

describe("dagligt tak", () => {
  it("använder standardtaket när variabeln saknas eller är ogiltig", () => {
    expect(larareDailyLimit(undefined)).toBe(DEFAULT_LARARE_DAILY_LIMIT);
    expect(larareDailyLimit("")).toBe(DEFAULT_LARARE_DAILY_LIMIT);
    expect(larareDailyLimit("många")).toBe(DEFAULT_LARARE_DAILY_LIMIT);
    expect(larareDailyLimit("-1")).toBe(DEFAULT_LARARE_DAILY_LIMIT);
    expect(larareDailyLimit("25")).toBe(25);
  });
});

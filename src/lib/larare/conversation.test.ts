import { describe, expect, it } from "vitest";
import {
  allAnswered,
  answerText,
  isInvalid,
  latestPlan,
  parseToolCall,
  toolCallsOf,
  toolResultMessage,
} from "./conversation";
import type { StallFragaInput } from "./types";

const fraga: StallFragaInput = {
  syfte: "kontroll",
  fraga: "Vad är 2 + 2?",
  typ: "flerval",
  alternativ: ["3", "4", "5"],
  ratt_index: 1,
  forklaring: "2 + 2 = 4",
};

describe("parseToolCall", () => {
  it("godkänner en korrekt fråga", () => {
    const call = parseToolCall({ type: "tool_use", id: "a", name: "stall_fraga", input: fraga });
    expect(isInvalid(call)).toBe(false);
  });

  it("nekar okända verktyg, okända delprov och index utanför alternativen", () => {
    expect(isInvalid(parseToolCall({ type: "tool_use", id: "a", name: "kor_kod", input: {} }))).toBe(true);
    expect(
      isInvalid(parseToolCall({ type: "tool_use", id: "a", name: "ovningsfraga", input: { delprov: "XXX", anledning: "" } })),
    ).toBe(true);
    expect(
      isInvalid(parseToolCall({ type: "tool_use", id: "a", name: "stall_fraga", input: { ...fraga, ratt_index: 7 } })),
    ).toBe(true);
  });
});

describe("verktygssvar", () => {
  it("skickar alla svar i ett meddelande och först när alla är besvarade", () => {
    const calls = [{ id: "a" }, { id: "b" }];
    expect(allAnswered(calls, { a: { content: "x" } })).toBe(false);
    const results = { a: { content: "x" }, b: { content: "fel", isError: true } };
    expect(allAnswered(calls, results)).toBe(true);
    expect(toolResultMessage(calls, results)).toEqual({
      role: "user",
      content: [
        { type: "tool_result", tool_use_id: "a", content: "x" },
        { type: "tool_result", tool_use_id: "b", content: "fel", is_error: true },
      ],
    });
  });

  it("beskriver elevens svar med säkerhet och rätt/fel", () => {
    expect(answerText(fraga, { text: "4", index: 1, sakerhet: 80 })).toContain("Svaret var rätt.");
    expect(answerText(fraga, { text: "3", index: 0, sakerhet: 90 })).toContain("Rätt svar: 4");
    expect(answerText(fraga, { text: "", index: null, sakerhet: null })).toContain("vet inte");
  });
});

describe("latestPlan", () => {
  it("hittar den senaste lektionsplanen", () => {
    const plan = (n: number) => ({ type: "tool_use" as const, id: `p${n}`, name: "lektionsplan", input: { mal: "m", steg: ["a", "b"], aktuellt_steg: n } });
    const messages = [
      { role: "user" as const, content: "hej" },
      { role: "assistant" as const, content: [plan(0)] },
      { role: "user" as const, content: [{ type: "tool_result" as const, tool_use_id: "p0", content: "ok" }] },
      { role: "assistant" as const, content: [{ type: "text" as const, text: "bra" }, plan(1)] },
    ];
    expect(latestPlan(messages)?.aktuellt_steg).toBe(1);
    expect(toolCallsOf([plan(1)])).toHaveLength(1);
  });
});

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AnswerStrip } from "@/components/larare/answered-question";
import { OpenQuestion } from "@/components/larare/open-question";
import bank from "@/lib/content/fallback-bank.json";
import type { ChoiceQuestion } from "@/lib/practice";
import { CONFIDENCE, confidenceLabel } from "./confidence";
import { cardAnswerId, cardAnswerText, helpText, toolResultMessage } from "./conversation";
import { awaitsAnswer, helpedQuestion } from "./lesson-list";
import type { CardAnswer, Lesson } from "./lessons";
import { lateAnswerText, practiceHelp } from "./practice-pick";
import { validateLarareRequest } from "./request";
import { lessonSteps, outcomeOf } from "./steps";
import type { ContentBlock, LarareMessage, StallFragaInput } from "./types";

const fraga: StallFragaInput = {
  syfte: "kontroll", fraga: "Vad är 2 + 2?", typ: "flerval", alternativ: ["3", "4"], ratt_index: 1, forklaring: "HEMLIG FÖRKLARING",
};
const user = (content: LarareMessage["content"]): LarareMessage => ({ role: "user", content });
const sherpan = (...content: ContentBlock[]): LarareMessage => ({ role: "assistant", content });
const text = (t: string): ContentBlock => ({ type: "text", text: t });
const ask = (id: string): ContentBlock => ({ type: "tool_use", id, name: "stall_fraga", input: fraga });
const plan = (id: string): ContentBlock => ({ type: "tool_use", id, name: "lektionsplan", input: { mal: "m", steg: ["a", "b"], aktuellt_steg: 0 } });
const result = (id: string, content = "svar") => toolResultMessage([{ id }], { [id]: { content } });
const right: CardAnswer = { index: 1, text: "4", sakerhet: 60 };

describe("lektionens steg", () => {
  it("ett nytt steg börjar när eleven svarar eller skriver, inte när appen skickar en plan", () => {
    const messages = [user("Hej"), sherpan(text("Först"), ask("q1")), result("q1"), sherpan(plan("p")), result("p"), sherpan(text("Bra")), user("Fortsätt")];
    expect(lessonSteps({ messages, answers: { q1: right } })).toEqual([
      { start: 0, svar: [] },
      { start: 2, svar: ["q1"] },
      { start: 6, svar: [] },
    ]);
  });

  it("en ledtråd är ett steg utan svar, och svaret efteråt är nästa", () => {
    const messages = [user("Hej"), sherpan(ask("q1")), result("q1", helpText("")), sherpan(text("Räkna på fingrarna."))];
    const helping = { messages, answers: {}, hjalp: { q1: true as const } };
    expect(lessonSteps(helping).at(-1)).toEqual({ start: 2, svar: [] });

    const answered = { ...helping, answers: { q1: right }, messages: [...messages, user(cardAnswerText("q1", "Elevens svar: 4"))] };
    expect(lessonSteps(answered)).toEqual([{ start: 0, svar: [] }, { start: 2, svar: [] }, { start: 4, svar: ["q1"] }]);
  });
});

describe("hjälp innan eleven svarar", () => {
  const messages = [user("Hej"), sherpan(ask("q1")), result("q1", helpText("")), sherpan(text("Ledtråd"))];
  const lesson: Pick<Lesson, "messages" | "answers" | "hjalp"> = { messages, answers: {}, hjalp: { q1: true } };

  it("frågan går att svara på tills eleven har svarat eller Sherpan har ställt en ny", () => {
    expect(helpedQuestion(lesson)?.id).toBe("q1");
    expect(awaitsAnswer({ ...lesson, pending: {} })).toBe(true);
    expect(awaitsAnswer({ ...lesson, pending: {}, answers: { q1: right } })).toBe(false);
    expect(helpedQuestion({ ...lesson, answers: { q1: right } })).toBeNull();
    expect(helpedQuestion({ ...lesson, hjalp: undefined })).toBeNull();
    expect(helpedQuestion({ ...lesson, messages: [...messages, user("ok"), sherpan(ask("q2"))] })).toBeNull();
    // Elevens följdfråga stänger den inte.
    expect(helpedQuestion({ ...lesson, messages: [...messages, user("Hur då?"), sherpan(text("Så här"))] })?.id).toBe("q1");
  });

  it("går inte att svara på när ledtråden inte kom fram, så att samtalet inte får två elevmeddelanden i rad", () => {
    expect(helpedQuestion({ ...lesson, messages: messages.slice(0, 3) })).toBeNull();
    expect(helpedQuestion({ ...lesson, messages: [...messages, user("Hur då?")] })).toBeNull();
  });

  it("servern godkänner samtalet med ledtråden och svaret", () => {
    const sent = [...messages, user(cardAnswerText("q1", "Elevens svar: 4"))];
    expect(validateLarareRequest({ mode: "lektion", context: "", messages: sent }).ok).toBe(true);
  });

  it("bara appens svar på ett kort göms, inte det eleven skriver", () => {
    expect(cardAnswerId(user(cardAnswerText("toolu_01", "Elevens svar: 4")))).toBe("toolu_01");
    expect(cardAnswerId(user("Svar på fråga 1 är 4"))).toBeNull();
    expect(cardAnswerId(sherpan(text(cardAnswerText("q1", "x"))))).toBeNull();
  });

  it("Sherpan får facit men uppmanas att inte avslöja det", () => {
    const q = (bank.questions as ChoiceQuestion[]).find((x) => x.kind === "nog")!;
    const { content } = practiceHelp(q, "Vad betyder (1)?");
    expect(content).toContain("eleven inte har sett");
    expect(content).toContain("avslöja inte svaret");
    expect(content).toContain("frågar: Vad betyder (1)?");
    expect(lateAnswerText(q, { index: q.correctIndex, sakerhet: 60 })).toContain("Rätt.");
  });
});

describe("frågekortet", () => {
  const card = (helped: boolean, syfte: StallFragaInput["syfte"] = "kontroll") =>
    renderToStaticMarkup(
      createElement(OpenQuestion, {
        call: { id: "q1", name: "stall_fraga", input: { ...fraga, syfte } }, pickedId: undefined, left: 1, bankReady: true, helped, onAnswer: () => {}, onHelp: () => {},
      }),
    );

  it("röjer varken rätt svar eller förklaringen", () => {
    expect(card(false) + card(true)).not.toMatch(/HEMLIG|success/);
  });

  it("erbjuder hjälp först och svaret efter ledtråden", () => {
    expect(card(false)).toContain("Vet inte, hjälp mig");
    expect(card(true)).toContain("Visa svaret");
    // När Sherpan kartlägger är "vet inte" i sig ett svar.
    expect(card(false, "kartlaggning")).toContain(">Vet inte<");
  });

  it("nästa steg börjar med hur det gick", () => {
    const strip = (answer: CardAnswer) =>
      renderToStaticMarkup(createElement(AnswerStrip, { call: { id: "q1", name: "stall_fraga", input: fraga }, pickedId: undefined, answer }));
    expect(strip(right)).toContain("Rätt!");
    expect(strip({ index: 0, text: "3", sakerhet: 90 })).toMatch(/Inte riktigt.*Rätt svar: .*4/);
    expect(strip({ index: null, text: "", sakerhet: null })).toContain("Du visste inte");
  });

  it("utan facit sägs varken rätt eller fel", () => {
    expect(outcomeOf({ index: 0, text: "x", sakerhet: 60 }, null)).toBe("svarat");
    expect(outcomeOf({ index: null, text: "fritt", sakerhet: 60 }, 1)).toBe("svarat");
  });

  it("äldre svar från reglaget får ett av orden", () => {
    for (const c of CONFIDENCE) expect(confidenceLabel(c.value)).toBe(c.label);
    expect([0, 50, 100].map(confidenceLabel)).toEqual(["Gissar", "Tror det", "Säker"]);
  });
});

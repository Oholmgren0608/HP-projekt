import { createElement, type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LessonsPanel } from "@/components/larare/lessons-panel";
import { PracticeCard } from "@/components/larare/practice-card";
import { QuestionDock } from "@/components/larare/question-dock";
import type { ChoiceQuestion } from "@/lib/practice";
import { answerText } from "./conversation";
import { filterLessons, lessonAge, openQuestions } from "./lesson-list";
import type { Lesson } from "./lessons";
import { practiceResult } from "./practice-pick";
import type { ContentBlock, StallFragaInput } from "./types";

const fraga: StallFragaInput = {
  syfte: "gissa",
  fraga: "Vad är 2 + 2?",
  typ: "flerval",
  alternativ: ["3", "4"],
  ratt_index: 1,
  forklaring: "",
};
const ask = (id: string): ContentBlock => ({ type: "tool_use", id, name: "stall_fraga", input: fraga });
const lesson = (over: Partial<Lesson>): Lesson => ({
  id: "a",
  mode: "lektion",
  title: "Räta linjen",
  context: "",
  messages: [{ role: "user", content: "Hej" }],
  plan: null,
  answers: {},
  picked: {},
  pending: {},
  createdAt: "2026-12-25T10:00:00Z",
  updatedAt: "2026-12-25T10:00:00Z",
  ...over,
});

describe("lektionslistan", () => {
  it("hittar frågorna som väntar, i ordning, och släpper de besvarade", () => {
    const messages = [{ role: "user" as const, content: "Hej" }, { role: "assistant" as const, content: [ask("1"), ask("2")] }];
    expect(openQuestions(lesson({ messages })).map((c) => c.id)).toEqual(["1", "2"]);
    expect(openQuestions(lesson({ messages, pending: { 1: { content: "svar" } } })).map((c) => c.id)).toEqual(["2"]);
    expect(openQuestions(lesson({}))).toEqual([]);
  });

  it("räknar inte trasiga frågor som väntande", () => {
    const broken: ContentBlock = { type: "tool_use", id: "x", name: "stall_fraga", input: { fraga: "" } };
    expect(openQuestions(lesson({ messages: [{ role: "assistant", content: [broken] }] }))).toEqual([]);
  });

  it("filtrerar på typ och söker utan skiftläge", () => {
    const all = [lesson({}), lesson({ id: "b", mode: "ovning", title: "ÖVNING: KVA" })];
    expect(filterLessons(all, "ovning", "").map((l) => l.id)).toEqual(["b"]);
    expect(filterLessons(all, "alla", " övning ").map((l) => l.id)).toEqual(["b"]);
    expect(filterLessons(all, "lektion", "kva")).toEqual([]);
  });

  it("skriver tiden kort", () => {
    const now = Date.parse("2026-12-25T12:00:00Z");
    const age = (iso: string) => lessonAge(iso, now);
    expect(age("2026-12-25T11:59:40Z")).toBe("nyss");
    expect(age("2026-12-25T12:00:30Z")).toBe("nyss");
    expect(age("2026-12-25T11:15:00Z")).toBe("45 min sedan");
    expect(age("2026-12-25T09:00:00Z")).toBe("3 h sedan");
    expect(age("2026-12-24T09:00:00Z")).toBe("1 dag sedan");
    expect(age("2026-12-10T09:00:00Z")).toBe("10 dec.");
  });

  it("visar vad som väntar och vilken lektion som är öppen", () => {
    const waiting = lesson({ messages: [{ role: "assistant", content: [ask("1")] }] });
    const noop = () => {};
    const html = renderToStaticMarkup(
      createElement(LessonsPanel, { lessons: [waiting], activeId: "a", now: 0, onNew: noop, onOpen: noop, onDelete: noop }),
    );
    expect(html).toContain("Väntar på ditt svar");
    expect(html).toContain('aria-current="true"');
  });
});

describe("svaret från frågerutan", () => {
  it("tanken följer med till Sherpan, även vid vet inte", () => {
    expect(answerText(fraga, { text: "4", index: 1, sakerhet: 80, tanke: "dubbelt" })).toContain("Så tänkte eleven: dubbelt");
    const unsure = answerText(fraga, { text: "", index: null, sakerhet: null, tanke: "minns inte regeln" });
    expect(unsure).toContain("vet inte");
    expect(unsure).toContain("minns inte regeln");
    expect(answerText(fraga, { text: "4", index: 1, sakerhet: 80 })).not.toContain("tänkte");
  });

  it("frågerutan röjer inte rätt svar, och bankens förklaring syns inte före svaret", () => {
    const question = {
      id: "kva-1",
      kind: "kva",
      prompt: "Vilken kvantitet är störst?",
      options: ["I", "II"],
      correctIndex: 1,
      explain: "HEMLIG FÖRKLARING",
      passage: "Text",
    } as unknown as ChoiceQuestion;
    const card = renderToStaticMarkup(createElement(PracticeCard, { question, anledning: "", answer: undefined }));
    const dockProps = { id: "q", label: "KVA", options: question.options, onAnswer: () => {} } as ComponentProps<typeof QuestionDock>;
    const dock = renderToStaticMarkup(
      createElement(QuestionDock, dockProps, question.prompt),
    );
    expect(card + dock).not.toMatch(/HEMLIG|success-ink/);
    expect(dock).toContain("Vet inte");
    expect(practiceResult(question, { index: 0, sakerhet: 50, tanke: "I är störst" }).content).toContain("Så tänkte eleven: I är störst");
  });
});

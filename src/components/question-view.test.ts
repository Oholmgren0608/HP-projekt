import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import bank from "@/lib/content/fallback-bank.json";
import { AnswerFeedback, type ExplainedQuestion } from "./answer-feedback";
import { ResultScene } from "./fjall/result-scene";
import { MathText } from "./math-text";
import { plainOptions } from "@/lib/question-layout";
import { QuestionView, type ViewedQuestion } from "./question-view";
import { QuizOptions } from "./quiz/quiz-options";

type Question = ViewedQuestion & ExplainedQuestion;
const questions = bank.questions as Question[];
const first = (kind: string, uhr = false) => questions.find((q) => q.kind === kind && (!uhr || (q.id.startsWith("hp-") && q.figureUrl)))!;
const view = (question: Question) => renderToStaticMarkup(createElement(QuestionView, { question }, "SVARSALTERNATIV"));
const order = (html: string, parts: string[]) => parts.map((part) => html.indexOf(part));

describe("frågans uppställning", () => {
  it("KVA: kvantiteterna står i var sin ruta", () => {
    const html = view(first("kva"));
    expect(html).toContain(">Kvantitet I<");
    expect(html).toContain(">Kvantitet II<");
  });

  it("NOG: meningen som alternativen avslutar står direkt ovanför dem", () => {
    const at = order(view(first("nog")), [">(1)<", ">(2)<", "Tillräcklig information för lösningen erhålls", "SVARSALTERNATIV"]);
    expect(at).not.toContain(-1);
    expect(at).toEqual([...at].sort((a, b) => a - b));
  });

  it("NOG: varje enkelt svar har provets egen formulering under sig", () => {
    const nog = questions.filter((q) => q.kind === "nog");
    for (const q of nog) expect(plainOptions("nog", q.options), q.id).toHaveLength(5);
    const plain = plainOptions("nog", nog[0].options);
    for (const correctIndex of [undefined, 0]) {
      const html = renderToStaticMarkup(createElement(QuizOptions, { questionId: "q", options: nog[0].options, plain, selected: null, correctIndex }));
      nog[0].options.forEach((option, i) => expect(html).toContain(`>${plain![i]}</span><span class="block text-sm text-[var(--ink-muted)]">${option}<`));
    }
    expect(plainOptions("kva", first("kva").options)).toBeNull();
    expect(plainOptions("nog", ["något annat", "i (1) men ej i (2)"])).toBeNull();
  });

  it("DTK: frågan står före diagrammet", () => {
    const at = order(view(first("dtk", true)), ["text-lg font-semibold", "<img", "SVARSALTERNATIV"]);
    expect(at).not.toContain(-1);
    expect(at).toEqual([...at].sort((a, b) => a - b));
  });

  it("UHR:s frågor har alltid källan utskriven", () => {
    for (const kind of ["xyz", "kva", "nog", "dtk"]) {
      const uhr = questions.find((q) => q.kind === kind && q.id.startsWith("hp-"))!;
      expect(view(uhr)).toMatch(/Källa: Högskoleprovet .*\(UHR\)/);
    }
  });
});

describe("rättningen", () => {
  const question = first("xyz");
  const feedback = (chosen: number | null) => renderToStaticMarkup(createElement(AnswerFeedback, { question, chosen }));
  const wrong = (question.correctIndex + 1) % question.options.length;
  const letter = (i: number) => String.fromCharCode(65 + i);

  it("skriver ut både det valda och det rätta svaret vid fel", () => {
    const html = feedback(wrong);
    expect(html).toContain(`Du valde ${letter(wrong)}`);
    expect(html).toContain(`Rätt svar är ${letter(question.correctIndex)}`);
    expect(html).toContain('role="status"');
  });

  it("säger inte att man valde fel när man svarade rätt eller inte alls", () => {
    expect(feedback(question.correctIndex)).toContain("Rätt!");
    expect(feedback(question.correctIndex)).not.toContain("Du valde");
    expect(feedback(null)).toContain("Obesvarad");
  });
});

describe("MathText", () => {
  it("ger skärmläsare den ursprungliga texten", () => {
    const html = renderToStaticMarkup(createElement(MathText, null, "Vad är (15 + x)/2 om √(5/9) = x?"));
    expect(html).toContain('aria-label="(15 + x)/2"');
    expect(html).toContain('aria-label="√(5/9)"');
  });
});

describe("resultatet", () => {
  const scene = (correct: number, total: number) => renderToStaticMarkup(createElement(ResultScene, { label: "Resultat", correct, total }));

  it("geten jublar från hälften rätt och hänger aldrig med huvudet", () => {
    expect(scene(5, 10)).toContain('data-pose="cheer"');
    expect(scene(1, 10)).toContain('data-pose="ready"');
    expect(scene(0, 0)).toContain(">0 %<");
  });
});

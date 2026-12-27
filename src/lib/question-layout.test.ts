import { expect, it } from "vitest";
import bank from "@/lib/content/fallback-bank.json";
import { questionLayout } from "./question-layout";

const questions = bank.questions as { id: string; kind: string; passage?: string }[];

it("delar alla KVA- och NOG-frågor i banken utan att ändra ett ord", () => {
  const failed: string[] = [];
  for (const q of questions.filter((x) => x.kind === "kva" || x.kind === "nog")) {
    const layout = questionLayout(q.kind, q.passage);
    const text =
      layout?.kind === "kva"
        ? `${layout.given ? `${layout.given}\n` : ""}Kvantitet I: ${layout.quantities[0]}\nKvantitet II: ${layout.quantities[1]}`
        : layout?.kind === "nog"
          ? `${layout.question}\n(1) ${layout.statements[0]}\n(2) ${layout.statements[1]}`
          : null;
    if (text !== q.passage) failed.push(q.id);
  }
  expect(failed).toEqual([]);
});

it("rör inte andra delprov eller texter som saknar delarna", () => {
  expect(questionLayout("xyz", "x\n(1) a\n(2) b")).toBeNull();
  expect(questionLayout("nog", "Bara en fråga")).toBeNull();
  expect(questionLayout("kva", null)).toBeNull();
});

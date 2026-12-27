import { expect, it } from "vitest";
import type { ChoiceQuestion } from "@/lib/practice-types";
import { excerpt, reviewItems, startFilter } from "./review";

const q = (id: string, more: Partial<ChoiceQuestion> = {}): ChoiceQuestion => ({
  id, kind: "xyz", prompt: `Fråga ${id}`, options: ["a", "b"], correctIndex: 0, explain: "e", ...more,
});
const questions = [q("1"), q("2"), q("3"), q("4")];

it("sorterar passets frågor i fel, obesvarade och alla", () => {
  const answers = { "1": 0, "2": 1, "4": 1 };
  expect(reviewItems(questions, answers, "wrong")).toEqual([1, 3]);
  expect(reviewItems(questions, answers, "unanswered")).toEqual([2]);
  expect(reviewItems(questions, answers, "all")).toEqual([0, 1, 2, 3]);
});

it("börjar med felen, sedan de obesvarade", () => {
  expect(startFilter(questions, { "1": 0, "2": 1 })).toBe("wrong");
  expect(startFilter(questions, { "1": 0 })).toBe("unanswered");
  expect(startFilter(questions, { "1": 0, "2": 0, "3": 0, "4": 0 })).toBe("all");
});

it("visar underlaget när frågetexten är densamma för hela delprovet", () => {
  expect(excerpt(q("5", { kind: "kva", prompt: "Jämför.", passage: "x > 0\nKvantitet I: x" }))).toBe("x > 0 Kvantitet I: x");
  expect(excerpt(q("6", { kind: "las", passage: "Lång text" }))).toBe("Fråga 6");
});

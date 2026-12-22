import { describe, expect, it } from "vitest";
import type { ChoiceQuestion } from "@/lib/practice-types";
import { tallyAnswered } from "./quiz";

const question = (id: string, correctIndex: number) => ({ id, correctIndex }) as ChoiceQuestion;

describe("tallyAnswered", () => {
  it("räknar bara besvarade frågor, även när svaret är det första alternativet", () => {
    const questions = [question("a", 0), question("b", 1), question("c", 2)];
    expect(tallyAnswered(questions, { a: 0, b: 3 })).toEqual({ answered: 2, correct: 1 });
    expect(tallyAnswered(questions, {})).toEqual({ answered: 0, correct: 0 });
  });
});

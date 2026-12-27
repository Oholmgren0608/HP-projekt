import { describe, expect, it } from "vitest";
import { poolReview } from "./pool-review";
import { answerStatus } from "./review";

const item = (id: string, my_chosen: number | null) => ({
  question: { id, kind: "xyz", prompt: "Vad är x?", passage: null, options: ["1", "2", "3", "4"], figure_url: null },
  correct_index: 2,
  explain: "x = 3.",
  my_chosen,
});

describe("poolReview", () => {
  it("skiljer rätt, fel och uteblivna svar", () => {
    const { questions, answers } = poolReview([item("a", 2), item("b", 0), item("c", -1), item("d", null)] as never);
    expect(questions.map((q) => answerStatus(q, answers))).toEqual(["right", "wrong", "unanswered", "unanswered"]);
    expect(questions[0]).toMatchObject({ correctIndex: 2, explain: "x = 3.", passage: undefined, figureUrl: undefined });
  });
});

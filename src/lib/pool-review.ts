import type { ChoiceQuestion } from "@/lib/practice-types";
import type { PoolQuestion } from "@/lib/supabase/client";

type PoolReviewItem = {
  question: PoolQuestion;
  correct_index: number;
  explain: string;
  /** null eller negativt = inget svar i tid. */
  my_chosen: number | null;
};

/** Spelens genomgång från servern i samma form som övningens, så att de visas likadant. */
export function poolReview(items: PoolReviewItem[]): { questions: ChoiceQuestion[]; answers: Record<string, number> } {
  const answers: Record<string, number> = {};
  const questions = items.map(({ question: q, correct_index, explain, my_chosen }) => {
    if (my_chosen !== null && my_chosen >= 0) answers[q.id] = my_chosen;
    return {
      id: q.id,
      kind: q.kind as ChoiceQuestion["kind"],
      prompt: q.prompt,
      passage: q.passage ?? undefined,
      figureUrl: q.figure_url ?? undefined,
      options: Array.isArray(q.options) ? q.options : [],
      correctIndex: correct_index,
      explain,
    };
  });
  return { questions, answers };
}

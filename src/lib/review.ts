import type { ChoiceQuestion } from "@/lib/practice-types";

export type ReviewFilter = "wrong" | "unanswered" | "all";
type Answers = Record<string, number>;

export function answerStatus(q: ChoiceQuestion, answers: Answers): "right" | "wrong" | "unanswered" {
  const chosen = answers[q.id];
  return chosen === undefined ? "unanswered" : chosen === q.correctIndex ? "right" : "wrong";
}

/** Frågornas platser i passet, i ordning. */
export function reviewItems(questions: ChoiceQuestion[], answers: Answers, filter: ReviewFilter): number[] {
  return questions.flatMap((q, i) => (filter === "all" || answerStatus(q, answers) === filter ? [i] : []));
}

/** Felen först, om det finns några. */
export function startFilter(questions: ChoiceQuestion[], answers: Answers): ReviewFilter {
  return (["wrong", "unanswered"] as const).find((f) => reviewItems(questions, answers, f).length > 0) ?? "all";
}

/** Delprov där alla frågor har samma frågetext känns igen på underlaget. */
export function excerpt(q: ChoiceQuestion): string {
  const generic = q.kind === "kva" || q.kind === "nog" || q.kind === "mek";
  return ((generic && q.passage) || q.prompt).replace(/\s+/g, " ").trim();
}

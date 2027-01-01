import { tally, tallyByKind } from "@/lib/quiz";
import { appendQuizResult, type QuizSource } from "@/lib/progress-history";
import { recordMasteryAnswers } from "@/lib/question-mastery";
import { recordMissedQuestions } from "@/lib/error-srs";
import { rememberShownQuestions } from "@/lib/practice";
import type { ChoiceQuestion, PracticeKind } from "@/lib/practice-types";

export type QuizOutcomeOptions = {
  source: string;
  questions: readonly ChoiceQuestion[];
  answers: Record<string, number>;
  /** Active time for the pass, when known. Omitted from history when undefined. */
  durationMs?: number;
  /** Defaults to the unique kinds present in `questions`. */
  kinds?: PracticeKind[];
  /** Record missed questions into SRS error cards. Default true. */
  trackSrs?: boolean;
  /** Update the right-in-a-row streaks behind "bemästrad". Default true. */
  trackMastery?: boolean;
  /** Remember shown question ids per kind. Default true. */
  rememberShown?: boolean;
};

/**
 * Logga ett avslutat quiz i ett enda anrop: övningshistorik + (valfritt)
 * felkort i SRS, serier mot bemästrade frågor och "visade frågor" per delprov.
 */
export function recordQuizOutcome(opts: QuizOutcomeOptions) {
  const {
    source,
    questions,
    answers,
    durationMs,
    kinds = [...new Set(questions.map((q) => q.kind))],
    trackSrs = true,
    trackMastery = true,
    rememberShown = true,
  } = opts;

  const { correct, total } = tally(questions, answers);
  const perKind = tallyByKind(questions, answers);

  appendQuizResult({
    source: source as QuizSource,
    kinds,
    correct,
    total,
    perKind,
    ...(durationMs !== undefined ? { durationMs } : {}),
  });

  if (trackSrs) recordMissedQuestions([...questions], answers);
  if (trackMastery) recordMasteryAnswers([...questions], answers);
  if (rememberShown) rememberShownQuestions([...questions]);
}

/**
 * Ett avbrutet pass: bara besvarade frågor loggas, så obesvarade varken räknas
 * som fel, blir felkort eller markeras som visade. Returnerar false utan svar.
 */
export function recordInterruptedQuiz(opts: QuizOutcomeOptions): boolean {
  const questions = opts.questions.filter((q) => opts.answers[q.id] !== undefined);
  if (questions.length === 0) return false;
  recordQuizOutcome({ ...opts, questions });
  return true;
}

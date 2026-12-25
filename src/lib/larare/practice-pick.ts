import { buildQuiz, type ChoiceQuestion } from "@/lib/practice";
import { recordMissedQuestions } from "@/lib/error-srs";
import { recordMasteryAnswers } from "@/lib/question-mastery";
import { rememberShownQuestions } from "@/lib/practice";
import { sectionToKinds } from "@/lib/section-kinds";
import { uhrSource } from "@/lib/uhr";
import { isFigurePath } from "./figures";
import type { LarareDelprov } from "./types";

/**
 * Övningsfrågor åt läraren. De tas ur samma bank som övningsläget, som redan
 * har spärrat UHR:s verbala frågor (AGENTS.md regel 1), med samma ordning:
 * UHR:s kvantitativa frågor först, osedda före sedda.
 */
export function pickPracticeQuestion(delprov: LarareDelprov, avoidIds: readonly string[]): ChoiceQuestion | null {
  const kind = sectionToKinds(delprov)[0];
  if (!kind || kind === "reflect") return null;
  const [question] = buildQuiz(kind, `larare-${Date.now()}`, 1, avoidIds);
  return question ?? null;
}

/** Sparar svaret som i övningsläget: sedda frågor, behärskning och felkort. */
export function recordPracticeAnswer(question: ChoiceQuestion, answerIndex: number | null): void {
  rememberShownQuestions([question]);
  if (answerIndex === null) return;
  const answers = { [question.id]: answerIndex };
  recordMasteryAnswers([question], answers);
  recordMissedQuestions([question], answers);
}

/** Resultatet till läraren: frågan, elevens svar och bankens förklaring. */
export function practiceResultText(
  question: ChoiceQuestion,
  answer: { index: number | null; sakerhet: number | null; tanke?: string },
): string {
  const letters = "ABCDEFGH";
  const lines = [
    `Fråga (${question.kind.toUpperCase()}, id ${question.id}${uhrSource(question.id) ? `, källa ${uhrSource(question.id)}` : ""}):`,
    question.passage ? `Text: ${question.passage.slice(0, 3000)}` : null,
    question.prompt,
    question.figureUrl ? "(Frågan har en figur. Den följer med som bild.)" : null,
    ...question.options.map((o, i) => `${letters[i]}. ${o}`),
    "",
    answer.index === null
      ? "Eleven valde \"vet inte\"."
      : `Elevens svar: ${letters[answer.index]}. ${answer.index === question.correctIndex ? "Rätt." : `Fel. Rätt svar: ${letters[question.correctIndex]}.`}`,
    answer.sakerhet === null ? null : `Säkerhet: ${answer.sakerhet}/100`,
    answer.tanke ? `Så tänkte eleven: ${answer.tanke}` : null,
    `Bankens förklaring: ${question.explain}`,
  ];
  return lines.filter((l): l is string => l !== null).join("\n");
}

/** Hela svaret till läraren: texten och, om frågan har en, figuren. */
export function practiceResult(
  question: ChoiceQuestion,
  answer: { index: number | null; sakerhet: number | null; tanke?: string },
): { content: string; figur?: string } {
  return {
    content: practiceResultText(question, answer),
    ...(isFigurePath(question.figureUrl) ? { figur: question.figureUrl } : {}),
  };
}

import { buildQuiz, type ChoiceQuestion } from "@/lib/practice";
import { recordMissedQuestions } from "@/lib/error-srs";
import { recordMasteryAnswers } from "@/lib/question-mastery";
import { rememberShownQuestions } from "@/lib/practice";
import { sectionToKinds } from "@/lib/section-kinds";
import { uhrSource } from "@/lib/uhr";
import { helpText } from "./conversation";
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

/**
 * Sparar svaret som i övningsläget: sedda frågor, behärskning och felkort. Rätt
 * svar efter en ledtråd räknas inte mot bemästrad.
 */
export function recordPracticeAnswer(question: ChoiceQuestion, answerIndex: number | null, helped = false): void {
  rememberShownQuestions([question]);
  if (answerIndex === null) return;
  const answers = { [question.id]: answerIndex };
  if (!helped || answerIndex !== question.correctIndex) recordMasteryAnswers([question], answers);
  recordMissedQuestions([question], answers);
}

type Answer = { index: number | null; sakerhet: number | null; tanke?: string };
const letters = "ABCDEFGH";

function answerLines(question: ChoiceQuestion, answer: Answer): (string | null)[] {
  return [
    answer.index === null
      ? "Eleven valde \"vet inte\"."
      : `Elevens svar: ${letters[answer.index]}. ${answer.index === question.correctIndex ? "Rätt." : `Fel. Rätt svar: ${letters[question.correctIndex]}.`}`,
    answer.sakerhet === null ? null : `Säkerhet: ${answer.sakerhet}/100`,
    answer.tanke ? `Så tänkte eleven: ${answer.tanke}` : null,
  ];
}

function questionLines(question: ChoiceQuestion): (string | null)[] {
  return [
    `Fråga (${question.kind.toUpperCase()}, id ${question.id}${uhrSource(question.id) ? `, källa ${uhrSource(question.id)}` : ""}):`,
    question.passage ? `Text: ${question.passage.slice(0, 3000)}` : null,
    question.prompt,
    question.figureUrl ? "(Frågan har en figur. Den följer med som bild.)" : null,
    ...question.options.map((o, i) => `${letters[i]}. ${o}`),
    "",
  ];
}

const join = (lines: (string | null)[]) => lines.filter((l): l is string => l !== null).join("\n");
const figure = (question: ChoiceQuestion) => (isFigurePath(question.figureUrl) ? { figur: question.figureUrl } : {});

/** Resultatet till läraren: frågan, elevens svar och bankens förklaring. */
export function practiceResultText(question: ChoiceQuestion, answer: Answer): string {
  return join([...questionLines(question), ...answerLines(question, answer), `Bankens förklaring: ${question.explain}`]);
}

/** Hela svaret till läraren: texten och, om frågan har en, figuren. */
export function practiceResult(question: ChoiceQuestion, answer: Answer): { content: string; figur?: string } {
  return { content: practiceResultText(question, answer), ...figure(question) };
}

/** Eleven vill ha en ledtråd: läraren får frågan och facit, men ska inte avslöja det. */
export function practiceHelp(question: ChoiceQuestion, text: string): { content: string; figur?: string } {
  const facit = join([
    ...questionLines(question),
    `Rätt svar, som eleven inte har sett: ${letters[question.correctIndex]}.`,
    `Bankens förklaring: ${question.explain}`,
  ]);
  return { content: helpText(text, facit), ...figure(question) };
}

/** Svaret efter en ledtråd. Läraren har redan fått frågan och facit. */
export function lateAnswerText(question: ChoiceQuestion, answer: Answer): string {
  return join(answerLines(question, answer));
}

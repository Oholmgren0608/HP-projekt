import { cardAnswerId, isInteractive, isInvalid, textOf, toolCallsOf } from "./conversation";
import type { CardAnswer, Lesson } from "./lessons";

/**
 * Lektionen i steg: allt från det eleven senast gjorde (svarade, bad om hjälp
 * eller skrev något) till Sherpans nästa fråga. Vyn visar ett steg i taget.
 */
export type LessonStep = {
  /** Index för stegets första meddelande. */
  start: number;
  /** Frågorna som eleven svarade på när steget började. */
  svar: string[];
};

export function lessonSteps({ messages, answers, hjalp }: Pick<Lesson, "messages" | "answers" | "hjalp">): LessonStep[] {
  const steps: LessonStep[] = [];
  messages.forEach((message, i) => {
    if (message.role !== "user") return;
    const late = cardAnswerId(message);
    if (late) {
      steps.push({ start: i, svar: [late] });
      return;
    }
    const before = messages[i - 1]?.content;
    const asked = before && typeof before !== "string" ? toolCallsOf(before).filter((c) => !isInvalid(c) && isInteractive(c)) : [];
    const svar = asked.filter((c) => answers[c.id] && !hjalp?.[c.id]).map((c) => c.id);
    // Resultat som appen skickar själv (en plan som visas, en bild) hör till samma steg.
    if (i === 0 || textOf(message) || svar.length > 0 || asked.some((c) => hjalp?.[c.id])) steps.push({ start: i, svar });
  });
  return steps;
}

export type Outcome = "ratt" | "fel" | "vet-inte" | "svarat";

/** Hur det gick, när det finns ett rätt svar att jämföra med. */
export function outcomeOf(answer: CardAnswer, correctIndex: number | null): Outcome {
  if (answer.sakerhet === null) return "vet-inte";
  if (correctIndex === null || answer.index === null) return "svarat";
  return answer.index === correctIndex ? "ratt" : "fel";
}

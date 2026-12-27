/** Övningspassets regler för svar och tid, utan React så att de går att testa. */

/**
 * Svaren när man lämnar en fråga. I provläge sparas ett valt alternativ, som på
 * provdagen. Med direkt rättning räknas bara det man har tryckt "Svara" på.
 */
export function answersOnLeave(
  answers: Record<string, number>,
  questionId: string,
  selected: number | null,
  keepUnsubmitted: boolean,
): Record<string, number> {
  if (!keepUnsubmitted || selected === null || answers[questionId] === selected) return answers;
  return { ...answers, [questionId]: selected };
}

/** Huvudknappens text säger vad nästa tryck gör. */
export function primaryLabel({
  isLast,
  immediate,
  graded,
}: {
  isLast: boolean;
  immediate: boolean;
  graded: boolean;
}): "Svara" | "Nästa fråga" | "Visa resultat" {
  if (immediate && !graded) return "Svara";
  return isLast ? "Visa resultat" : "Nästa fråga";
}

/** Passets tid i sekunder. Står still när passet är klart. */
export function sessionSeconds(startedAt: number, now: number, finishedAt: number | null): number {
  return Math.max(0, Math.floor(((finishedAt ?? now) - startedAt) / 1000));
}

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

/** Tidtagning som går att pausa, så att tiden bara räknas medan eleven svarar. */
export class Stopwatch {
  private total = 0;
  private since: number | null = null;

  start(now: number) {
    this.since ??= now;
  }

  pause(now: number) {
    this.total = this.read(now);
    this.since = null;
  }

  read(now: number): number {
    return this.total + (this.since === null ? 0 : Math.max(0, now - this.since));
  }
}

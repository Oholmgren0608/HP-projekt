import type { CardAnswer } from "@/lib/larare/lessons";

/** Elevens säkerhet och tankar under en besvarad fråga. */
export function AnswerNote({ answer }: { answer: CardAnswer }) {
  return (
    <div className="mt-2 space-y-1 text-[13px] text-[var(--ink-muted)]">
      <p>{answer.sakerhet === null ? "Du valde \"vet inte\"." : `Din säkerhet: ${answer.sakerhet} %`}</p>
      {answer.tanke ? <p className="whitespace-pre-line">Så tänkte du: {answer.tanke}</p> : null}
    </div>
  );
}

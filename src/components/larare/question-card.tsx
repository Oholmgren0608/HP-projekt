import { QuizOptions } from "@/components/quiz/quiz-options";
import type { CardAnswer } from "@/lib/larare/lessons";
import type { StallFragaInput } from "@/lib/larare/types";
import { AnswerNote } from "./answer-note";
import { Markdown } from "./markdown";

export const SYFTE_LABEL: Record<StallFragaInput["syfte"], string> = {
  gissa: "Gissa först",
  kontroll: "Kontrollfråga",
  kartlaggning: "Var står du?",
};

/** Sherpans egen fråga (verktyget stall_fraga) när den är besvarad. */
export function QuestionCard({ id, input, answer }: { id: string; input: StallFragaInput; answer: CardAnswer }) {
  return (
    <section className="rounded-[10px] border border-[var(--line)] bg-card p-4 sm:p-5">
      <p className="text-[13px] font-medium text-[var(--ink-muted)]">{SYFTE_LABEL[input.syfte]}</p>
      <div className="mt-2 font-medium">
        <Markdown text={input.fraga} />
      </div>
      <div className="mt-4">
        {input.typ === "flerval" ? (
          <QuizOptions
            questionId={id}
            options={input.alternativ}
            selected={answer.index}
            disabled
            correctIndex={input.ratt_index ?? undefined}
          />
        ) : (
          <p className="whitespace-pre-line rounded-lg border border-[var(--line)] px-3 py-2.5 text-[var(--ink)]">{answer.text || "–"}</p>
        )}
      </div>
      <AnswerNote answer={answer} />
      {input.forklaring ? (
        <div className="mt-3 rounded-lg bg-[var(--mist)] px-3 py-2.5 text-sm">
          <Markdown text={input.forklaring} />
        </div>
      ) : null}
    </section>
  );
}

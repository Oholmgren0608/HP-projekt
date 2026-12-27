import { Check, ChevronDown, Minus, X } from "lucide-react";
import { MathText } from "@/components/math-text";
import { QuestionView } from "@/components/question-view";
import { QuizOptions } from "@/components/quiz/quiz-options";
import { confidenceLabel } from "@/lib/larare/confidence";
import type { ToolCall } from "@/lib/larare/conversation";
import type { CardAnswer } from "@/lib/larare/lessons";
import { outcomeOf, type Outcome } from "@/lib/larare/steps";
import { findQuestionById } from "@/lib/practice";
import { plainOptions } from "@/lib/question-layout";
import { cn } from "@/lib/utils";
import { Markdown } from "./markdown";
import { SYFTE_LABEL } from "./open-question";

type QuestionCall = Extract<ToolCall, { name: "stall_fraga" | "ovningsfraga" }>;

function Note({ answer }: { answer: CardAnswer }) {
  if (answer.sakerhet === null) return null;
  return (
    <div className="space-y-1 text-sm text-[var(--ink-muted)]">
      <p>Du valde: {confidenceLabel(answer.sakerhet)}</p>
      {answer.tanke ? <p className="whitespace-pre-line">Så tänkte du: {answer.tanke}</p> : null}
    </div>
  );
}

function Body({ call, pickedId, answer }: { call: QuestionCall; pickedId: string | undefined; answer: CardAnswer }) {
  if (call.name === "stall_fraga") {
    const { fraga, typ, alternativ, ratt_index, forklaring } = call.input;
    return (
      <div className="space-y-4">
        <div className="font-semibold">
          <Markdown text={fraga} />
        </div>
        {typ === "flerval" ? (
          <QuizOptions questionId={call.id} options={alternativ} selected={answer.index} disabled correctIndex={ratt_index ?? undefined} />
        ) : (
          <p className="whitespace-pre-line rounded-lg border border-[var(--line)] px-4 py-3">{answer.text || "–"}</p>
        )}
        <Note answer={answer} />
        {forklaring ? (
          <div className="rounded-lg bg-[var(--mist)] px-4 py-3">
            <Markdown text={forklaring} />
          </div>
        ) : null}
      </div>
    );
  }
  const question = findQuestionById(pickedId ?? "");
  if (!question) return <p className="text-sm text-[var(--ink-muted)]">Frågan finns inte längre i frågebanken.</p>;
  return (
    <QuestionView question={question} stacked>
      <QuizOptions
        questionId={question.id}
        options={question.options}
        plain={plainOptions(question.kind, question.options)}
        selected={answer.index}
        disabled
        correctIndex={question.correctIndex}
      />
      <Note answer={answer} />
    </QuestionView>
  );
}

/** En besvarad fråga bland de tidigare stegen. */
export function AnsweredQuestion(props: { call: QuestionCall; pickedId: string | undefined; answer: CardAnswer }) {
  const { call } = props;
  return (
    <section className="kort space-y-4 p-4 sm:p-6">
      <p className="text-sm font-semibold text-[var(--ink-muted)]">
        {call.name === "stall_fraga" ? SYFTE_LABEL[call.input.syfte] : `Övningsfråga · ${call.input.delprov === "LAS" ? "LÄS" : call.input.delprov}`}
      </p>
      <Body {...props} />
    </section>
  );
}

const HEADING: Record<Outcome, string> = { ratt: "Rätt!", fel: "Inte riktigt", "vet-inte": "Du visste inte", svarat: "Ditt svar" };

/** Överst i nästa steg: hur det gick, med hela frågan ett tryck bort. */
export function AnswerStrip(props: { call: QuestionCall; pickedId: string | undefined; answer: CardAnswer }) {
  const { call, pickedId, answer } = props;
  const bank = call.name === "ovningsfraga" ? findQuestionById(pickedId ?? "") : undefined;
  const own = call.name === "stall_fraga" && call.input.typ === "flerval" ? call.input : null;
  const correct = bank?.correctIndex ?? own?.ratt_index ?? null;
  const options = bank?.options ?? own?.alternativ ?? [];
  const labels = bank ? (plainOptions(bank.kind, bank.options) ?? options) : options;
  const outcome = outcomeOf(answer, correct);
  const Icon = outcome === "ratt" || outcome === "svarat" ? Check : outcome === "fel" ? X : Minus;
  const text = outcome === "svarat" ? answer.text : correct !== null ? labels[correct] : null;

  return (
    <details className="kort group overflow-hidden">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-2.5 hover:bg-[var(--mist)] [&::-webkit-details-marker]:hidden">
        <span
          className={cn(
            "flex size-7 shrink-0 items-center justify-center rounded-full",
            outcome === "ratt"
              ? "bg-[var(--success-ink)] text-primary-foreground"
              : outcome === "fel"
                ? "bg-[var(--destructive)] text-primary-foreground"
                : "bg-[var(--mist)] text-[var(--ink-soft)]",
          )}
        >
          <Icon className="size-4" strokeWidth={3} aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-[var(--ink)]">{HEADING[outcome]}</span>
          {text ? (
            <span className="line-clamp-2 text-sm text-[var(--ink-soft)]">
              {outcome === "svarat" ? null : "Rätt svar: "}
              <MathText>{text}</MathText>
            </span>
          ) : null}
        </span>
        <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-[var(--brand)]">
          <span className="max-sm:sr-only">Visa frågan</span>
          <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden />
        </span>
      </summary>
      <div className="border-t border-[var(--line)] p-4 sm:p-6">
        <Body {...props} />
      </div>
    </details>
  );
}

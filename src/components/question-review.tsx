"use client";

import { useRef, useState } from "react";
import { Check, ChevronDown, Minus, X } from "lucide-react";
import { AnswerFeedback } from "@/components/answer-feedback";
import { FlagQuestionButton } from "@/components/flag-question-button";
import { DiscussQuestionButton } from "@/components/forum/discuss-button";
import { QuestionView } from "@/components/question-view";
import { QuizOptions } from "@/components/quiz/quiz-options";
import { kindBadge, type ChoiceQuestion } from "@/lib/practice";
import { answerStatus, excerpt, reviewItems, startFilter, type ReviewFilter } from "@/lib/review";
import { cn } from "@/lib/utils";

const FILTERS: { id: ReviewFilter; label: string; next: string }[] = [
  { id: "wrong", label: "Fel", next: "Nästa fel" },
  { id: "unanswered", label: "Obesvarade", next: "Nästa obesvarade" },
  { id: "all", label: "Alla", next: "Nästa fråga" },
];

const STATUS = {
  right: { label: "Rätt", tone: "text-[var(--success-ink)]", Icon: Check },
  wrong: { label: "Fel", tone: "text-[var(--coral-ink)]", Icon: X },
  unanswered: { label: "Obesvarad", tone: "text-[var(--ink-muted)]", Icon: Minus },
} as const;

/** Passets frågor, en rad var, med felen först. En rad öppnas till hela frågan med rättningen. */
export function QuestionReviewList({
  questions,
  answers,
  note,
  actions = true,
}: {
  questions: ChoiceQuestion[];
  answers: Record<string, number>;
  /** Extra text på raden, t.ex. motståndarens svar. */
  note?: (index: number) => string | null;
  /** Diskutera och rapportera. Av i spelen, där frågan kan komma ur den stängda poolen. */
  actions?: boolean;
}) {
  const [filter, setFilter] = useState<ReviewFilter>(() => startFilter(questions, answers));
  const [open, setOpen] = useState<string | null>(null);
  const rows = useRef(new Map<string, HTMLLIElement>());
  const items = reviewItems(questions, answers, filter);

  function openNext(id: string) {
    setOpen(id);
    // Raden ovanför fälls ihop samtidigt, så rullningen väntar tills sidan har ritats om.
    requestAnimationFrame(() => {
      const row = rows.current.get(id);
      row?.scrollIntoView({ block: "start" });
      row?.querySelector("button")?.focus({ preventScroll: true });
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Visa frågor">
        {FILTERS.map((f) => {
          const count = reviewItems(questions, answers, f.id).length;
          if (count === 0 && f.id !== filter) return null;
          return (
            <button
              key={f.id}
              type="button"
              aria-pressed={filter === f.id}
              onClick={() => {
                setFilter(f.id);
                setOpen(null);
              }}
              className={cn(
                "min-h-11 rounded-lg border-2 px-4 text-sm font-semibold transition-colors",
                filter === f.id
                  ? "border-[var(--brand)] bg-[var(--accent-soft)] text-[var(--brand)]"
                  : "border-[var(--line)] text-[var(--ink-soft)] hover:border-[var(--ink-soft)]",
              )}
            >
              {f.label} ({count})
            </button>
          );
        })}
      </div>

      <ul className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
        {items.map((i, position) => {
          const q = questions[i];
          const chosen = answers[q.id];
          const { label, tone, Icon } = STATUS[answerStatus(q, answers)];
          const isOpen = open === q.id;
          const following = items[position + 1];
          const extra = note?.(i);
          return (
            <li
              key={q.id}
              ref={(el) => {
                if (el) rows.current.set(q.id, el);
                else rows.current.delete(q.id);
              }}
              className="scroll-mt-20 md:scroll-mt-4"
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpen(isOpen ? null : q.id)}
                className="flex w-full items-center gap-3 py-3 text-left"
              >
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-3 text-sm font-semibold text-[var(--ink-muted)]">
                    {i + 1}. {kindBadge(q.kind)}
                    <span className={cn("inline-flex items-center gap-1", tone)}>
                      <Icon className="size-4" strokeWidth={3} aria-hidden />
                      {label}
                    </span>
                    {extra ? <span className="font-normal">{extra}</span> : null}
                  </span>
                  {isOpen ? null : <span className="mt-0.5 line-clamp-2 text-[var(--ink)]">{excerpt(q)}</span>}
                </span>
                <ChevronDown
                  className={cn("size-5 shrink-0 text-[var(--ink-muted)] transition-transform", isOpen && "rotate-180")}
                  aria-hidden
                />
              </button>
              {isOpen ? (
                <div className="space-y-5 pb-6 pt-1">
                  <QuestionView question={q} position={i + 1}>
                    <QuizOptions questionId={q.id} options={q.options} selected={chosen ?? null} correctIndex={q.correctIndex} />
                    <AnswerFeedback question={q} chosen={chosen} />
                  </QuestionView>
                  <div className="flex flex-wrap items-center gap-2">
                    {following !== undefined ? (
                      <button type="button" onClick={() => openNext(questions[following].id)} className="fjall-btn fjall-btn-sm">
                        {FILTERS.find((f) => f.id === filter)?.next}
                      </button>
                    ) : null}
                    {actions ? (
                      <>
                        <DiscussQuestionButton questionId={q.id} />
                        <FlagQuestionButton questionId={q.id} />
                      </>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

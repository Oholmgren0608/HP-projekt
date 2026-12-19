"use client";

import { useState } from "react";
import { QuestionFigure } from "@/components/question-figure";
import { QuestionSource } from "@/components/question-source";
import { QuizOptions } from "@/components/quiz/quiz-options";
import type { ChoiceQuestion } from "@/lib/practice";
import type { CardAnswer } from "@/lib/larare/lessons";
import { AnswerControls, ConfidenceNote } from "./answer-controls";

/** En riktig övningsfråga ur banken (verktyget ovningsfraga). */
export function PracticeCard({
  question,
  anledning,
  answer,
  onAnswer,
  disabled,
}: {
  question: ChoiceQuestion;
  anledning: string;
  answer: CardAnswer | undefined;
  onAnswer: (answer: CardAnswer) => void;
  disabled?: boolean;
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const answered = answer !== undefined;

  return (
    <section className="rounded-[10px] border border-[var(--line)] bg-card p-4 sm:p-5">
      <p className="text-[13px] font-medium text-[var(--ink-muted)]">
        Övningsfråga · {question.kind.toUpperCase()}
      </p>
      {anledning ? <p className="mt-1 text-sm text-[var(--ink-muted)]">{anledning}</p> : null}
      {question.passage ? (
        <div className="mt-3 max-h-72 overflow-y-auto whitespace-pre-line rounded-lg bg-[var(--mist)] px-3 py-2.5 text-sm text-[var(--ink)]">
          {question.passage}
        </div>
      ) : null}
      <QuestionFigure question={question} />
      <p className="mt-3 whitespace-pre-line font-medium text-[var(--ink)]">{question.prompt}</p>
      <QuestionSource id={question.id} />

      <div className="mt-4">
        <QuizOptions
          questionId={question.id}
          options={question.options}
          selected={answered ? answer.index : selected}
          onSelect={answered ? undefined : setSelected}
          disabled={disabled || answered}
          correctIndex={answered ? question.correctIndex : undefined}
        />
      </div>

      {answered ? (
        <ConfidenceNote sakerhet={answer.sakerhet} />
      ) : (
        <AnswerControls
          disabled={disabled}
          canSubmit={selected !== null}
          onSubmit={(sakerhet) =>
            onAnswer({ index: selected, text: selected !== null ? question.options[selected] : "", sakerhet })
          }
          onDontKnow={() => onAnswer({ index: null, text: "", sakerhet: null })}
        />
      )}
    </section>
  );
}

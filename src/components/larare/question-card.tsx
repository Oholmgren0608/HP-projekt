"use client";

import { useState } from "react";
import { QuizOptions } from "@/components/quiz/quiz-options";
import type { CardAnswer } from "@/lib/larare/lessons";
import type { StallFragaInput } from "@/lib/larare/types";
import { AnswerControls, ConfidenceNote } from "./answer-controls";
import { Markdown } from "./markdown";

const SYFTE_LABEL: Record<StallFragaInput["syfte"], string> = {
  gissa: "Gissa först",
  kontroll: "Kontrollfråga",
  kartlaggning: "Var står du?",
};

/** Lärarens egen fråga (verktyget stall_fraga). */
export function QuestionCard({
  id,
  input,
  answer,
  onAnswer,
  disabled,
}: {
  id: string;
  input: StallFragaInput;
  answer: CardAnswer | undefined;
  onAnswer: (answer: CardAnswer) => void;
  disabled?: boolean;
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const [text, setText] = useState("");
  const isChoice = input.typ === "flerval";
  const answered = answer !== undefined;

  return (
    <section className="rounded-[10px] border border-[var(--line)] bg-card p-4 sm:p-5">
      <p className="text-[13px] font-medium text-[var(--ink-muted)]">{SYFTE_LABEL[input.syfte]}</p>
      <div className="mt-2 font-medium">
        <Markdown text={input.fraga} />
      </div>

      <div className="mt-4">
        {isChoice ? (
          <QuizOptions
            questionId={id}
            options={input.alternativ}
            selected={answered ? answer.index : selected}
            onSelect={answered ? undefined : setSelected}
            disabled={disabled || answered}
            correctIndex={answered && input.ratt_index !== null ? input.ratt_index : undefined}
          />
        ) : answered ? (
          <p className="whitespace-pre-line rounded-lg border border-[var(--line)] px-3 py-2.5 text-[var(--ink)]">
            {answer.text || "–"}
          </p>
        ) : (
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, 2000))}
            rows={3}
            disabled={disabled}
            placeholder="Skriv ditt svar och hur du tänkte"
            className="w-full rounded-lg border border-[var(--line-strong)] bg-card px-3 py-2.5 text-[var(--ink)] outline-none focus:ring-2 focus:ring-[var(--ring)]"
          />
        )}
      </div>

      {answered ? (
        <>
          <ConfidenceNote sakerhet={answer.sakerhet} />
          {input.forklaring ? (
            <div className="mt-3 rounded-lg bg-[var(--mist)] px-3 py-2.5 text-sm">
              <Markdown text={input.forklaring} />
            </div>
          ) : null}
        </>
      ) : (
        <AnswerControls
          disabled={disabled}
          canSubmit={isChoice ? selected !== null : text.trim().length > 0}
          onSubmit={(sakerhet) =>
            onAnswer({
              index: isChoice ? selected : null,
              text: isChoice && selected !== null ? input.alternativ[selected] : text.trim(),
              sakerhet,
            })
          }
          onDontKnow={() => onAnswer({ index: null, text: "", sakerhet: null })}
        />
      )}
    </section>
  );
}

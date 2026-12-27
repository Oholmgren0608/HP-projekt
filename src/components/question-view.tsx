"use client";

import type { ReactNode } from "react";
import { MathText } from "@/components/math-text";
import { QuestionFigure } from "@/components/question-figure";
import { QuestionPassage } from "@/components/question-passage";
import { QuestionSource } from "@/components/question-source";
import { useExplanationSplit } from "@/lib/content/explanation-splits";
import { questionLayout } from "@/lib/question-layout";
import { cn } from "@/lib/utils";

export type ViewedQuestion = {
  id: string;
  kind: string;
  prompt: string;
  passage?: string | null;
  figureUrl?: string | null;
};

const READING = "text-[17px] leading-7 text-[var(--ink)]";
const BOX = "rounded-lg border border-[var(--line)] bg-[var(--paper)] px-4 py-3";

function Instruction({ children }: { children: string }) {
  return <p className="text-sm font-semibold text-[var(--ink-muted)]">{children}</p>;
}

function Prompt({ children }: { children: string }) {
  return (
    <p className="text-lg font-semibold leading-7 text-[var(--ink)]">
      <MathText>{children}</MathText>
    </p>
  );
}

function Text({ children, className }: { children: string; className?: string }) {
  return (
    <p className={cn("max-w-[68ch] whitespace-pre-wrap", READING, className)}>
      <MathText>{children}</MathText>
    </p>
  );
}

/**
 * En fråga med underlag, bild och källa, i den ordning som passar delprovet.
 * `children` är svarsalternativen. Texten är alltid ordagrant bankens.
 */
export function QuestionView({
  question,
  position,
  stacked = false,
  children,
}: {
  question: ViewedQuestion;
  /** 1-baserad plats i passet, för bildens alt-text. */
  position?: number;
  /** Texten alltid ovanför frågan, där två spalter inte får plats (Sherpans lektion). */
  stacked?: boolean;
  children?: ReactNode;
}) {
  const { id, kind, prompt, passage } = question;
  // Hämtar förklaringens indelning medan eleven läser frågan.
  useExplanationSplit(kind, id);

  const layout = questionLayout(kind, passage);
  const figure = <QuestionFigure question={question} position={position} />;
  const source = <QuestionSource id={id} className="mt-0" />;

  if (layout?.kind === "kva") {
    return (
      <div className="space-y-4">
        <Instruction>{prompt}</Instruction>
        {layout.given ? <Text className="font-semibold">{layout.given}</Text> : null}
        {figure}
        <dl className="grid gap-3 sm:grid-cols-2">
          {layout.quantities.map((quantity, i) => (
            <div key={i} className={BOX}>
              <dt className="text-[13px] font-semibold text-[var(--ink-muted)]">Kvantitet {i === 0 ? "I" : "II"}</dt>
              <dd className={cn("mt-1 whitespace-pre-wrap font-semibold", READING)}>
                <MathText>{quantity}</MathText>
              </dd>
            </div>
          ))}
        </dl>
        {source}
        {children}
      </div>
    );
  }

  if (layout?.kind === "nog") {
    return (
      <div className="space-y-4">
        <Text className="font-semibold">{layout.question}</Text>
        {figure}
        <ul className="space-y-2">
          {layout.statements.map((statement, i) => (
            <li key={i} className={cn("flex items-baseline gap-3", BOX)}>
              <span className="font-semibold text-[var(--ink-muted)]">({i + 1})</span>
              <span className={cn("min-w-0 whitespace-pre-wrap", READING)}>
                <MathText>{statement}</MathText>
              </span>
            </li>
          ))}
        </ul>
        {source}
        {/* Frågetexten är början på en mening som alternativen avslutar. */}
        <p className="pt-1 font-semibold text-[var(--ink)]">{prompt}</p>
        {children}
      </div>
    );
  }

  if (kind === "dtk") {
    return (
      <div className="space-y-4">
        <Prompt>{prompt}</Prompt>
        {source}
        <QuestionPassage passage={passage} textClassName={cn(BOX, READING)} />
        {figure}
        {children}
      </div>
    );
  }

  if ((kind === "las" || kind === "elf") && passage) {
    return (
      <div className={cn("grid gap-6", !stacked && "xl:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] xl:gap-8")}>
        <div lang={kind === "elf" ? "en" : undefined} className={cn("max-w-[68ch] whitespace-pre-wrap", READING)}>
          {passage}
        </div>
        <div
          className={cn(
            "space-y-4",
            !stacked &&
              "xl:sticky xl:top-6 xl:max-h-[calc(100dvh-3rem)] xl:self-start xl:overflow-y-auto xl:border-l-2 xl:border-[var(--line)] xl:pb-1 xl:pl-8 xl:pr-1",
          )}
        >
          <Prompt>{prompt}</Prompt>
          {children}
        </div>
      </div>
    );
  }

  if (kind === "mek" && passage) {
    return (
      <div className="space-y-4">
        <Instruction>{prompt}</Instruction>
        <Text>{passage}</Text>
        {children}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {passage ? <Text>{passage}</Text> : null}
      {figure}
      <Prompt>{prompt}</Prompt>
      {source}
      {children}
    </div>
  );
}

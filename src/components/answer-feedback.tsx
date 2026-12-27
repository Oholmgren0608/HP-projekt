"use client";

import { useEffect, useRef } from "react";
import { Check, ChevronDown, Minus, X } from "lucide-react";
import { MathText } from "@/components/math-text";
import { ExplainFigure } from "@/lib/content/explain-figures";
import { useExplanationSplit } from "@/lib/content/explanation-splits";
import {
  calcLines,
  explanationParts,
  groupExplanation,
  paragraphs,
  solutionSections,
  type ExplanationPart,
} from "@/lib/explanation";
import { SUBTESTS } from "@/lib/subtests";
import { cn } from "@/lib/utils";

export type ExplainedQuestion = {
  id: string;
  kind: string;
  prompt: string;
  passage?: string;
  options: string[];
  correctIndex: number;
  explain: string;
};

const letter = (index: number) => String.fromCharCode(65 + index);

function Part({ part }: { part: ExplanationPart }) {
  if (part.role === "calc") {
    return (
      <div className="overflow-x-auto rounded-lg bg-[var(--mist)] px-4 py-2.5 font-semibold">
        {calcLines(part.text).map((line, i) => (
          <p key={i} className={cn(i > 0 && "pl-4")}>
            <MathText>{line}</MathText>
          </p>
        ))}
      </div>
    );
  }
  if (part.role === "example") {
    return <p className="border-l-[3px] border-[var(--line-strong)] pl-3 text-[var(--ink-soft)]">{part.text}</p>;
  }
  return paragraphs(part.text).map((paragraph, i) => (
    <p key={i} className={cn("whitespace-pre-wrap", part.role === "conclusion" && "font-semibold")}>
      <MathText>{paragraph}</MathText>
    </p>
  ));
}

const Parts = ({ parts }: { parts: ExplanationPart[] }) => parts.map((part, i) => <Part key={i} part={part} />);

/** Lösningen, varför det egna svaret var fel och sist de andra alternativen. */
export function Explanation({ question, chosen }: { question: ExplainedQuestion; chosen: number | null | undefined }) {
  const split = useExplanationSplit(question.kind, question.id);
  const { solution, chosen: mine, others } = groupExplanation(explanationParts(question, split), chosen);
  const { kind, correctIndex } = question;
  const quantitative = SUBTESTS.find((s) => s.kind === kind)?.block === "kvant";

  return (
    <div lang={kind === "elf" ? "en" : undefined} className="max-w-[68ch] space-y-3 text-[17px] leading-7 text-[var(--ink)]">
      <h3 lang="sv" className="text-lg font-semibold">
        {quantitative ? "Så löser du uppgiften" : `Därför är ${letter(correctIndex)} rätt`}
      </h3>
      {solutionSections(kind, solution, correctIndex).map((section, i) =>
        section.title ? (
          <div key={i} className="space-y-2 rounded-lg border border-[var(--line)] px-4 py-3">
            <p className="flex flex-wrap items-center justify-between gap-2 font-semibold">
              {section.title}
              {section.enough === null ? null : (
                <span
                  className={cn(
                    "rounded-lg px-2.5 text-sm",
                    section.enough ? "bg-[var(--accent-soft)] text-[var(--brand)]" : "bg-[var(--mist)] text-[var(--ink-soft)]",
                  )}
                >
                  {section.enough ? "Räcker" : "Räcker inte"}
                </span>
              )}
            </p>
            <Parts parts={section.parts} />
          </div>
        ) : (
          <Parts key={i} parts={section.parts} />
        ),
      )}
      <ExplainFigure questionId={question.id} />
      {mine.length > 0 && chosen != null ? (
        <div className="space-y-2 border-t border-[var(--line)] pt-4">
          <h3 lang="sv" className="text-lg font-semibold">
            Varför inte {letter(chosen)}?
          </h3>
          <Parts parts={mine} />
        </div>
      ) : null}
      {others.length > 0 ? (
        <details className="group border-t border-[var(--line)] pt-2">
          <summary
            lang="sv"
            className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 font-semibold [&::-webkit-details-marker]:hidden"
          >
            {mine.length > 0 ? "De andra alternativen" : "Varför inte de andra?"}
            <ChevronDown className="size-5 shrink-0 text-[var(--ink-muted)] transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <div className="space-y-3 pb-1">
            {others.map((part, i) => (
              <div key={i}>
                {part.options.length > 0 ? (
                  <p className="text-sm font-semibold text-[var(--ink-muted)]">{part.options.map(letter).join(", ")}</p>
                ) : null}
                <Part part={part} />
              </div>
            ))}
          </div>
        </details>
      ) : null}
    </div>
  );
}

/** Rättningen efter ett svar: rätt eller fel, svaren utskrivna och sedan lösningen. */
export function AnswerFeedback({
  question,
  chosen,
  revealOnly = false,
  scrollIntoView = false,
}: {
  question: ExplainedQuestion;
  chosen: number | null | undefined;
  /** Svaret visas utan att eleven har svarat (Dagens repetition). */
  revealOnly?: boolean;
  /** Rulla fram rättningen om den hamnar utanför skärmen. */
  scrollIntoView?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { correctIndex, options } = question;
  const right = chosen === correctIndex;
  const answered = chosen !== null && chosen !== undefined;

  useEffect(() => {
    const el = ref.current;
    if (!scrollIntoView || !el) return;
    // Menyn längst ned på mobilen täcker drygt 60 px, och lösningens första rader ska också synas.
    if (el.getBoundingClientRect().top < window.innerHeight - 260) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" });
  }, [scrollIntoView]);

  const Icon = right ? Check : answered ? X : Minus;
  return (
    <div ref={ref} className="scroll-mt-[35vh] space-y-5 border-t border-[var(--line)] pt-5">
      <div role="status" className="flex items-start gap-3">
        <span
          className={cn(
            "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full",
            right
              ? "bg-[var(--success-ink)] text-primary-foreground"
              : answered
                ? "bg-[var(--destructive)] text-primary-foreground"
                : "bg-[var(--mist)] text-[var(--ink-soft)]",
          )}
        >
          <Icon className="size-5" strokeWidth={3} aria-hidden />
        </span>
        <div className="min-w-0 text-[17px] leading-7">
          <p className="font-[family-name:var(--font-display)] text-xl font-semibold text-[var(--ink)]">
            {right ? "Rätt!" : answered ? "Fel" : revealOnly ? "Svaret" : "Obesvarad"}
          </p>
          {answered && !right ? (
            <p className="text-[var(--ink-soft)]">
              Du valde {letter(chosen)}: <MathText>{options[chosen] ?? ""}</MathText>
            </p>
          ) : null}
          <p className="font-semibold text-[var(--ink)]">
            Rätt svar är {letter(correctIndex)}: <MathText>{options[correctIndex] ?? ""}</MathText>
          </p>
        </div>
      </div>
      <Explanation question={question} chosen={chosen} />
    </div>
  );
}

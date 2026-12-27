"use client";

import type { ReactNode } from "react";
import { Check, X } from "lucide-react";
import { MathText } from "@/components/math-text";
import { cn } from "@/lib/utils";

export type QuizOptionsProps = {
  /** Stabil nyckelprefix, t.ex. frågans id. */
  questionId: string;
  options: string[];
  /** Index för det valda/klickade alternativet. */
  selected: number | null;
  /** Anropas med alternativets index när användaren väljer (quiz-läge). */
  onSelect?: (index: number) => void;
  /** Inaktiverar alternativknapparna (quiz-läge). */
  disabled?: boolean;
  /**
   * När detta anges renderas listan i genomgångsläge: rätt alternativ markeras
   * grönt och ett felaktigt valt alternativ rött. `selected` tolkas då som
   * användarens valda svar.
   */
  correctIndex?: number;
  ariaLabel?: string;
  /** Tätare rader, och korta svar i två kolumner (Sherpans chattruta). */
  compact?: boolean;
  /** Text till höger på raden, t.ex. hur många som svarade så. */
  trailing?: (index: number) => ReactNode;
};

const ROW = "flex w-full items-start gap-3 rounded-lg border-2 px-3 text-left sm:px-4";
const LETTER = "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold";

/**
 * Svarsalternativen till en fråga. I quiz-läge är de klickbara radio-knappar; i
 * genomgångsläge (när `correctIndex` anges) visas rätt och fel med färg, ikon och text.
 */
export function QuizOptions({
  questionId,
  options,
  selected,
  onSelect,
  disabled,
  correctIndex,
  ariaLabel = "Svarsalternativ",
  compact = false,
  trailing,
}: QuizOptionsProps) {
  const longest = Math.max(0, ...options.map((o) => o.length));
  const columns = longest <= 12 ? "grid-cols-2" : longest <= 28 ? "sm:grid-cols-2" : "";
  const list = compact ? `grid gap-2 ${columns}` : "space-y-2.5";
  const padding = compact ? "min-h-11 py-2" : "min-h-12 py-2.5";

  if (correctIndex !== undefined) {
    return (
      <ul className={list} aria-label={ariaLabel}>
        {options.map((opt, i) => {
          const isCorrect = i === correctIndex;
          const isChosen = selected === i;
          const Icon = isCorrect ? Check : X;
          return (
            <li
              key={`${questionId}-${i}`}
              className={cn(
                ROW,
                padding,
                isCorrect
                  ? "border-[var(--success-ink)] bg-[var(--success-soft)]"
                  : isChosen
                    ? "border-[var(--destructive)] bg-[var(--coral-soft)]"
                    : "border-[var(--line)] bg-card",
              )}
            >
              <span
                className={cn(
                  LETTER,
                  isCorrect
                    ? "border-[var(--success-ink)] bg-[var(--success-ink)] text-primary-foreground"
                    : isChosen
                      ? "border-[var(--destructive)] bg-[var(--destructive)] text-primary-foreground"
                      : "border-[var(--line-strong)] bg-card text-[var(--ink-muted)]",
                )}
              >
                {String.fromCharCode(65 + i)}
              </span>
              <span className="min-w-0 flex-1 text-[var(--ink)]">
                <MathText>{opt}</MathText>
              </span>
              {trailing?.(i)}
              {isCorrect || isChosen ? (
                <span
                  className={cn(
                    "mt-0.5 flex shrink-0 items-center gap-1 text-sm font-semibold",
                    isCorrect ? "text-[var(--success-ink)]" : "text-[var(--coral-ink)]",
                  )}
                >
                  <Icon className="size-4" strokeWidth={3} aria-hidden />
                  <span className={cn(compact && "sr-only")}>{isChosen ? "Ditt svar" : "Rätt svar"}</span>
                  {isChosen ? <span className="sr-only">{isCorrect ? ", rätt" : ", fel"}</span> : null}
                </span>
              ) : null}
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <div className={list} role="radiogroup" aria-label={ariaLabel}>
      {options.map((opt, i) => {
        const active = selected === i;
        return (
          <button
            key={`${questionId}-${i}`}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled}
            onClick={() => onSelect?.(i)}
            className={cn(
              ROW,
              padding,
              "transition-colors",
              active
                ? "border-[var(--brand)] bg-[var(--accent-soft)]"
                : "border-[var(--line-strong)] bg-card enabled:hover:border-[var(--ink-soft)]",
            )}
          >
            <span
              className={cn(
                LETTER,
                active
                  ? "border-[var(--brand)] bg-[var(--brand)] text-primary-foreground"
                  : "border-[var(--line-strong)] bg-card text-[var(--ink-muted)]",
              )}
            >
              {String.fromCharCode(65 + i)}
            </span>
            <span className="min-w-0 flex-1 text-[var(--ink)]">
              <MathText>{opt}</MathText>
            </span>
            {trailing?.(i)}
          </button>
        );
      })}
    </div>
  );
}

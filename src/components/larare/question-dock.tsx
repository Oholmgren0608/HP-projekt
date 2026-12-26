"use client";

import { useId, useState, type ReactNode } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { QuizOptions } from "@/components/quiz/quiz-options";
import { MAX_THOUGHT_CHARS, type CardAnswer } from "@/lib/larare/lessons";
import { cn } from "@/lib/utils";

/**
 * Frågan som väntar på svar, i chattrutans plats: alternativ, säkerhet (0–100)
 * och elevens egna tankar. Samma ruta för Sherpans frågor och bankens.
 */
export function QuestionDock({
  id,
  label,
  children,
  options,
  readFirst = false,
  onAnswer,
}: {
  id: string;
  label: string;
  /** Själva frågan. */
  children: ReactNode;
  /** null = fritextfråga. */
  options: string[] | null;
  /** Uppgiften har en lång text: på små skärmar börjar rutan ihopfälld så att texten syns. */
  readFirst?: boolean;
  onAnswer: (answer: CardAnswer) => void;
}) {
  const [selected, setSelected] = useState<number | "vet-inte" | null>(null);
  const [text, setText] = useState("");
  const [sakerhet, setSakerhet] = useState(50);
  const [open, setOpen] = useState(() => !(readFirst && typeof window !== "undefined" && window.innerWidth < 768));
  const fieldId = useId();
  const dontKnow = selected === "vet-inte";
  const written = text.trim();
  const canSubmit = options ? selected !== null : dontKnow || written.length > 0;

  function submit() {
    if (!canSubmit) return;
    const index = typeof selected === "number" ? selected : null;
    onAnswer({
      index,
      text: options ? (index !== null ? options[index] : "") : dontKnow ? "" : written,
      sakerhet: dontKnow ? null : sakerhet,
      // På en fritextfråga är texten svaret, utom när eleven valt "vet inte".
      ...(written && (options || dontKnow) ? { tanke: written } : {}),
    });
  }

  return (
    <section aria-label={label} className="flex max-h-[62dvh] flex-col rounded-[10px] border border-[var(--line-strong)] bg-card">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex min-h-10 shrink-0 items-center justify-between gap-3 px-4 text-left text-[13px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink)]"
      >
        {label}
        <span className="inline-flex items-center gap-1">
          {open ? "Fäll ihop" : "Visa frågan"}
          {open ? <ChevronDown className="size-4" aria-hidden /> : <ChevronUp className="size-4" aria-hidden />}
        </span>
      </button>

      <div className={cn("min-h-0 flex-1 flex-col", open ? "flex" : "hidden")}>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-3">
          <div className="font-medium text-[var(--ink)]">{children}</div>
          {options ? (
            <div className="mt-3">
              <QuizOptions
                questionId={id}
                options={options}
                selected={typeof selected === "number" ? selected : null}
                onSelect={setSelected}
                compact
              />
            </div>
          ) : null}
          <button
            type="button"
            aria-pressed={dontKnow}
            onClick={() => setSelected(dontKnow ? null : "vet-inte")}
            className={cn(
              "mt-2 min-h-11 w-full rounded-lg border border-dashed px-4 text-left text-sm",
              dontKnow ? "border-[var(--brand)] bg-[var(--accent-soft)] text-[var(--ink)]" : "border-[var(--line-strong)] text-[var(--ink-muted)] hover:border-[var(--ink-soft)]",
            )}
          >
            Vet inte
          </button>
        </div>

        <div className={cn("flex shrink-0 items-center gap-3 border-t border-[var(--line)] px-4 py-2 text-[13px] text-[var(--ink-muted)]", dontKnow && "opacity-50")}>
          <label htmlFor={`${fieldId}-s`}>Hur säker är du?</label>
          <input
            id={`${fieldId}-s`}
            type="range"
            min={0}
            max={100}
            step={5}
            value={sakerhet}
            onChange={(e) => setSakerhet(Number(e.target.value))}
            disabled={dontKnow}
            className="h-7 min-w-0 flex-1 accent-[var(--brand)]"
          />
          <span className="w-11 text-right font-semibold text-[var(--ink)]">{dontKnow ? "–" : `${sakerhet} %`}</span>
        </div>

        <div className="flex shrink-0 items-end gap-2 border-t border-[var(--line)] p-2 pl-4">
          <div className="min-w-0 flex-1">
            <label htmlFor={`${fieldId}-t`} className="block pt-1 text-[13px] font-medium text-[var(--ink-muted)]">
              {options || dontKnow ? "Så tänkte jag (valfritt)" : "Ditt svar"}
            </label>
            <textarea
              id={`${fieldId}-t`}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  submit();
                }
              }}
              rows={options ? 1 : 3}
              maxLength={MAX_THOUGHT_CHARS}
              placeholder={options || dontKnow ? "Varför det svaret?" : "Skriv ditt svar och hur du tänkte"}
              className="field-sizing-content max-h-28 w-full resize-none bg-transparent py-1.5 text-[var(--ink)] outline-none"
            />
          </div>
          <button
            type="button"
            onClick={submit}
            disabled={!canSubmit}
            className="inline-flex min-h-11 shrink-0 items-center rounded-md bg-[var(--brand)] px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-[var(--brand-deep)] disabled:opacity-50"
          >
            Svara
          </button>
        </div>
      </div>
    </section>
  );
}

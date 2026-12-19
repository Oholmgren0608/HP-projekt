"use client";

import { useId, useState } from "react";

/**
 * Säkerhet (0–100) och knapparna "Svara" och "Vet inte", gemensamt för
 * lärarens egna frågor och bankfrågorna.
 */
export function AnswerControls({
  canSubmit,
  onSubmit,
  onDontKnow,
  disabled,
}: {
  canSubmit: boolean;
  onSubmit: (sakerhet: number) => void;
  onDontKnow: () => void;
  disabled?: boolean;
}) {
  const [sakerhet, setSakerhet] = useState(50);
  const id = useId();
  return (
    <div className="mt-4 space-y-3">
      <div>
        <label htmlFor={id} className="flex items-center justify-between text-sm text-[var(--ink-muted)]">
          <span>Hur säker är du?</span>
          <span className="font-semibold text-[var(--ink)]">{sakerhet} %</span>
        </label>
        <input
          id={id}
          type="range"
          min={0}
          max={100}
          step={5}
          value={sakerhet}
          onChange={(e) => setSakerhet(Number(e.target.value))}
          disabled={disabled}
          className="mt-1 w-full accent-[var(--brand)]"
        />
      </div>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => onSubmit(sakerhet)}
          disabled={disabled || !canSubmit}
          className="inline-flex min-h-11 items-center rounded-md bg-[var(--brand)] px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-[var(--brand-deep)] disabled:opacity-50"
        >
          Svara
        </button>
        <button
          type="button"
          onClick={onDontKnow}
          disabled={disabled}
          className="inline-flex min-h-11 items-center rounded-md border border-[var(--line-strong)] px-5 text-sm font-medium text-[var(--ink)] transition-colors hover:bg-[var(--mist)] disabled:opacity-50"
        >
          Vet inte
        </button>
      </div>
    </div>
  );
}

export function ConfidenceNote({ sakerhet }: { sakerhet: number | null }) {
  return (
    <p className="mt-2 text-xs text-[var(--ink-muted)]">
      {sakerhet === null ? "Du valde \"vet inte\"." : `Din säkerhet: ${sakerhet} %`}
    </p>
  );
}

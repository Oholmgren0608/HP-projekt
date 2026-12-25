"use client";

import { useId, type ReactNode } from "react";
import { ArrowUp } from "lucide-react";

/** Chattrutan: Enter skickar, Skift+Enter ger ny rad. */
export function Composer({
  value,
  onChange,
  onSend,
  canSend,
  label,
  sendLabel = "Skicka",
  maxLength,
  children,
}: {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  canSend: boolean;
  /** Fältets namn och platshållare. */
  label: string;
  sendLabel?: string;
  maxLength: number;
  /** Val under textfältet. */
  children?: ReactNode;
}) {
  const id = useId();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (canSend) onSend();
      }}
      className="rounded-[10px] border border-[var(--line-strong)] bg-card p-2 focus-within:border-[var(--brand)]"
    >
      <div className="flex items-end gap-2">
        <label htmlFor={id} className="sr-only">
          {label}
        </label>
        <textarea
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              if (canSend) onSend();
            }
          }}
          rows={1}
          maxLength={maxLength}
          placeholder={label}
          className="field-sizing-content max-h-40 min-h-11 min-w-0 flex-1 resize-none bg-transparent px-2 py-2.5 text-[var(--ink)] outline-none"
        />
        <button
          type="submit"
          disabled={!canSend}
          aria-label={sendLabel}
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-md bg-[var(--brand)] text-primary-foreground transition-colors hover:bg-[var(--brand-deep)] disabled:opacity-50"
        >
          <ArrowUp className="size-5" aria-hidden />
        </button>
      </div>
      {children}
    </form>
  );
}

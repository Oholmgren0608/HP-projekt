"use client";

import { useEffect, useId, useRef } from "react";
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
  focus = false,
}: {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  canSend: boolean;
  /** Fältets namn och platshållare. */
  label: string;
  sendLabel?: string;
  maxLength: number;
  /** Fältet öppnades av eleven och ska få fokus. */
  focus?: boolean;
}) {
  const id = useId();
  const field = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (focus) field.current?.focus();
  }, [focus]);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (canSend) onSend();
      }}
      className="kort border-[var(--line-strong)] p-2 focus-within:border-[var(--brand)]"
    >
      <div className="flex items-end gap-2">
        <label htmlFor={id} className="sr-only">
          {label}
        </label>
        <textarea
          ref={field}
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
          className="fjall-btn fjall-btn-primary fjall-btn-icon fjall-btn-sm size-11"
        >
          <ArrowUp className="size-5" aria-hidden />
        </button>
      </div>
    </form>
  );
}

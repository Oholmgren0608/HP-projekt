"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/** Panel från sidan på smala skärmar. <dialog> sköter fokus, Escape och att resten av sidan är låst. */
export function Drawer({
  open,
  onClose,
  side,
  label,
  children,
}: {
  open: boolean;
  onClose: () => void;
  side: "left" | "right";
  label: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog?.open) dialog?.showModal();
    if (!open && dialog?.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={cn(
        "fixed inset-y-0 m-0 h-dvh max-h-none w-[min(20rem,88vw)] bg-[var(--paper)] p-0 text-[var(--ink)] backdrop:bg-black/40",
        side === "left" ? "left-0 right-auto border-r border-[var(--line)]" : "left-auto right-0 border-l border-[var(--line)]",
      )}
    >
      <div className="flex h-full flex-col" style={{ paddingTop: "env(safe-area-inset-top)", paddingBottom: "env(safe-area-inset-bottom)" }}>
        <div className="flex items-center justify-between py-1 pl-4 pr-1">
          <p className="font-semibold">{label}</p>
          <button type="button" onClick={onClose} aria-label="Stäng" className="inline-flex size-11 items-center justify-center rounded-md text-[var(--ink-muted)] hover:bg-[var(--mist)]">
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <div className="min-h-0 flex-1">{open ? children : null}</div>
      </div>
    </dialog>
  );
}

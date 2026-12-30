import Link from "next/link";
import { cn } from "@/lib/utils";

const MODES = [
  { id: "flashcards", href: "/ova/flashcards", label: "Flashcards" },
  { id: "flerval", href: "/ova/ord", label: "Flervalsfrågor" },
] as const;

/** Byter mellan de två sätten att öva på ord. */
export function OrdModeSwitch({ current }: { current: (typeof MODES)[number]["id"] }) {
  return (
    <nav aria-label="Sätt att öva på ord" className="kort flex gap-2 p-2 sm:w-fit">
      {MODES.map((mode) => (
        <Link
          key={mode.id}
          href={mode.href}
          aria-current={mode.id === current ? "page" : undefined}
          className={cn(
            "flex min-h-11 flex-1 items-center justify-center rounded-lg border-2 px-4 text-sm font-semibold transition-colors sm:flex-none",
            mode.id === current
              ? "border-[var(--brand)] bg-[var(--accent-soft)] text-[var(--brand)]"
              : "border-transparent text-[var(--ink-soft)] hover:border-[var(--line-strong)]",
          )}
        >
          {mode.label}
        </Link>
      ))}
    </nav>
  );
}

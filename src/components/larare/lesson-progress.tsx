import type { LektionsplanInput } from "@/lib/larare/types";
import { cn } from "@/lib/utils";

/** Var i lektionen eleven är. Ett tryck visar hela planen. */
export function LessonProgress({ plan, onOpen }: { plan: LektionsplanInput; onOpen: () => void }) {
  const { steg, aktuellt_steg } = plan;
  const done = aktuellt_steg >= steg.length;
  return (
    <button type="button" onClick={onOpen} className="group block min-h-11 w-full rounded-lg text-left">
      <span className="flex gap-1.5" aria-hidden>
        {steg.map((s, i) => (
          <span
            key={`${i}-${s}`}
            className={cn(
              "h-2 flex-1 rounded-full",
              i < aktuellt_steg ? "bg-[var(--gold)]" : i === aktuellt_steg ? "bg-[var(--gold)]/45" : "bg-[var(--line-strong)]/60",
            )}
          />
        ))}
      </span>
      <span className="mt-1.5 flex items-baseline justify-between gap-3 text-sm">
        <span className="min-w-0 truncate text-[var(--ink-soft)]">
          {done ? "Alla steg klara" : `Steg ${aktuellt_steg + 1} av ${steg.length}: ${steg[aktuellt_steg]}`}
        </span>
        <span className="shrink-0 font-semibold text-[var(--brand)] group-hover:underline">Visa planen</span>
      </span>
    </button>
  );
}

import { Check } from "lucide-react";
import type { LektionsplanInput } from "@/lib/larare/types";
import { cn } from "@/lib/utils";

/** Lektionens mål och steg som en liten karta (verktyget lektionsplan). */
export function PlanMap({ plan }: { plan: LektionsplanInput }) {
  return (
    <section aria-label="Lektionens plan" className="p-4">
      <p className="text-[13px] font-medium text-[var(--ink-muted)]">Mål</p>
      <p className="mt-1 text-sm font-semibold text-[var(--ink)]">{plan.mal}</p>
      <ol className="mt-4">
        {plan.steg.map((steg, i) => {
          const done = i < plan.aktuellt_steg;
          const current = i === plan.aktuellt_steg;
          return (
            <li key={`${i}-${steg}`} aria-current={current ? "step" : undefined}>
              {i > 0 ? <span aria-hidden className={cn("mx-auto block h-4 w-0.5", i <= plan.aktuellt_steg ? "bg-[var(--brand)]" : "bg-[var(--line-strong)]")} /> : null}
              <div
                className={cn(
                  "flex items-start gap-1.5 rounded-md border px-2.5 py-2 text-[13px] leading-snug",
                  current
                    ? "border-2 border-[var(--brand)] bg-[var(--accent-soft)] font-medium text-[var(--ink)]"
                    : done
                      ? "border-[var(--brand)] bg-card text-[var(--ink)]"
                      : "border-dashed border-[var(--line-strong)] text-[var(--ink-muted)]",
                )}
              >
                {done ? <Check className="mt-0.5 size-3.5 shrink-0 text-[var(--brand)]" aria-hidden /> : null}
                <span>
                  {steg}
                  {current ? <span className="sr-only"> (pågår)</span> : done ? <span className="sr-only"> (klart)</span> : null}
                </span>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
